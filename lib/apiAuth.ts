import { verifySessionToken, type AdminSession } from "./auth";

/** Extrait et vérifie la session administrateur depuis un cookie de requête API. */
export async function getAdminFromRequest(req: Request): Promise<AdminSession | null> {
  const cookieHeader = req.headers.get("cookie") ?? "";
  const match = /(?:^|;\s*)bi_admin_session=([^;]+)/.exec(cookieHeader);
  if (!match) return null;
  try {
    return await verifySessionToken(decodeURIComponent(match[1]));
  } catch {
    return null;
  }
}
