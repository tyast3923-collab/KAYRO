"use client";

import { useMemo, useState } from "react";
import { formatFcfa } from "@/lib/format";
import type { ImageDTO } from "@/lib/types";

type Variant = { id: string; name: string; stock: number; isActive: boolean };
type Product = {
  id: string;
  slug: string;
  name: string;
  description: string;
  shortDescription?: string | null;
  priceFcfa: number;
  oldPriceFcfa?: number | null;
  images: ImageDTO[];
  isNew: boolean;
  isPopular: boolean;
  isFeatured: boolean;
  category?: { id: string; name: string; slug: string } | null;
  variants: Variant[];
};

type Props = {
  products: Product[];
  categories: { id: string; name: string; slug: string }[];
  settings: {
    shopName: string;
    description: string;
    bannerUrl: string;
    bannerTitle: string;
    bannerLink: string;
  };
};

function ProductCard({ product }: { product: Product }) {
  const image = product.images[0];
  const available = product.variants.some((variant) => variant.isActive && variant.stock > 0);
  const discount = product.oldPriceFcfa && product.oldPriceFcfa > product.priceFcfa
    ? Math.round((1 - product.priceFcfa / product.oldPriceFcfa) * 100)
    : 0;
  return (
    <article className="group overflow-hidden rounded-[1.35rem] border border-ink/10 bg-white transition duration-300 hover:-translate-y-1 hover:shadow-xl">
      <a href={`/produit/${product.slug}`} className="relative block aspect-[4/5] overflow-hidden bg-cream">
        {image?.type === "video" ? (
          <video src={image.url} muted playsInline preload="metadata" className="h-full w-full object-cover" />
        ) : image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={image.url} alt={image.alt ?? product.name} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" loading="lazy" />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-muted">Image à venir</div>
        )}
        {discount > 0 && <span className="absolute left-3 top-3 rounded-full bg-brick px-3 py-1 text-xs font-bold text-white">-{discount}%</span>}
        {product.isNew && <span className="absolute right-3 top-3 rounded-full bg-ink px-3 py-1 text-xs font-bold text-white">Nouveau</span>}
      </a>
      <div className="p-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted">{product.category?.name ?? "KAYRO"}</p>
        <a href={`/produit/${product.slug}`} className="mt-1 block font-display text-lg font-semibold leading-snug hover:text-gold">{product.name}</a>
        <p className="mt-2 line-clamp-2 text-sm text-inksoft">{product.shortDescription || product.description}</p>
        <div className="mt-4 flex items-end justify-between gap-3">
          <div>
            <strong className="text-lg">{formatFcfa(product.priceFcfa)}</strong>
            {product.oldPriceFcfa && product.oldPriceFcfa > product.priceFcfa && (
              <span className="ml-2 text-sm text-muted line-through">{formatFcfa(product.oldPriceFcfa)}</span>
            )}
          </div>
          <a href={`/produit/${product.slug}`} className={`btn px-4 py-2 text-xs ${available ? "btn-dark" : "btn-outline"}`}>
            {available ? "Voir" : "Épuisé"}
          </a>
        </div>
      </div>
    </article>
  );
}

export default function Marketplace({ products, categories, settings }: Props) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [sort, setSort] = useState("featured");
  const [maxPrice, setMaxPrice] = useState(10000000);

  const filtered = useMemo(() => {
    const result = products.filter((product) =>
      (!query || `${product.name} ${product.description} ${product.category?.name ?? ""}`.toLowerCase().includes(query.toLowerCase())) &&
      (!category || product.category?.id === category) &&
      product.priceFcfa <= maxPrice
    );
    if (sort === "price-asc") result.sort((a, b) => a.priceFcfa - b.priceFcfa);
    if (sort === "price-desc") result.sort((a, b) => b.priceFcfa - a.priceFcfa);
    if (sort === "new") result.sort((a, b) => Number(b.isNew) - Number(a.isNew));
    return result;
  }, [products, query, category, sort, maxPrice]);

  const grid = (items: Product[]) => (
    <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
      {items.map((product) => <ProductCard key={product.id} product={product} />)}
    </div>
  );

  return (
    <main>
      <section className="border-b border-ink/10 bg-white">
        <div className="mx-auto max-w-6xl px-5 py-4 md:px-8">
          <form onSubmit={(event) => event.preventDefault()} className="flex gap-2">
            <input value={query} onChange={(event) => setQuery(event.target.value)} className="field" placeholder="Rechercher un produit, une marque, une catégorie…" aria-label="Rechercher" />
            <button type="submit" className="btn btn-dark shrink-0 px-6">Rechercher</button>
          </form>
        </div>
      </section>

      {settings.bannerUrl && (
        <section className="relative min-h-[420px] overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={settings.bannerUrl} alt="" className="absolute inset-0 h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-r from-ink/85 to-ink/20" />
          <div className="relative mx-auto flex min-h-[420px] max-w-6xl items-center px-5 md:px-8">
            <div className="max-w-xl text-white">
              <p className="text-sm font-bold uppercase tracking-[0.22em] text-goldlight">Bienvenue chez {settings.shopName}</p>
              <h1 className="mt-4 font-display text-4xl font-semibold leading-tight md:text-6xl">{settings.bannerTitle}</h1>
              <p className="mt-5 leading-relaxed text-white/80">{settings.description}</p>
              <a href={settings.bannerLink || "/#produits"} className="btn btn-primary mt-7 px-7 py-3.5">Découvrir la boutique</a>
            </div>
          </div>
        </section>
      )}

      <section className="bg-white py-10" id="categories">
        <div className="mx-auto max-w-6xl px-5 md:px-8">
          <h2 className="font-display text-2xl font-semibold">Toutes nos catégories</h2>
          <div className="mt-5 flex gap-3 overflow-x-auto pb-2">
            <button onClick={() => setCategory("")} className={`btn shrink-0 px-5 py-2.5 text-sm ${!category ? "btn-dark" : "btn-outline"}`}>Tout</button>
            {categories.map((item) => <button key={item.id} onClick={() => setCategory(item.id)} className={`btn shrink-0 px-5 py-2.5 text-sm ${category === item.id ? "btn-dark" : "btn-outline"}`}>{item.name}</button>)}
          </div>
        </div>
      </section>

      {[
        ["Nouveautés", products.filter((p) => p.isNew)],
        ["Produits populaires", products.filter((p) => p.isPopular)],
        ["Nos meilleures offres", products.filter((p) => p.oldPriceFcfa && p.oldPriceFcfa > p.priceFcfa)],
      ].map(([title, items]) => (items as Product[]).length > 0 && (
        <section key={String(title)} className="py-14">
          <div className="mx-auto max-w-6xl px-5 md:px-8">
            <h2 className="font-display text-3xl font-semibold">{String(title)}</h2>
            <div className="mt-7">{grid(items as Product[])}</div>
          </div>
        </section>
      ))}

      <section id="produits" className="border-t border-ink/10 bg-white py-16">
        <div className="mx-auto max-w-6xl px-5 md:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div><p className="text-xs font-bold uppercase tracking-[0.2em] text-gold">Catalogue</p><h2 className="mt-2 font-display text-3xl font-semibold">Tous nos produits</h2></div>
            <div className="flex flex-wrap gap-2">
              <select className="field w-auto" value={sort} onChange={(event) => setSort(event.target.value)}>
                <option value="featured">Recommandés</option><option value="new">Nouveautés</option><option value="price-asc">Prix croissant</option><option value="price-desc">Prix décroissant</option>
              </select>
              <select className="field w-auto" value={maxPrice} onChange={(event) => setMaxPrice(Number(event.target.value))}>
                <option value={10000000}>Tous les prix</option><option value={25000}>Jusqu’à 25 000 FCFA</option><option value={50000}>Jusqu’à 50 000 FCFA</option><option value={100000}>Jusqu’à 100 000 FCFA</option>
              </select>
            </div>
          </div>
          <div className="mt-7">{filtered.length ? grid(filtered) : <p className="rounded-2xl bg-cream p-8 text-center text-inksoft">Aucun produit ne correspond à votre recherche.</p>}</div>
        </div>
      </section>

      <section className="py-16">
        <div className="mx-auto max-w-6xl px-5 md:px-8">
          <h2 className="font-display text-3xl font-semibold">Pourquoi choisir KAYRO ?</h2>
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {["Sélection soignée", "Paiement à la livraison", "Support client réactif", "Livraison à domicile"].map((title, index) => (
              <div key={title} className="rounded-2xl border border-ink/10 bg-white p-6"><span className="font-display text-3xl text-gold">0{index + 1}</span><h3 className="mt-4 font-semibold">{title}</h3></div>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
