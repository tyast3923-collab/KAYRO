import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import type { PublicConfigDTO } from "@/lib/types";

export const dynamic = "force-dynamic";

// Configuration publique de la boutique (produit + paramètres visibles côté client).
export async function GET(request: Request) {
  const productId = new URL(request.url).searchParams.get("produit");
  const [product, settings] = await Promise.all([
    prisma.product.findFirst({
      where: productId ? { id: productId, isActive: true } : { isActive: true },
      include: { variants: { where: { isActive: true }, orderBy: { sortOrder: "asc" } } },
    }),
    getSettings(),
  ]);

  const config: PublicConfigDTO = {
    product: product
      ? {
          id: product.id,
          name: product.name,
          description: product.description,
          priceFcfa: product.priceFcfa,
          images: Array.isArray(product.images) ? (product.images as { url: string; alt?: string }[]) : [],
          features: Array.isArray(product.features) ? (product.features as string[]) : [],
          isActive: product.isActive,
          variants: product.variants.map((v) => ({ id: v.id, name: v.name, stock: v.stock, isActive: v.isActive })),
        }
      : null,
    settings: {
      shopName: settings.shopName,
      tagline: settings.tagline,
      whatsapp: settings.whatsapp,
      contactPhone: settings.contactPhone,
      defaultDeliveryFee: settings.defaultDeliveryFee,
      cityFees: settings.cityFees,
      maxQuantity: settings.maxQuantity,
      testimonials: settings.testimonials,
    },
  };

  return NextResponse.json(config, {
    headers: { "Cache-Control": "no-store" },
  });
}
