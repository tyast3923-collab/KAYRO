import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { formatFcfa } from "@/lib/format";
import { storefrontImages } from "@/lib/productImages";
import Header from "@/components/storefront/Header";
import Footer from "@/components/storefront/Footer";
import { IconCash, IconTruck } from "@/components/icons";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = await prisma.product.findFirst({ where: { slug, isActive: true } });
  return product
    ? { title: `${product.name} — Boutique KAYRO`, description: product.description }
    : { title: "Produit introuvable — KAYRO" };
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const [product, settings] = await Promise.all([
    prisma.product.findFirst({
      where: { slug, isActive: true },
      include: { variants: { where: { isActive: true }, orderBy: { sortOrder: "asc" } } },
    }),
    getSettings(),
  ]);
  if (!product) notFound();

  const media = storefrontImages(product.images);
  const variants = product.variants.filter((variant) => variant.stock > 0);

  return (
    <>
      <Header shopName={settings.shopName} />
      <main className="mx-auto max-w-6xl px-5 py-10 md:px-8 lg:py-16">
        <a href="/" className="text-sm font-semibold text-inksoft hover:text-gold">← Retour à la boutique</a>
        <div className="mt-6 grid gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16">
          <div className="space-y-3">
            {media.map((item, index) =>
              item.type === "video" ? (
                <video key={`${item.url}-${index}`} src={item.url} controls playsInline preload="metadata" className="w-full rounded-3xl bg-ink" />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={`${item.url}-${index}`} src={item.url} alt={item.alt ?? product.name} className="w-full rounded-3xl object-cover" />
              )
            )}
          </div>

          <div className="lg:sticky lg:top-24 lg:self-start">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-gold">Disponible maintenant</p>
            <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight">{product.name}</h1>
            <p className="mt-4 text-3xl font-bold">{formatFcfa(product.priceFcfa)}</p>
            <p className="mt-6 whitespace-pre-line leading-relaxed text-inksoft">{product.description}</p>

            {Array.isArray(product.features) && product.features.length > 0 && (
              <ul className="mt-7 space-y-3">
                {(product.features as string[]).map((feature) => (
                  <li key={feature} className="flex gap-3">
                    <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-gold" />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
            )}

            {variants.length > 0 ? (
              <div className="mt-8 space-y-3">
                <p className="text-sm font-semibold">Options disponibles : {variants.map((variant) => variant.name).join(", ")}</p>
                <a href={`/commander?produit=${product.id}`} className="btn btn-primary w-full px-8 py-4 text-base">
                  COMMANDER CE PRODUIT
                </a>
              </div>
            ) : (
              <p className="mt-8 rounded-xl bg-brick/10 px-4 py-3 font-semibold text-brick">Produit momentanément épuisé.</p>
            )}

            <div className="mt-5 grid grid-cols-2 gap-3 text-sm">
              <div className="flex items-center gap-2 rounded-xl bg-cream p-3"><IconCash className="h-5 w-5 text-gold" /> Paiement à la livraison</div>
              <div className="flex items-center gap-2 rounded-xl bg-cream p-3"><IconTruck className="h-5 w-5 text-gold" /> Livraison à domicile</div>
            </div>
          </div>
        </div>
      </main>
      <Footer
        shopName={settings.shopName}
        tagline={settings.tagline}
        whatsapp={settings.whatsapp}
        contactPhone={settings.contactPhone}
      />
    </>
  );
}
