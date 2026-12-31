import type { Metadata } from "next";
import { prisma } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import CommanderForm from "@/components/storefront/CommanderForm";
import type { PublicConfigDTO } from "@/lib/types";
import { storefrontImages } from "@/lib/productImages";

export const metadata: Metadata = {
  title: "Commander chez KAYRO — Paiement à la livraison",
  description:
    "Commandez votre gourde isotherme KAYRO : nom, téléphone, quartier et heure de livraison. Payez à la réception.",
  robots: { index: false, follow: true },
};

export const dynamic = "force-dynamic";

export default async function CommanderPage({
  searchParams,
}: PageProps<"/commander">) {
  const { variante, q, produit } = await searchParams;
  const initialVariantId = typeof variante === "string" ? variante : null;
  const initialProductId = typeof produit === "string" ? produit : null;
  const initialQty = Math.max(1, Math.min(9, Number.parseInt(String(Array.isArray(q) ? q[0] : q), 10) || 1));

  // Configuration chargée côté serveur → formulaire utilisable immédiatement
  const [product, settings] = await Promise.all([
    prisma.product.findFirst({
      where: initialProductId ? { id: initialProductId, isActive: true } : { isActive: true },
      include: { variants: { where: { isActive: true }, orderBy: { sortOrder: "asc" } } },
    }),
    getSettings(),
  ]);

  const initialConfig: PublicConfigDTO = {
    product: product
      ? {
          id: product.id,
          name: product.name,
          description: product.description,
          priceFcfa: product.priceFcfa,
          images: storefrontImages(product.images),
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

  return (
    <main className="min-h-screen bg-ivory">
      <CommanderForm
        initialVariantId={initialVariantId}
        initialQty={initialQty}
        initialConfig={initialConfig}
      />
    </main>
  );
}
