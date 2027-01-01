import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { v2 as cloudinary } from "cloudinary";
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
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
      secure: true,
    });
    const uploaded = await cloudinary.uploader.upload(`data:${file.type};base64,${Buffer.from(await file.arrayBuffer()).toString("base64")}`, {
      folder: "kayro",
      resource_type: kind === "video" ? "video" : "image",
      transformation: kind === "image" ? [{ quality: "auto", fetch_format: "auto" }] : undefined,
    });
    return NextResponse.json({ url: uploaded.secure_url, type: kind, name: file.name });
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
