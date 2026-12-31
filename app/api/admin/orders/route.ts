import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getAdminFromRequest } from "@/lib/apiAuth";
import { buildOrderWhere, readFilters, readSort } from "@/lib/adminQuery";

export const dynamic = "force-dynamic";

// Liste paginée des commandes (filtres : recherche, statut, dates ; tri).
export async function GET(request: Request) {
  const admin = await getAdminFromRequest(request);
  if (!admin) return NextResponse.json({ error: "Non authentifié." }, { status: 401 });

  const url = new URL(request.url);
  const filters = readFilters(url);
  const { field, order } = readSort(url);
  const where = buildOrderWhere(filters);

  const page = Math.max(1, Number.parseInt(url.searchParams.get("page") ?? "1", 10) || 1);
  const pageSize = Math.min(100, Math.max(5, Number.parseInt(url.searchParams.get("pageSize") ?? "25", 10) || 25));

  // Mode « notifications » : uniquement les commandes plus récentes qu'une date
  const since = url.searchParams.get("since");
  if (since) {
    const sinceDate = new Date(since);
    if (!Number.isNaN(sinceDate.getTime())) {
      const fresh = await prisma.order.findMany({
        where: { AND: [where, { createdAt: { gt: sinceDate } }] },
        orderBy: { createdAt: "desc" },
        take: 50,
        include: { items: true },
      });
      return NextResponse.json({ orders: fresh, count: fresh.length }, { headers: { "Cache-Control": "no-store" } });
    }
  }

  const [orders, total] = await Promise.all([
    prisma.order.findMany({
      where,
      orderBy: { [field]: order },
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: { items: true },
    }),
    prisma.order.count({ where }),
  ]);

  return NextResponse.json(
    { orders, total, page, pageSize },
    { headers: { "Cache-Control": "no-store" } }
  );
}
