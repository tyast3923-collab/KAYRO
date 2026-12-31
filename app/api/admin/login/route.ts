import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import { loginSchema } from "@/lib/validation";
import { createSessionToken, sessionCookieOptions, SESSION_COOKIE_NAME } from "@/lib/auth";
import { rateLimit, clientIp } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

// Connexion administrateur (JWT signé → cookie httpOnly).
export async function POST(request: Request) {
  const ip = clientIp(request);
  const limit = rateLimit(`login:${ip}`, 10, 15 * 60 * 1000);
  if (!limit.ok) {
    return NextResponse.json(
      { error: "Trop de tentatives. Réessayez dans quelques minutes." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Requête invalide." }, { status: 400 });
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "E-mail ou mot de passe invalide." }, { status: 422 });
  }

  const admin = await prisma.administrator.findUnique({ where: { email: parsed.data.email } });
  // Comparaison bcrypt — message identique volontairement (pas d'énumération d'utilisateurs)
  const ok = admin ? await bcrypt.compare(parsed.data.password, admin.passwordHash) : false;
  if (!admin || !ok) {
    return NextResponse.json({ error: "Identifiants incorrects." }, { status: 401 });
  }

  const token = await createSessionToken({ id: admin.id, email: admin.email, name: admin.name });
  const res = NextResponse.json({ ok: true, admin: { name: admin.name, email: admin.email } });
  res.cookies.set(SESSION_COOKIE_NAME, token, sessionCookieOptions);
  return res;
}
