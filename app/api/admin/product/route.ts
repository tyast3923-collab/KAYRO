import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getAdminFromRequest } from "@/lib/apiAuth";
import { productUpdateSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const admin = await getAdminFromRequest(request);
  if (!admin) return NextResponse.json({ error: "Non authentifié." }, { status: 401 });

  const product = await prisma.product.findFirst({
    include: { variants: { orderBy: { sortOrder: "asc" } } },
  });
  if (!product) return NextResponse.json({ error: "Produit introuvable." }, { status: 404 });
  return NextResponse.json({ product });
}

// Mise à jour du produit, des photos et des couleurs — visible immédiatement en boutique.
export async function PUT(request: Request) {
  const admin = await getAdminFromRequest(request);
  if (!admin) return NextResponse.json({ error: "Non authentifié." }, { status: 401 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Requête invalide." }, { status: 400 });
  }

  const parsed = productUpdateSchema.safeParse(body);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return NextResponse.json({ error: issue.message, field: issue.path[0] ?? null }, { status: 422 });
  }
  const data = parsed.data;

  const product = await prisma.product.findFirst();
  if (!product) return NextResponse.json({ error: "Produit introuvable." }, { status: 404 });

  const incomingIds = new Set(data.variants.filter((v) => v.id).map((v) => v.id as string));

  const updated = await prisma.$transaction(async (tx) => {
    await tx.product.update({
      where: { id: product.id },
      data: {
        name: data.name,
        description: data.description,
        priceFcfa: data.priceFcfa,
        isActive: data.isActive,
        images: data.images,
        features: data.features,
      },
    });

    // Couleurs : mise à jour / création / suppression
    for (let i = 0; i < data.variants.length; i++) {
      const v = data.variants[i];
      if (v.id) {
        await tx.productVariant.update({
          where: { id: v.id },
          data: { name: v.name, stock: v.stock, isActive: v.isActive, sortOrder: i + 1 },
        });
      } else {
        await tx.productVariant.create({
          data: {
            productId: product.id,
            name: v.name,
            stock: v.stock,
            isActive: v.isActive,
            sortOrder: i + 1,
          },
        });
      }
    }

    const toDelete = (await tx.productVariant.findMany({ where: { productId: product.id } }))
      .map((v) => v.id)
      .filter((id) => !incomingIds.has(id));
    if (toDelete.length > 0) {
      await tx.productVariant.deleteMany({ where: { id: { in: toDelete } } });
    }

    return tx.product.findUnique({ where: { id: product.id }, include: { variants: { orderBy: { sortOrder: "asc" } } } });
  });

  return NextResponse.json({ product: updated });
}
