"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { dotColorFor } from "@/lib/colorDot";
import { formatFcfa } from "@/lib/format";
import { normalizePhoneBf } from "@/lib/validation";
import type { PublicConfigDTO, VariantDTO } from "@/lib/types";
import { IconCash, IconCheck, IconMinus, IconPlus, IconTruck, IconX } from "../icons";

type FormState = {
  firstName: string;
  lastName: string;
  phoneMain: string;
  quartier: string;
  requestedDeliveryAt: string;
  company: string; // champ leurre — invisible, doit rester vide
};

const EMPTY_FORM: FormState = {
  firstName: "",
  lastName: "",
  phoneMain: "",
  quartier: "",
  requestedDeliveryAt: "",
  company: "",
};

export default function CommanderForm({
  initialVariantId,
  initialQty,
  initialConfig,
}: {
  initialVariantId: string | null;
  initialQty: number;
  initialConfig: PublicConfigDTO | null;
}) {
  const router = useRouter();
  const [config] = useState<PublicConfigDTO | null>(initialConfig);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [variantId, setVariantId] = useState<string | null>(initialVariantId);
  const [quantity, setQuantity] = useState(initialQty);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const startedAt = useRef<number>(0);
  const [minimumDelivery, setMinimumDelivery] = useState("");
  const [maximumDelivery, setMaximumDelivery] = useState("");
  const [cartItems, setCartItems] = useState<{ productId: string; variantId: string; quantity: number }[]>([]);
  const [cartTotal, setCartTotal] = useState<number | null>(null);

  useEffect(() => {
    const stored = JSON.parse(localStorage.getItem("kayro-cart") ?? "[]") as { productId: string; variantId: string; quantity: number }[];
    setCartItems(stored);
    if (stored.length > 1) {
      fetch("/api/storefront/products")
        .then((response) => response.json())
        .then((body) => {
          const products = body.products as { id: string; priceFcfa: number }[];
          setCartTotal(stored.reduce((sum, item) => sum + (products.find((product) => product.id === item.productId)?.priceFcfa ?? 0) * item.quantity, 0));
        });
    }
  }, []);

  // Horodatage de l'affichage du formulaire (anti-robots : soumission < 2,5 s rejetée)
  useEffect(() => {
    startedAt.current = Date.now();
    const now = Date.now();
    const formatLocal = (timestamp: number) => {
      const date = new Date(timestamp);
      const offset = date.getTimezoneOffset();
      return new Date(date.getTime() - offset * 60 * 1000).toISOString().slice(0, 16);
    };
    setMinimumDelivery(formatLocal(now + 30 * 60 * 1000));
    setMaximumDelivery(formatLocal(now + 8 * 60 * 60 * 1000));
  }, []);

  const product = config?.product ?? null;
  const settings = config?.settings;
  const activeVariants = useMemo(() => product?.variants.filter((v) => v.isActive) ?? [], [product]);
  const variant = activeVariants.find((v) => v.id === variantId) ?? activeVariants.find((v) => v.stock > 0) ?? null;
  const maxQty = Math.min(settings?.maxQuantity ?? 5, variant?.stock ?? 1);
  const qty = Math.max(1, Math.min(quantity, Math.max(1, maxQty)));
  const fee = settings?.defaultDeliveryFee ?? null;
  const total = cartTotal !== null ? cartTotal + (fee ?? 0) : product ? product.priceFcfa * qty + (fee ?? 0) : null;
  const available = activeVariants.some((v) => v.stock > 0);

  const setField = (name: keyof FormState) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const value = e.target.type === "checkbox" ? (e.target as HTMLInputElement).checked : e.target.value;
    setForm((f) => ({ ...f, [name]: value }));
    setFieldErrors((prev) => {
      if (!prev[name]) return prev;
      const next = { ...prev };
      delete next[name];
      return next;
    });
  };

  const validateClient = (): boolean => {
    const errors: Record<string, string> = {};
    if (form.lastName.trim().length < 2) errors.lastName = "Votre nom est requis.";
    if (form.firstName.trim().length < 2) errors.firstName = "Votre prénom est requis.";
    if (!normalizePhoneBf(form.phoneMain)) errors.phoneMain = "Numéro invalide (ex. 70 12 34 56).";
    if (form.quartier.trim().length < 2) errors.quartier = "Quartier requis.";
    if (!form.requestedDeliveryAt) errors.requestedDeliveryAt = "Choisissez une heure de livraison.";
    else {
      const deliveryTime = new Date(form.requestedDeliveryAt).getTime();
      if (deliveryTime < Date.now() + 30 * 60 * 1000) {
        errors.requestedDeliveryAt = "La livraison doit être prévue dans au moins 30 minutes.";
      } else if (deliveryTime > Date.now() + 8 * 60 * 60 * 1000) {
        errors.requestedDeliveryAt = "La livraison doit être prévue dans au plus 8 heures.";
      }
    }
    if (!variant) errors.variantId = "Choisissez une couleur.";
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      setSubmitError("Veuillez corriger les champs signalés avant de confirmer.");
      return false;
    }
    return true;
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    if (!validateClient() || !variant || !product) return;
    setSubmitting(true);

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: product.id,
          firstName: form.firstName.trim(),
          lastName: form.lastName.trim(),
          phoneMain: form.phoneMain,
          quartier: form.quartier.trim(),
          city: "Ouagadougou",
          commune: "Ouagadougou",
          addressDetails: "À confirmer par téléphone",
          requestedDeliveryAt: new Date(form.requestedDeliveryAt).toISOString(),
          variantId: variant.id,
          quantity: qty,
          items: cartItems.length > 1 ? cartItems : undefined,
          confirm: true,
          company: form.company,
          formStartedAt: startedAt.current,
        }),
      });
      const body = (await res.json().catch(() => ({}))) as {
        error?: string;
        orderNumber?: string;
      };

      if (res.ok && body.orderNumber) {
        localStorage.removeItem("kayro-cart");
        router.push(`/commande/${body.orderNumber}`);
        return;
      }
      if (res.status === 409 && body.orderNumber) {
        // Doublon détecté → on redirige vers la commande déjà enregistrée
        router.push(`/commande/${body.orderNumber}`);
        return;
      }
      setSubmitError(body.error ?? "Une erreur est survenue. Réessayez.");
    } catch {
      setSubmitError("Connexion impossible. Vérifiez votre réseau et réessayez.");
    } finally {
      setSubmitting(false);
    }
  };

  // ── États de chargement ─────────────────────────────────────────────────
  if (!config) {
    return (
      <div className="mx-auto max-w-xl px-5 py-20 text-center">
        <p className="font-display text-2xl font-semibold">Impossible de charger la boutique</p>
        <p className="mt-3 text-inksoft">Vérifiez votre connexion puis rechargez la page.</p>
        <button onClick={() => window.location.reload()} className="btn btn-dark mt-6 px-6 py-3">
          Récharger
        </button>
      </div>
    );
  }

  if (!settings) {
    return null; // configuration incohérente — ne devrait pas se produire
  }

  if (!product || !available) {
    return (
      <div className="mx-auto max-w-xl px-5 py-20 text-center">
        <p className="font-display text-2xl font-semibold">Produit momentanément indisponible</p>
        <p className="mt-3 text-inksoft">Toutes les couleurs sont actuellement épuisées. Revenez bientôt !</p>
        <Link href="/" className="btn btn-dark mt-6 px-6 py-3">
          Retour à la boutique
        </Link>
      </div>
    );
  }

  const err = (name: string) => fieldErrors[name];
  const fieldClass = (name: string) => `field ${err(name) ? "field-error" : ""}`;

  return (
    <form onSubmit={submit} noValidate className="mx-auto grid max-w-6xl gap-8 px-5 py-10 md:px-8 lg:grid-cols-[1.25fr_0.75fr]">
      {/* ── COLONNE FORMULAIRE ── */}
      <div className="space-y-8">
        <div>
          <Link href="/" className="text-sm font-semibold text-gold hover:underline">
            ← Retour à la boutique
          </Link>
          <h1 className="mt-3 font-display text-3xl font-semibold tracking-tight sm:text-4xl">
            Finaliser ma commande
          </h1>
          <p className="mt-2 flex items-center gap-2 text-sm font-medium text-leaf">
            <IconCash className="h-4.5 w-4.5" />
            Commandez maintenant et payez uniquement lorsque vous recevez votre bouteille.
          </p>
        </div>

        {/* 1 · Informations personnelles */}
        <fieldset className="rounded-2xl border border-ink/10 bg-white p-6 shadow-sm">
          <legend className="px-2 font-display text-lg font-semibold">1 · Vos informations</legend>
          <div className="mt-4 grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="nom" className="label">
                Nom <span className="text-brick">*</span>
              </label>
              <input id="nom" className={fieldClass("lastName")} placeholder="Ex. : OUÉDRAOGO" autoComplete="family-name"
                value={form.lastName} onChange={setField("lastName")} required />
              {err("lastName") && <p className="mt-1.5 text-xs font-medium text-brick">{err("lastName")}</p>}
            </div>
            <div>
              <label htmlFor="prenom" className="label">
                Prénom <span className="text-brick">*</span>
              </label>
              <input id="prenom" className={fieldClass("firstName")} placeholder="Ex. : Aminata" autoComplete="given-name"
                value={form.firstName} onChange={setField("firstName")} required />
              {err("firstName") && <p className="mt-1.5 text-xs font-medium text-brick">{err("firstName")}</p>}
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="tel1" className="label">
                Numéro de téléphone <span className="text-brick">*</span>
              </label>
              <input id="tel1" type="tel" inputMode="tel" className={fieldClass("phoneMain")} placeholder="Ex. : 70 12 34 56" autoComplete="tel"
                value={form.phoneMain} onChange={setField("phoneMain")} required />
              <p className="mt-1.5 text-xs text-muted">8 chiffres — formats 70 12 34 56, 070 12 34 56 ou +226 acceptés.</p>
              {err("phoneMain") && <p className="mt-1 text-xs font-medium text-brick">{err("phoneMain")}</p>}
            </div>
          </div>
        </fieldset>

        {/* 2 · Livraison */}
        <fieldset className="rounded-2xl border border-ink/10 bg-white p-6 shadow-sm">
          <legend className="px-2 font-display text-lg font-semibold">2 · Livraison à Ouagadougou</legend>
          <div className="mt-4 grid gap-5 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="quartier" className="label">
                Quartier <span className="text-brick">*</span>
              </label>
              <input id="quartier" className={fieldClass("quartier")} placeholder="Ex. : Pissy, Gounghin…" autoComplete="off"
                value={form.quartier} onChange={setField("quartier")} required />
              {err("quartier") && <p className="mt-1.5 text-xs font-medium text-brick">{err("quartier")}</p>}
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="livraison" className="label">
                Heure de livraison souhaitée <span className="text-brick">*</span>
              </label>
              <input
                id="livraison"
                type="datetime-local"
                min={minimumDelivery}
                max={maximumDelivery}
                className={fieldClass("requestedDeliveryAt")}
                value={form.requestedDeliveryAt}
                onChange={setField("requestedDeliveryAt")}
                required
              />
              <p className="mt-1.5 text-xs text-muted">Choisissez une livraison entre 30 minutes et 8 heures à partir de maintenant.</p>
              {err("requestedDeliveryAt") && <p className="mt-1.5 text-xs font-medium text-brick">{err("requestedDeliveryAt")}</p>}
            </div>
          </div>
        </fieldset>

        {/* 3 · Couleur */}
        <fieldset className="rounded-2xl border border-ink/10 bg-white p-6 shadow-sm">
          <legend className="px-2 font-display text-lg font-semibold">3 · Votre bouteille</legend>
          <p className="label mt-4 mb-3">Couleur souhaitée <span className="text-brick">*</span></p>
          <div className="flex flex-wrap gap-2.5">
            {activeVariants.map((v: VariantDTO) => {
              const out = v.stock <= 0;
              const selected = v.id === variant?.id;
              return (
                <button
                  key={v.id}
                  type="button"
                  disabled={out}
                  onClick={() => setVariantId(v.id)}
                  className={`btn gap-2 border px-4 py-2.5 text-sm ${
                    selected ? "border-ink bg-ink text-ivory" : "border-ink/15 bg-white text-inksoft"
                  } ${out ? "cursor-not-allowed opacity-40 line-through" : "hover:border-gold"}`}
                  aria-pressed={selected}
                >
                  <span aria-hidden className="h-4 w-4 rounded-full border border-ink/20" style={{ backgroundColor: dotColorFor(v.name) }} />
                  {v.name}
                  {out && <span className="text-xs font-normal">(épuisée)</span>}
                </button>
              );
            })}
          </div>
          {err("variantId") && <p className="mt-2 text-xs font-medium text-brick">{err("variantId")}</p>}
          {variant && variant.stock > 0 && variant.stock <= 5 && (
            <p className="mt-2.5 text-xs font-medium text-gold">⚠ Plus que {variant.stock} bouteille(s) « {variant.name} » en stock.</p>
          )}
        </fieldset>

        {submitError && (
          <div role="alert" className="flex items-start gap-3 rounded-xl border border-brick/25 bg-brick/6 px-4 py-3.5 text-sm text-brick">
            <IconX className="mt-0.5 h-5 w-5 shrink-0" />
            <span>{submitError}</span>
          </div>
        )}

        {/* Champ leurre anti-robots — invisible pour les humains */}
        <input
          type="text"
          name="company"
          value={form.company}
          onChange={setField("company")}
          className="hidden"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
        />

        <button type="submit" disabled={submitting} className="btn btn-primary w-full px-8 py-4 text-base">
          {submitting ? "Envoi en cours…" : "CONFIRMER MA COMMANDE"}
        </button>
        <p className="pb-6 text-center text-xs text-muted">
          En confirmant, vous recevrez un numéro de commande. Aucun paiement en ligne — tout se règle à la livraison.
        </p>
      </div>

      {/* ── RÉCAPITULATIF (sticky) ── */}
      <aside className="lg:sticky lg:top-24 lg:self-start">
        <div className="rounded-2xl border border-ink/10 bg-white p-6 shadow-[0_25px_50px_-40px_rgba(23,21,15,0.5)]">
          <h2 className="font-display text-xl font-semibold">Récapitulatif</h2>

          <div className="mt-4 flex gap-4">
            {product.images[0] && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={product.images[0].url} alt={product.images[0].alt ?? product.name}
                className="h-20 w-20 rounded-xl border border-ink/8 object-cover" />
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">{product.name}</p>
              <p className="text-sm text-muted">Couleur : {variant ? variant.name : "—"}</p>
              <div className="mt-2 inline-flex items-center rounded-full border border-ink/15 bg-white p-1">
                <button type="button" onClick={() => setQuantity((q) => Math.max(1, q - 1))} disabled={qty <= 1}
                  className="btn h-7 w-7 p-0 text-ink" aria-label="Diminuer la quantité">
                  <IconMinus className="h-3.5 w-3.5" />
                </button>
                <span className="w-10 text-center font-bold">{qty}</span>
                <button type="button" onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))} disabled={qty >= maxQty}
                  className="btn h-7 w-7 p-0 text-ink" aria-label="Augmenter la quantité">
                  <IconPlus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>

          <dl className="mt-5 space-y-2.5 border-t border-ink/10 pt-5 text-sm">
            <div className="flex justify-between text-inksoft">
              <dt>Prix unitaire</dt>
              <dd className="font-semibold text-ink">{formatFcfa(product.priceFcfa)}</dd>
            </div>
            <div className="flex justify-between text-inksoft">
              <dt>Sous-total ({qty})</dt>
              <dd className="font-semibold text-ink">{formatFcfa(product.priceFcfa * qty)}</dd>
            </div>
            <div className="flex justify-between text-inksoft">
              <dt>Frais de livraison (Ouagadougou)</dt>
              <dd className="font-semibold text-ink">
                {fee === null ? <span className="text-muted">selon la ville</span> : formatFcfa(fee)}
              </dd>
            </div>
            <div className="flex items-baseline justify-between border-t border-ink/10 pt-3">
              <dt className="font-semibold">Montant total à payer</dt>
              <dd className="font-display text-2xl font-bold">{total !== null ? formatFcfa(total) : "—"}</dd>
            </div>
          </dl>

          <p className="mt-4 flex items-start gap-2 rounded-xl bg-leafsoft px-3.5 py-3 text-xs font-medium text-leaf">
            <IconTruck className="mt-0.5 h-4 w-4 shrink-0" />
            À payer en espèces à la livraison — sous réserve de confirmation par téléphone.
          </p>
        </div>

        <ul className="mt-5 space-y-2.5 text-sm text-inksoft">
          <li className="flex items-center gap-2.5">
            <IconCheck className="h-4 w-4 shrink-0 text-leaf" /> Aucun paiement en ligne
          </li>
          <li className="flex items-center gap-2.5">
            <IconCheck className="h-4 w-4 shrink-0 text-leaf" /> Vos données servent uniquement à la livraison
          </li>
        </ul>
      </aside>
    </form>
  );
}
