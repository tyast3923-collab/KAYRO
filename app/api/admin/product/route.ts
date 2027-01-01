import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getAdminFromRequest } from "@/lib/apiAuth";
import { productUpdateSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const admin = await getAdminFromRequest(request);
  if (!admin) return NextResponse.json({ error: "Non authentifié." }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");

  if (id) {
    const product = await prisma.product.findUnique({
      where: { id },
      include: { variants: { orderBy: { sortOrder: "asc" } } },
    });
    if (!product) return NextResponse.json({ error: "Produit introuvable." }, { status: 404 });
    return NextResponse.json({ product });
  }

  const products = await prisma.product.findMany({
    include: { variants: { orderBy: { sortOrder: "asc" } }, category: true },
    orderBy: { createdAt: "asc" },
  });
  return NextResponse.json({ products });
}

export async function POST(request: Request) {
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
    return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 422 });
  }

  const data = parsed.data;
  const baseSlug = data.name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80) || "produit";
  const slug = `${baseSlug}-${crypto.randomUUID().slice(0, 8)}`;
  const product = await prisma.product.create({
    data: {
      slug,
      name: data.name,
      description: data.description,
      shortDescription: data.shortDescription,
      priceFcfa: data.priceFcfa,
      oldPriceFcfa: data.oldPriceFcfa,
      isActive: data.isActive,
      isNew: data.isNew,
      isPopular: data.isPopular,
      isFeatured: data.isFeatured,
      categoryId: data.categoryId,
      images: data.images,
      features: data.features,
      variants: {
        create: data.variants.map((variant, sortOrder) => ({
          name: variant.name,
          stock: variant.stock,
          isActive: variant.isActive,
          sortOrder: sortOrder + 1,
        })),
      },
    },
    include: { variants: { orderBy: { sortOrder: "asc" } } },
  });

  return NextResponse.json({ product }, { status: 201 });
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

  const { searchParams } = new URL(request.url);
  const productId = searchParams.get("id");
  const product = productId
    ? await prisma.product.findUnique({ where: { id: productId } })
    : await prisma.product.findFirst();
  if (!product) return NextResponse.json({ error: "Produit introuvable." }, { status: 404 });

  const incomingIds = new Set(data.variants.filter((v) => v.id).map((v) => v.id as string));

  const updated = await prisma.$transaction(async (tx) => {
    await tx.product.update({
      where: { id: product.id },
      data: {
        name: data.name,
        description: data.description,
        shortDescription: data.shortDescription,
        priceFcfa: data.priceFcfa,
        oldPriceFcfa: data.oldPriceFcfa,
        isActive: data.isActive,
        isNew: data.isNew,
        isPopular: data.isPopular,
        isFeatured: data.isFeatured,
        categoryId: data.categoryId,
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

export async function DELETE(request: Request) {
  const admin = await getAdminFromRequest(request);
  if (!admin) return NextResponse.json({ error: "Non authentifié." }, { status: 401 });

  try {
    const productId = new URL(request.url).searchParams.get("id");
    if (!productId) return NextResponse.json({ error: "Produit requis." }, { status: 400 });

    const product = await prisma.product.findUnique({ where: { id: productId } });
    if (!product) return NextResponse.json({ error: "Produit introuvable." }, { status: 404 });

    const orderCount = await prisma.orderItem.count({ where: { productId } });
    if (orderCount > 0) {
      const archived = await prisma.product.update({
        where: { id: productId },
        data: { isActive: false },
        include: { variants: { orderBy: { sortOrder: "asc" } } },
      });
      return NextResponse.json({
        product: archived,
        archived: true,
        message: "Produit retiré de la boutique car il est lié à des commandes.",
      });
    }

    await prisma.$transaction([
      prisma.productVariant.deleteMany({ where: { productId } }),
      prisma.product.delete({ where: { id: productId } }),
    ]);
    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error("[admin/product:DELETE]", error);
    return NextResponse.json({ error: "Impossible de supprimer ce produit pour le moment." }, { status: 500 });
  }
}
