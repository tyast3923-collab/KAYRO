import { prisma } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { formatFcfa } from "@/lib/format";
import type { ProductDTO } from "@/lib/types";
import { storefrontImages } from "@/lib/productImages";
import Header from "@/components/storefront/Header";
import ProductPanel from "@/components/storefront/ProductPanel";
import Faq from "@/components/storefront/Faq";
import Footer from "@/components/storefront/Footer";
import Reveal from "@/components/Reveal";
import {
  IconCash,
  IconClock,
  IconLeaf,
  IconSnowflake,
  IconFlame,
  IconBag,
  IconTruck,
  IconPin,
  IconWhatsApp,
  IconSparkle,
} from "@/components/icons";

export const dynamic = "force-dynamic"; // les modifications de l'administration apparaissent immédiatement

const FEATURE_ICONS = [IconSnowflake, IconFlame, IconBag, IconLeaf, IconTruck, IconSparkle];

export default async function HomePage() {
  const [products, settings] = await Promise.all([
    prisma.product.findMany({
      where: { isActive: true },
      include: { variants: { orderBy: { sortOrder: "asc" } } },
      orderBy: { createdAt: "asc" },
    }),
    getSettings(),
  ]);
  const product = products[0];

  if (!product) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-6 px-6 text-center">
        <IconSparkle className="h-10 w-10 text-gold" />
        <h1 className="font-display text-3xl font-semibold">La boutique est en préparation</h1>
        <p className="max-w-md text-inksoft">
          Notre vitrine arrive très bientôt. Revenez dans quelques instants pour commander votre bouteille
          isotherme.
        </p>
      </main>
    );
  }

  const dto: ProductDTO = {
    name: product.name,
    description: product.description,
    priceFcfa: product.priceFcfa,
    images: storefrontImages(product.images),
    features: Array.isArray(product.features) ? (product.features as string[]) : [],
    isActive: product.isActive,
    variants: product.variants.map((v) => ({
      id: v.id,
      name: v.name,
      stock: v.stock,
      isActive: v.isActive,
    })),
  };

  const feeValues = [...Object.values(settings.cityFees), settings.defaultDeliveryFee].filter((n) => n > 0);
  const minDeliveryFee = feeValues.length ? Math.min(...feeValues) : 0;
  const heroImage = dto.images[0];
  const showTestimonials = settings.testimonials.length > 0;

  return (
    <>
      <Header shopName={settings.shopName} />

      <main>
        {/* ── HERO ─────────────────────────────────────────────────── */}
        <section className="relative overflow-hidden">
          <div
            aria-hidden
            className="pointer-events-none absolute -right-40 -top-40 h-[540px] w-[540px] rounded-full bg-sand/70 blur-3xl"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute -left-52 top-64 h-[420px] w-[420px] rounded-full bg-goldsoft/60 blur-3xl"
          />

          <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 pb-16 pt-10 md:px-8 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16 lg:pb-24 lg:pt-16">
            <div className="animate-rise">
              <p className="inline-flex items-center gap-2 rounded-full border border-gold/30 bg-goldsoft/70 px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-gold">
                <IconPin className="h-3.5 w-3.5" /> Burkina Faso · Paiement à la livraison
              </p>
              <h1 className="mt-5 font-display text-4xl font-semibold leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl">
                {product.name}
                <span className="mt-2 block text-2xl font-medium text-gold sm:text-3xl">{settings.tagline}</span>
              </h1>
              <p className="mt-5 max-w-xl text-lg leading-relaxed text-inksoft">{product.description}</p>

              <div className="mt-7 flex flex-wrap items-center gap-4">
                <div className="flex items-baseline gap-2">
                  <span className="font-display text-4xl font-bold">{formatFcfa(product.priceFcfa)}</span>
                </div>
                <span className="rounded-full bg-ink px-3 py-1.5 text-xs font-semibold text-ivory">
                  + livraison selon votre ville
                </span>
              </div>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <a href="/commander" className="btn btn-primary px-8 py-4 text-base">
                  COMMANDER MAINTENANT
                </a>
                <a href="#produit" className="btn btn-outline px-7 py-4 text-base">
                  Voir les photos
                </a>
              </div>

              <ul className="mt-8 grid max-w-lg grid-cols-2 gap-3 text-sm font-medium text-inksoft">
                {(
                  [
                    ["Vous ne payez qu'à la réception", IconCash],
                    ["Commande en moins de 2 minutes", IconClock],
                    ["Conservation fraîcheur & chaleur", IconSnowflake],
                    ["Réutilisable au quotidien", IconLeaf],
                  ] as [string, typeof IconCash][]
                ).map(([label, Icon]) => (
                  <li key={String(label)} className="flex items-center gap-2.5 rounded-xl bg-white/70 px-3 py-2.5 shadow-sm">
                    <Icon className="h-4.5 w-4.5 shrink-0 text-gold" />
                    {label}
                  </li>
                ))}
              </ul>
            </div>

            {heroImage && (
              <div className="animate-pop relative mx-auto w-full max-w-md lg:max-w-none">
                <div className="overflow-hidden rounded-[2.2rem] border border-ink/8 bg-white shadow-[0_45px_90px_-50px_rgba(23,21,15,0.5)]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={heroImage.url}
                    alt={heroImage.alt ?? product.name}
                    className="aspect-square w-full object-cover"
                    loading="eager"
                    fetchPriority="high"
                    decoding="async"
                  />
                </div>
                <div className="absolute -left-4 top-8 flex items-center gap-2 rounded-full bg-white px-4 py-2.5 text-xs font-bold text-ink shadow-lg sm:-left-7">
                  <IconCash className="h-4 w-4 text-leaf" /> Paiement à la livraison
                </div>
                <div className="absolute -right-2 bottom-10 flex items-center gap-2 rounded-full bg-ink px-4 py-2.5 text-xs font-bold text-ivory shadow-lg sm:-right-6">
                  <IconSnowflake className="h-4 w-4 text-goldlight" /> Fraîcheur longue durée
                </div>
              </div>
            )}
          </div>
        </section>

        {/* ── BANDEAU CONFIANCE ─────────────────────────────────────── */}
        <section className="border-y border-ink/8 bg-cream/70">
          <div className="mx-auto grid max-w-6xl grid-cols-2 gap-6 px-5 py-8 text-center md:grid-cols-4 md:px-8">
            {(
              [
                ["Paiement à la livraison", IconCash],
                ["Livraison à votre adresse", IconTruck],
                ["Commande en 1 minute", IconClock],
                ["Réutilisable & pratique", IconLeaf],
              ] as [string, typeof IconCash][]
            ).map(([label, Icon]) => (
              <div key={String(label)} className="flex flex-col items-center gap-2.5">
                <Icon className="h-6 w-6 text-gold" />
                <p className="text-sm font-semibold text-inksoft">{label}</p>
              </div>
            ))}
          </div>
        </section>

        {products.length > 0 && (
          <section className="border-y border-ink/8 bg-cream/50 py-16">
            <div className="mx-auto max-w-6xl px-5 md:px-8">
              <Reveal className="mb-10 text-center">
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-gold">Notre catalogue</p>
                <h2 className="mt-2 font-display text-3xl font-semibold">Découvrez tous nos produits</h2>
              </Reveal>
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {products.map((item) => {
                  const image = storefrontImages(item.images)[0];
                  return (
                    <article key={item.id} className="group overflow-hidden rounded-2xl border border-ink/10 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
                      {image && (
                        image.type === "video" ? (
                          <video src={image.url} muted playsInline preload="metadata" className="aspect-square w-full object-cover" />
                        ) : (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={image.url} alt={image.alt ?? item.name} className="aspect-square w-full object-cover" />
                        )
                      )}
                      <div className="p-5">
                        <a href={`/produit/${item.slug}`} className="font-display text-xl font-semibold group-hover:text-gold">
                          {item.name}
                        </a>
                        <p className="mt-2 line-clamp-2 text-sm text-inksoft">{item.description}</p>
                        <div className="mt-4 flex items-center justify-between gap-3">
                          <strong>{formatFcfa(item.priceFcfa)}</strong>
                          <a href={`/produit/${item.slug}`} className="btn btn-primary px-4 py-2 text-sm">Voir le produit</a>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* ── PRODUIT / GALERIE / CHOIX ─────────────────────────────── */}
        <section id="produit" className="scroll-mt-20 py-16 lg:py-24">
          <div className="mx-auto max-w-6xl px-5 md:px-8">
            <Reveal className="mb-10 text-center">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-gold">Notre produit</p>
              <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight sm:text-4xl">
                Choisissez votre bouteille
              </h2>
            </Reveal>
            <Reveal delay={100}>
              <ProductPanel
                name={dto.name}
                priceFcfa={dto.priceFcfa}
                images={dto.images}
                variants={dto.variants}
                maxQuantity={settings.maxQuantity}
                minDeliveryFee={minDeliveryFee}
              />
            </Reveal>
          </div>
        </section>

        {/* ── CARACTÉRISTIQUES ─────────────────────────────────────── */}
        <section id="caracteristiques" className="scroll-mt-20 border-y border-ink/8 bg-cream/50 py-16 lg:py-24">
          <div className="mx-auto max-w-6xl px-5 md:px-8">
            <Reveal className="mb-10 text-center">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-gold">Caractéristiques</p>
              <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight sm:text-4xl">
                Pensée pour votre quotidien
              </h2>
            </Reveal>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {dto.features.map((feature, i) => {
                const Icon = FEATURE_ICONS[i % FEATURE_ICONS.length];
                return (
                  <Reveal key={feature} delay={(i % 3) * 80}>
                    <div className="h-full rounded-2xl border border-ink/8 bg-white p-6 shadow-[0_16px_40px_-30px_rgba(23,21,15,0.35)]">
                      <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-goldsoft text-gold">
                        <Icon className="h-5 w-5" />
                      </span>
                      <p className="mt-4 font-semibold leading-snug">{feature}</p>
                    </div>
                  </Reveal>
                );
              })}
            </div>
          </div>
        </section>

        {/* ── USAGES ───────────────────────────────────────────────── */}
        <section className="py-16 lg:py-24">
          <div className="mx-auto max-w-6xl px-5 md:px-8">
            <Reveal className="mb-10 text-center">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-gold">Votre bouteille, partout</p>
              <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight sm:text-4xl">
                Elle vous accompagne toute la journée
              </h2>
            </Reveal>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {[
                ["Au travail", "Gardez votre eau fraîche sur votre bureau, du premier café au dernier e-mail."],
                ["Pour les études", "Hydratation facile entre les cours, à la bibliothèque ou en révision."],
                ["En déplacement", "Une bouteille solide qui suit vos trajets quotidiens sans encombrer."],
                ["Au sport", "Après l'effort, une boisson à bonne température vous attend."],
              ].map(([title, text], i) => (
                <Reveal key={title} delay={i * 70}>
                  <div className="h-full rounded-2xl bg-ink p-6 text-ivory shadow-[0_24px_50px_-32px_rgba(23,21,15,0.8)]">
                    <p className="font-display text-xl font-semibold text-goldlight">{title}</p>
                    <p className="mt-3 text-sm leading-relaxed text-ivory/75">{text}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* ── PAIEMENT À LA LIVRAISON ───────────────────────────────── */}
        <section id="paiement" className="scroll-mt-20 border-y border-ink/8 bg-cream/50 py-16 lg:py-24">
          <div className="mx-auto max-w-6xl px-5 md:px-8">
            <Reveal className="mb-10 text-center">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-gold">Zéro risque</p>
              <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight sm:text-4xl">
                Commandez maintenant, payez à la livraison
              </h2>
              <p className="mx-auto mt-4 max-w-2xl text-inksoft">
                « Commandez maintenant et payez uniquement lorsque vous recevez votre bouteille. » Aucun paiement en
                ligne, aucune carte bancaire — vous réglez en espèces au livreur.
              </p>
            </Reveal>
            <div className="grid gap-5 md:grid-cols-3">
              {[
                ["1", "Vous commandez", "Remplissez le formulaire en moins de 2 minutes : couleur, quantité, adresse de livraison."],
                ["2", "Nous confirmons", "Nous vous contactons rapidement par téléphone pour confirmer votre commande et la livraison."],
                ["3", "Vous payez en recevant", "Réglez en espèces au livreur, uniquement quand votre bouteille est entre vos mains."],
              ].map(([step, title, text], i) => (
                <Reveal key={step} delay={i * 90}>
                  <div className="relative h-full rounded-2xl border border-ink/8 bg-white p-7">
                    <span className="absolute -top-5 left-7 flex h-10 w-10 items-center justify-center rounded-full bg-ink font-display text-lg font-bold text-goldlight shadow-lg">
                      {step}
                    </span>
                    <p className="mt-3 font-display text-xl font-semibold">{title}</p>
                    <p className="mt-2.5 text-sm leading-relaxed text-inksoft">{text}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* ── TÉMOIGNAGES (uniquement si réels, vérifiés, ajoutés par le marchand) ── */}
        {showTestimonials && (
          <section className="py-16 lg:py-24">
            <div className="mx-auto max-w-6xl px-5 md:px-8">
              <Reveal className="mb-10 text-center">
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-gold">Elles et ils en parlent</p>
                <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight sm:text-4xl">
                  Retours de nos clients
                </h2>
              </Reveal>
              <div className="grid gap-5 md:grid-cols-3">
                {settings.testimonials.map((t, i) => (
                  <Reveal key={`${t.name}-${i}`} delay={i * 80}>
                    <figure className="flex h-full flex-col rounded-2xl border border-ink/8 bg-white p-6 shadow-[0_16px_40px_-30px_rgba(23,21,15,0.35)]">
                      <blockquote className="flex-1 text-sm leading-relaxed text-inksoft">« {t.text} »</blockquote>
                      <figcaption className="mt-4 text-sm font-semibold">
                        {t.name}
                        {t.city && <span className="font-normal text-muted"> · {t.city}</span>}
                      </figcaption>
                    </figure>
                  </Reveal>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* ── FAQ ──────────────────────────────────────────────────── */}
        <section id="faq" className="scroll-mt-20 border-y border-ink/8 bg-cream/50 py-16 lg:py-24">
          <div className="mx-auto max-w-6xl px-5 md:px-8">
            <Reveal className="mb-10 text-center">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-gold">Questions fréquentes</p>
              <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight sm:text-4xl">
                Vous vous demandez sûrement…
              </h2>
            </Reveal>
            <Reveal>
              <Faq />
            </Reveal>
          </div>
        </section>

        {/* ── CTA FINAL ────────────────────────────────────────────── */}
        <section className="bg-ink py-16 text-center text-ivory lg:py-20">
          <div className="mx-auto max-w-3xl px-5 md:px-8">
            <Reveal>
              <IconSnowflake className="mx-auto h-9 w-9 text-goldlight" />
              <h2 className="mt-4 font-display text-3xl font-semibold tracking-tight sm:text-4xl">
                Prêt(e) à ne plus jamais boire tiède ?
              </h2>
              <p className="mx-auto mt-4 max-w-xl text-ivory/70">
                Commandez votre gourde isotherme KAYRO maintenant — vous ne payez qu’à la livraison.
              </p>
              <a href="/commander" className="btn btn-primary mt-7 px-9 py-4 text-base">
                COMMANDER MAINTENANT
              </a>
              {settings.whatsapp && (
                <p className="mt-6 text-sm text-ivory/60">
                  Une question ?{" "}
                  <a
                    href={`https://wa.me/${settings.whatsapp}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 font-semibold text-goldlight hover:underline"
                  >
                    <IconWhatsApp className="h-4 w-4" /> Écrivez-nous sur WhatsApp
                  </a>
                </p>
              )}
            </Reveal>
          </div>
        </section>
      </main>

      <Footer
        shopName={settings.shopName}
        tagline={settings.tagline}
        whatsapp={settings.whatsapp}
        contactPhone={settings.contactPhone}
      />

      {/* Bouton WhatsApp flottant (affiché uniquement si un numéro est configuré) */}
      {settings.whatsapp && (
        <a
          href={`https://wa.me/${settings.whatsapp}`}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Discuter sur WhatsApp"
          className="fixed bottom-5 right-5 z-40 flex h-13 w-13 items-center justify-center rounded-full bg-[#1FAF54] p-3.5 text-white shadow-[0_12px_30px_-8px_rgba(31,175,84,0.7)] transition-transform hover:scale-110"
        >
          <IconWhatsApp className="h-7 w-7" />
        </a>
      )}
    </>
  );
}
