"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { formatFcfa } from "@/lib/format";

type CartItem = { productId: string; variantId: string; quantity: number };
type Product = {
  id: string;
  name: string;
  slug: string;
  priceFcfa: number;
  images: { url: string }[];
  variants: { id: string; name: string; stock: number; isActive: boolean }[];
};

export default function CartClient() {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setCart(JSON.parse(localStorage.getItem("kayro-cart") ?? "[]"));
    fetch("/api/storefront/products").then((response) => response.json()).then((body) => setProducts(body.products ?? [])).finally(() => setLoading(false));
  }, []);

  const rows = useMemo(() => cart.map((item) => {
    const product = products.find((candidate) => candidate.id === item.productId);
    const variant = product?.variants.find((candidate) => candidate.id === item.variantId);
    return product && variant ? { item, product, variant } : null;
  }).filter(Boolean) as { item: CartItem; product: Product; variant: Product["variants"][number] }[], [cart, products]);
  const total = rows.reduce((sum, row) => sum + row.product.priceFcfa * row.item.quantity, 0);

  const persist = (next: CartItem[]) => {
    setCart(next);
    localStorage.setItem("kayro-cart", JSON.stringify(next));
    window.dispatchEvent(new Event("kayro-cart-updated"));
  };

  const query = rows.map((row) => `produit=${row.product.id}&variante=${row.variant.id}&q=${row.item.quantity}`).join("&");

  return (
    <main className="mx-auto min-h-[70vh] max-w-6xl px-5 py-12 md:px-8">
      <h1 className="font-display text-4xl font-semibold">Votre panier</h1>
      {loading ? <p className="mt-8 text-muted">Chargement…</p> : rows.length === 0 ? (
        <div className="mt-10 rounded-2xl bg-cream p-10 text-center"><p className="font-semibold">Votre panier est vide.</p><Link href="/#produits" className="btn btn-primary mt-5 px-6 py-3">Découvrir les produits</Link></div>
      ) : (
        <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_22rem]">
          <div className="space-y-4">
            {rows.map(({ item, product, variant }) => (
              <div key={`${item.productId}-${item.variantId}`} className="flex gap-4 rounded-2xl border border-ink/10 bg-white p-4">
                {product.images?.[0] && <img src={product.images[0].url} alt={product.name} className="h-28 w-28 rounded-xl object-cover" />}
                <div className="flex-1">
                  <a href={`/produit/${product.slug}`} className="font-semibold">{product.name}</a>
                  <p className="text-sm text-muted">{variant.name}</p>
                  <p className="mt-2 font-bold">{formatFcfa(product.priceFcfa)}</p>
                  <div className="mt-3 flex items-center gap-3">
                    <input type="number" min={1} max={variant.stock} value={item.quantity} onChange={(event) => persist(cart.map((candidate) => candidate === item ? { ...candidate, quantity: Math.max(1, Math.min(Number(event.target.value), variant.stock)) } : candidate))} className="field w-20" aria-label={`Quantité de ${product.name}`} />
                    <button type="button" onClick={() => persist(cart.filter((candidate) => candidate !== item))} className="text-sm font-semibold text-brick">Supprimer</button>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <aside className="h-fit rounded-2xl border border-ink/10 bg-white p-6">
            <h2 className="font-display text-xl font-semibold">Récapitulatif</h2>
            <div className="mt-5 flex justify-between font-bold"><span>Total produits</span><span>{formatFcfa(total)}</span></div>
            <p className="mt-2 text-xs text-muted">Les frais de livraison sont calculés à la commande.</p>
            <a href={`/commander?${query}`} className="btn btn-primary mt-6 w-full px-6 py-4">PASSER COMMANDE</a>
          </aside>
        </div>
      )}
    </main>
  );
}
