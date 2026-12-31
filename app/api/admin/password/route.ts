import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import { getAdminFromRequest } from "@/lib/apiAuth";
import { passwordChangeSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function PUT(request: Request) {
  const adminSession = await getAdminFromRequest(request);
  if (!adminSession) return NextResponse.json({ error: "Non authentifié." }, { status: 401 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Requête invalide." }, { status: 400 });
  }

  const parsed = passwordChangeSchema.safeParse(body);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return NextResponse.json({ error: issue.message }, { status: 422 });
  }

  const admin = await prisma.administrator.findUnique({ where: { id: adminSession.sub } });
  if (!admin) return NextResponse.json({ error: "Compte introuvable." }, { status: 404 });

  const ok = await bcrypt.compare(parsed.data.currentPassword, admin.passwordHash);
  if (!ok) return NextResponse.json({ error: "Mot de passe actuel incorrect." }, { status: 401 });

  const passwordHash = await bcrypt.hash(parsed.data.newPassword, 10);
  await prisma.administrator.update({ where: { id: admin.id }, data: { passwordHash } });
  return NextResponse.json({ ok: true, message: "Mot de passe mis à jour." });
}
