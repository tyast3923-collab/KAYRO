"use client";

import { useMemo, useState } from "react";
import { IconCheck, IconMinus, IconPlus, IconTruck } from "../icons";
import { dotColorFor } from "@/lib/colorDot";
import { formatFcfa } from "@/lib/format";
import type { ImageDTO, VariantDTO } from "@/lib/types";

type Props = {
  name: string;
  priceFcfa: number;
  images: ImageDTO[];
  variants: VariantDTO[];
  maxQuantity: number;
  minDeliveryFee: number;
};

export default function ProductPanel({ name, priceFcfa, images, variants, maxQuantity, minDeliveryFee }: Props) {
  const activeVariants = useMemo(() => variants.filter((v) => v.isActive), [variants]);
  const [variantId, setVariantId] = useState<string | null>(activeVariants.find((v) => v.stock > 0)?.id ?? null);
  const [quantity, setQuantity] = useState(1);
  const [imgIndex, setImgIndex] = useState(0);

  const variant = activeVariants.find((v) => v.id === variantId) ?? null;
  const maxQty = Math.max(1, Math.min(maxQuantity, variant?.stock ?? 0));
  const available = activeVariants.some((v) => v.stock > 0);
  const canOrder = available && !!variant && variant.stock > 0;
  const qty = Math.min(quantity, canOrder ? maxQty : 1);
  const total = priceFcfa * qty;
  const mainImage = images[imgIndex] ?? images[0];

  const selectVariant = (v: VariantDTO) => {
    if (v.stock <= 0) return;
    setVariantId(v.id);
    setQuantity((q) => Math.min(Math.max(q, 1), Math.min(maxQuantity, v.stock)));
  };

  return (
    <div className="grid gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:items-start lg:gap-14">
      {/* Galerie */}
      <div className="lg:sticky lg:top-24">
        {mainImage ? (
          <figure key={mainImage.url} className="animate-pop relative overflow-hidden rounded-[2rem] border border-ink/8 bg-white shadow-[0_30px_70px_-40px_rgba(23,21,15,0.45)]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={mainImage.url}
              alt={mainImage.alt ?? name}
              className="aspect-square w-full object-cover"
              loading="eager"
              decoding="async"
            />
          </figure>
        ) : (
          <div className="flex aspect-square items-center justify-center rounded-[2rem] border border-dashed border-ink/15 bg-white text-muted">
            Photos à venir
          </div>
        )}

        {images.length > 1 && (
          <div className="mt-4 grid grid-cols-6 gap-2.5 sm:grid-cols-6">
            {images.map((img, i) => (
              <button
                key={img.url + i}
                type="button"
                onClick={() => setImgIndex(i)}
                aria-label={`Voir la photo ${i + 1}`}
                className={`overflow-hidden rounded-xl border-2 transition-all ${
                  i === imgIndex ? "border-gold shadow-md" : "border-ink/8 opacity-80 hover:opacity-100"
                }`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={img.url} alt={img.alt ?? name} className="aspect-square w-full object-cover" loading="lazy" />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Choix & achat */}
      <div className="flex flex-col gap-6">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-gold">Sélection de votre bouteille</p>
          <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight md:text-4xl">{name}</h2>
          <p className="mt-3 text-lg font-bold">
            <span className="font-display text-4xl text-ink">{formatFcfa(priceFcfa)}</span>
          </p>
          <p className="mt-2 flex items-center gap-1.5 text-sm text-muted">
            <IconTruck className="h-4 w-4 text-gold" />
            Livraison à partir de {formatFcfa(minDeliveryFee)} — montant exact affiché lors de la commande
          </p>
        </div>

        {/* Couleurs */}
        <div>
          <p className="label mb-3">Couleur</p>
          <div className="flex flex-wrap gap-2.5">
            {activeVariants.map((v) => {
              const out = v.stock <= 0;
              const selected = v.id === variantId;
              return (
                <button
                  key={v.id}
                  type="button"
                  disabled={out}
                  onClick={() => selectVariant(v)}
                  className={`btn gap-2 border px-4 py-2.5 text-sm ${
                    selected ? "border-ink bg-ink text-ivory" : "border-ink/15 bg-white text-inksoft"
                  } ${out ? "cursor-not-allowed opacity-40 line-through" : "hover:border-gold"}`}
                  aria-pressed={selected}
                >
                  <span
                    aria-hidden
                    className="h-4 w-4 rounded-full border border-ink/20 shadow-inner"
                    style={{ backgroundColor: dotColorFor(v.name) }}
                  />
                  {v.name}
                  {out && <span className="text-xs font-normal">(épuisée)</span>}
                </button>
              );
            })}
          </div>
          {variant && variant.stock > 0 && (
            <p className="mt-2.5 text-xs font-medium text-muted">
              {variant.stock <= 3
                ? `Seulement ${variant.stock} restante(s) pour « ${variant.name} »`
                : `${variant.name} — en stock`}
            </p>
          )}
          {!available && (
            <p className="mt-2.5 rounded-xl bg-brick/8 px-3 py-2 text-sm font-medium text-brick">
              Toutes les couleurs sont actuellement épuisées. Revenez bientôt !
            </p>
          )}
        </div>

        {/* Quantité */}
        <div>
          <p className="label mb-3">Quantité</p>
          <div className="inline-flex items-center rounded-full border border-ink/15 bg-white p-1.5">
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              className="btn btn-outline h-9 w-9 border-0 p-0 text-lg"
              aria-label="Diminuer la quantité"
              disabled={qty <= 1}
            >
              <IconMinus className="h-4 w-4" />
            </button>
            <span className="w-12 text-center text-lg font-bold" aria-live="polite">
              {qty}
            </span>
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))}
              className="btn btn-outline h-9 w-9 border-0 p-0 text-lg"
              aria-label="Augmenter la quantité"
              disabled={qty >= maxQty}
            >
              <IconPlus className="h-4 w-4" />
            </button>
          </div>
          {canOrder && (
            <p className="mt-2 text-xs font-medium text-muted">
              Maximum {maxQuantity} bouteilles par commande
            </p>
          )}
        </div>

        {/* Total + CTA */}
        <div className="rounded-2xl border border-ink/8 bg-white/70 p-5 shadow-sm">
          <div className="flex items-baseline justify-between">
            <span className="text-sm font-semibold text-inksoft">
              Total ({qty} × {formatFcfa(priceFcfa)})
            </span>
            <span className="font-display text-2xl font-bold">{formatFcfa(total)}</span>
          </div>
          <p className="mt-1 text-xs text-muted">hors frais de livraison, calculés selon votre ville</p>

          {canOrder ? (
            <a
              href={`/commander?variante=${encodeURIComponent(variant!.id)}&q=${qty}`}
              className="btn btn-primary mt-4 w-full px-6 py-4 text-base"
            >
              COMMANDER MAINTENANT
            </a>
          ) : (
            <button type="button" disabled className="btn btn-primary mt-4 w-full px-6 py-4 text-base">
              Indisponible pour le moment
            </button>
          )}

          <ul className="mt-4 space-y-2 text-sm text-inksoft">
            <li className="flex items-center gap-2">
              <IconCheck className="h-4 w-4 text-leaf" /> Vous ne payez qu’à la réception
            </li>
            <li className="flex items-center gap-2">
              <IconCheck className="h-4 w-4 text-leaf" /> Confirmation rapide par téléphone
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}
