import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getAdminFromRequest } from "@/lib/apiAuth";
import { statusChangeSchema, adminNoteSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

const ACTIVE_STATUSES = new Set(["nouvelle", "confirmee", "preparation", "livraison"]);

type RouteContext = { params: Promise<{ id: string }> };

async function loadOrder(id: string) {
  return prisma.order.findUnique({ where: { id }, include: { items: true } });
}

// ── Détail d'une commande ─────────────────────────────────────────────────
export async function GET(request: Request, context: RouteContext) {
  const admin = await getAdminFromRequest(request);
  if (!admin) return NextResponse.json({ error: "Non authentifié." }, { status: 401 });

  const { id } = await context.params;
  const order = await loadOrder(id);
  if (!order) return NextResponse.json({ error: "Commande introuvable." }, { status: 404 });
  return NextResponse.json({ order });
}

// ── Modification (statut et/ou note interne) ──────────────────────────────
export async function PATCH(request: Request, context: RouteContext) {
  const admin = await getAdminFromRequest(request);
  if (!admin) return NextResponse.json({ error: "Non authentifié." }, { status: 401 });

  const { id } = await context.params;
  const order = await loadOrder(id);
  if (!order) return NextResponse.json({ error: "Commande introuvable." }, { status: 404 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Requête invalide." }, { status: 400 });
  }

  const asRecord = typeof body === "object" && body !== null ? (body as Record<string, unknown>) : {};

  // Note interne seule
  if (!("status" in asRecord)) {
    const parsed = adminNoteSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Données invalides." }, { status: 422 });
    const updated = await prisma.order.update({
      where: { id },
      data: { adminNote: parsed.data.adminNote || null },
      include: { items: true },
    });
    return NextResponse.json({ order: updated });
  }

  // Changement de statut
  const parsed = statusChangeSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Statut invalide." }, { status: 422 });
  const newStatus = parsed.data.status;
  const oldStatus = order.status;
  if (newStatus === oldStatus) {
    return NextResponse.json({ order });
  }

  const item = order.items[0];

  // Annulation → restitution du stock (une seule fois)
  if (newStatus === "annulee" && ACTIVE_STATUSES.has(oldStatus) && item?.variantId) {
    await prisma.$transaction([
      prisma.productVariant.update({
        where: { id: item.variantId },
        data: { stock: { increment: order.quantity } },
      }),
      prisma.order.update({ where: { id }, data: { status: newStatus }, include: { items: true } }),
    ]);
  } else if (newStatus !== "annulee" && oldStatus === "annulee" && item?.variantId) {
    // Réactivation d'une commande annulée → réserve à nouveau le stock
    const reserved = await prisma.productVariant.updateMany({
      where: { id: item.variantId, stock: { gte: order.quantity } },
      data: { stock: { decrement: order.quantity } },
    });
    if (reserved.count === 0) {
      return NextResponse.json(
        { error: "Stock insuffisant pour réactiver cette commande." },
        { status: 409 }
      );
    }
    await prisma.order.update({ where: { id }, data: { status: newStatus } });
  } else {
    await prisma.order.update({ where: { id }, data: { status: newStatus } });
  }

  const updated = await loadOrder(id);
  return NextResponse.json({ order: updated });
}

// ── Suppression (avec confirmation côté interface) ────────────────────────
export async function DELETE(request: Request, context: RouteContext) {
  const admin = await getAdminFromRequest(request);
  if (!admin) return NextResponse.json({ error: "Non authentifié." }, { status: 401 });

  const { id } = await context.params;
  const order = await loadOrder(id);
  if (!order) return NextResponse.json({ error: "Commande introuvable." }, { status: 404 });

  const item = order.items[0];

  // Restock uniquement si la commande était encore « en cours »
  if (ACTIVE_STATUSES.has(order.status) && item?.variantId) {
    await prisma.$transaction([
      prisma.productVariant.update({
        where: { id: item.variantId },
        data: { stock: { increment: order.quantity } },
      }),
      prisma.order.delete({ where: { id } }),
    ]);
  } else {
    await prisma.order.delete({ where: { id } });
  }

  return NextResponse.json({ ok: true });
}
