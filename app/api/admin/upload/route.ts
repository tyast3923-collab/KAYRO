import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { createHash, randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { getAdminFromRequest } from "@/lib/apiAuth";

export const dynamic = "force-dynamic";

const ALLOWED: Record<string, "image" | "video"> = {
  "image/jpeg": "image",
  "image/png": "image",
  "image/webp": "image",
  "image/gif": "image",
  "video/mp4": "video",
  "video/webm": "video",
};

export async function POST(request: Request) {
  const admin = await getAdminFromRequest(request);
  if (!admin) return NextResponse.json({ error: "Non authentifié." }, { status: 401 });

  const form = await request.formData();
  const file = form.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Aucun fichier reçu." }, { status: 400 });
  }

  const kind = ALLOWED[file.type];
  if (!kind) {
    return NextResponse.json({ error: "Format non pris en charge." }, { status: 415 });
  }
  if (file.size > 50 * 1024 * 1024) {
    return NextResponse.json({ error: "Le fichier dépasse la limite de 50 Mo." }, { status: 413 });
  }

  const extension = file.type === "image/jpeg" ? "jpg" : file.type.split("/")[1].replace("jpeg", "jpg");
  const filename = `${Date.now()}-${randomUUID()}.${extension}`;
  const cloudConfigured = Boolean(process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET);
  if (cloudConfigured) {
    const timestamp = Math.floor(Date.now() / 1000);
    const publicId = `kayro-${timestamp}-${randomUUID()}`;
    const signaturePayload = `folder=kayro&public_id=${publicId}&timestamp=${timestamp}${process.env.CLOUDINARY_API_SECRET}`;
    const signature = createHash("sha1").update(signaturePayload).digest("hex");
    const cloudForm = new FormData();
    cloudForm.append("file", file);
    cloudForm.append("api_key", process.env.CLOUDINARY_API_KEY!);
    cloudForm.append("timestamp", String(timestamp));
    cloudForm.append("public_id", publicId);
    cloudForm.append("folder", "kayro");
    cloudForm.append("signature", signature);
    const uploadResponse = await fetch(
      `https://api.cloudinary.com/v1_1/${process.env.CLOUDINARY_CLOUD_NAME}/${kind === "video" ? "video" : "image"}/upload`,
      { method: "POST", body: cloudForm }
    );
    const uploaded = await uploadResponse.json();
    if (!uploadResponse.ok || !uploaded.secure_url) {
      return NextResponse.json({ error: uploaded.error?.message ?? "Échec de l'envoi vers Cloudinary." }, { status: 502 });
    }
    return NextResponse.json({
      url: uploaded.secure_url as string,
      type: kind,
      name: file.name,
    });
  }

  const directory = path.join(process.cwd(), "public", "uploads");
  await mkdir(directory, { recursive: true });
  await writeFile(path.join(directory, filename), Buffer.from(await file.arrayBuffer()));

  return NextResponse.json({
    url: `/uploads/${filename}`,
    type: kind,
    name: file.name,
  });
}
