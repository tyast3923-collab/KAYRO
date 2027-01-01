import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getAdminFromRequest } from "@/lib/apiAuth";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  if (!(await getAdminFromRequest(request))) return NextResponse.json({ error: "Non authentifié." }, { status: 401 });
  return NextResponse.json({
    categories: await prisma.category.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }] }),
  });
}

export async function POST(request: Request) {
  if (!(await getAdminFromRequest(request))) return NextResponse.json({ error: "Non authentifié." }, { status: 401 });
  const body = await request.json();
  const name = typeof body.name === "string" ? body.name.trim() : "";
  if (name.length < 2) return NextResponse.json({ error: "Nom de catégorie requis." }, { status: 422 });
  const slug = name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const category = await prisma.category.create({ data: { name, slug: `${slug}-${crypto.randomUUID().slice(0, 6)}` } });
  return NextResponse.json({ category }, { status: 201 });
}
