"use client";

import { useState } from "react";
type Variant = { id: string; name: string; stock: number };

export default function ProductPurchase({
  productId,
  variants,
}: {
  productId: string;
  variants: Variant[];
}) {
  const [variantId, setVariantId] = useState(variants[0]?.id ?? "");
  const [quantity, setQuantity] = useState(1);
  const [message, setMessage] = useState("");
  const variant = variants.find((item) => item.id === variantId);

  const addToCart = () => {
    if (!variant) return;
    const cart = JSON.parse(localStorage.getItem("kayro-cart") ?? "[]") as {
      productId: string;
      variantId: string;
      quantity: number;
    }[];
    const existing = cart.find((item) => item.productId === productId && item.variantId === variantId);
    if (existing) existing.quantity = Math.min(variant.stock, existing.quantity + quantity);
    else cart.push({ productId, variantId, quantity: Math.min(quantity, variant.stock) });
    localStorage.setItem("kayro-cart", JSON.stringify(cart));
    window.dispatchEvent(new Event("kayro-cart-updated"));
    setMessage("Produit ajouté au panier.");
  };

  return (
    <div>
      {variants.length > 1 && (
        <div>
          <p className="mb-2 text-sm font-semibold">Choisir une variante</p>
          <div className="flex flex-wrap gap-2">
          {variants.map((item) => (
            <button key={item.id} type="button" onClick={() => setVariantId(item.id)} className={`btn px-4 py-2 text-sm ${variantId === item.id ? "btn-dark" : "btn-outline"}`}>
              {item.name}
            </button>
          ))}
          </div>
        </div>
      )}
      <div className="mt-5 rounded-2xl border border-ink/10 bg-cream/60 p-4">
        <p className="text-sm font-semibold">Quantité</p>
        <div className="mt-2 flex items-center gap-3">
          <button type="button" onClick={() => setQuantity((value) => Math.max(1, value - 1))} className="btn btn-outline h-10 w-10 p-0" aria-label="Diminuer la quantité">−</button>
          <input type="number" min={1} max={variant?.stock ?? 1} value={quantity} onChange={(event) => setQuantity(Math.max(1, Math.min(Number(event.target.value), variant?.stock ?? 1)))} className="field w-20 text-center" aria-label="Quantité" />
          <button type="button" onClick={() => setQuantity((value) => Math.min(variant?.stock ?? 1, value + 1))} className="btn btn-outline h-10 w-10 p-0" aria-label="Augmenter la quantité">+</button>
          <span className="ml-auto text-sm font-medium text-muted">{variant?.stock ?? 0} disponible(s)</span>
        </div>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <button type="button" onClick={addToCart} className="btn btn-outline px-6 py-4">AJOUTER AU PANIER</button>
        <a href={`/commander?produit=${productId}&variante=${variantId}&q=${quantity}`} className="btn btn-primary px-6 py-4">PASSER LA COMMANDE</a>
      </div>
      {message && <p role="status" className="mt-3 text-sm font-semibold text-leaf">{message}</p>}
    </div>
  );
}
