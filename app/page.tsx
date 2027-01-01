import { prisma } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { storefrontImages } from "@/lib/productImages";
import Header from "@/components/storefront/Header";
import Footer from "@/components/storefront/Footer";
import Marketplace from "@/components/storefront/Marketplace";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [products, categories, settings] = await Promise.all([
    prisma.product.findMany({
      where: { isActive: true },
      include: { variants: { orderBy: { sortOrder: "asc" } }, category: true },
      orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }],
    }),
    prisma.category.findMany({ where: { isActive: true }, orderBy: [{ sortOrder: "asc" }, { name: "asc" }] }),
    getSettings(),
  ]);

  const serializableProducts = products.map((product) => ({
    id: product.id,
    slug: product.slug,
    name: product.name,
    description: product.description,
    shortDescription: product.shortDescription,
    priceFcfa: product.priceFcfa,
    oldPriceFcfa: product.oldPriceFcfa,
    images: storefrontImages(product.images),
    isNew: product.isNew,
    isPopular: product.isPopular,
    isFeatured: product.isFeatured,
    category: product.category,
    variants: product.variants,
  }));

  return (
    <>
      <Header shopName={settings.shopName} logoUrl={settings.logoUrl} />
      <Marketplace
        products={serializableProducts}
        categories={categories}
        settings={{
          shopName: settings.shopName,
          description: settings.description,
          bannerUrl: settings.bannerUrl,
          bannerTitle: settings.bannerTitle,
          bannerLink: settings.bannerLink,
        }}
      />
      <Footer shopName={settings.shopName} tagline={settings.tagline} whatsapp={settings.whatsapp} contactPhone={settings.contactPhone} />
    </>
  );
}
