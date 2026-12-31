import { prisma } from "@/lib/db";
import { getAdminFromRequest } from "@/lib/apiAuth";
import { buildOrderWhere, readFilters } from "@/lib/adminQuery";
import { statusLabel } from "@/lib/format";

export const dynamic = "force-dynamic";

// Export CSV des commandes (compatible Excel FR : séparateur « ; », UTF-8 BOM).
// Respecte les filtres actifs de la vue (recherche, statut, dates).
export async function GET(request: Request) {
  const admin = await getAdminFromRequest(request);
  if (!admin) return new Response("Non authentifié.", { status: 401 });

  const url = new URL(request.url);
  const where = buildOrderWhere(readFilters(url));

  const orders = await prisma.order.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: 10000,
    include: { items: true },
  });

  const HEADERS = [
    "Numéro de commande",
    "Date et heure",
    "Nom",
    "Prénom",
    "Téléphone principal",
    "Téléphone secondaire",
    "Ville",
    "Commune / arrondissement",
    "Quartier",
    "Secteur",
    "Adresse / indication",
    "Point de repère",
    "Produit",
    "Couleur",
    "Quantité",
    "Prix unitaire (FCFA)",
    "Frais de livraison (FCFA)",
    "Montant total (FCFA)",
    "Statut",
    "Note interne",
  ];

  const esc = (v: unknown): string => `"${String(v ?? "").replace(/"/g, '""').replace(/\r?\n/g, " ")}"`;

  const rows = orders.map((o) => {
    const item = o.items[0];
    return [
      o.orderNumber,
      o.createdAt.toLocaleString("fr-FR"),
      o.lastName,
      o.firstName,
      `+226 ${o.phoneMain}`,
      o.phoneAlt ? `+226 ${o.phoneAlt}` : "",
      o.city,
      o.commune,
      o.quartier,
      o.secteur ?? "",
      o.addressDetails,
      o.landmark ?? "",
      item ? item.variantName ? `Gourde isotherme KAYRO (${item.variantName})` : "Gourde isotherme KAYRO" : "Gourde isotherme KAYRO",
      item?.variantName ?? "",
      o.quantity,
      o.unitPriceFcfa,
      o.deliveryFeeFcfa,
      o.totalFcfa,
      statusLabel(o.status),
      o.adminNote ?? "",
    ].map(esc).join(";");
  });

  const csv = "\uFEFF" + [HEADERS.map(esc).join(";"), ...rows].join("\r\n") + "\r\n";

  const date = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="commandes-${date}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
