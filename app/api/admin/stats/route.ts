import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getAdminFromRequest } from "@/lib/apiAuth";

export const dynamic = "force-dynamic";

// Statistiques du tableau de bord (compteurs par statut + chiffre d'affaires).
export async function GET(request: Request) {
  const admin = await getAdminFromRequest(request);
  if (!admin) return NextResponse.json({ error: "Non authentifié." }, { status: 401 });

  const grouped = await prisma.order.groupBy({
    by: ["status"],
    _count: { _all: true },
    _sum: { totalFcfa: true },
  });

  const stats: Record<string, { count: number; revenue: number }> = {};
  let totalCount = 0;
  let totalRevenue = 0;
  for (const row of grouped) {
    const count = row._count._all;
    const revenue = row._sum.totalFcfa ?? 0;
    stats[row.status] = { count, revenue };
    totalCount += count;
    if (row.status === "livree") totalRevenue = revenue; // CA = commandes livrées
  }

  const statuses = ["nouvelle", "confirmee", "preparation", "livraison", "livree", "annulee"];
  const result: Record<string, number> = { total: totalCount };
  for (const s of statuses) result[s] = stats[s]?.count ?? 0;
  result.revenueLivree = totalRevenue;

  return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
}
