import { prisma } from "./db";

// ─────────────────────────────────────────────────────────────────────────
//  PARAMÈTRES DE LA BOUTIQUE (modifiables depuis le dashboard administrateur)
//  Les valeurs ci-dessous sont des VALEURS PAR DÉFAUT de démarrage :
//  le marchand DOIT les ajuster (prix de vente, frais de livraison, contact…)
//  dans Paramètres → elles s'appliquent immédiatement sur la boutique.
// ─────────────────────────────────────────────────────────────────────────

export type Testimonial = {
  name: string;
  city: string;
  text: string;
};

export type ShopSettings = {
  shopName: string;
  tagline: string;
  description: string;
  logoUrl: string;
  bannerUrl: string;
  bannerTitle: string;
  bannerLink: string;
  primaryColor: string;
  facebookUrl: string;
  instagramUrl: string;
  tiktokUrl: string;
  /** Numéro WhatsApp du marchand au format international SANS « + » ni espaces (ex. 22670123456). Vide = bouton masqué. */
  whatsapp: string;
  /** Numéro de téléphone affiché pour joindre la boutique (format libre). Vide = non affiché. */
  contactPhone: string;
  /** Frais de livraison par défaut (FCFA) — utilisés pour toute ville absente de cityFees. */
  defaultDeliveryFee: number;
  /** Frais de livraison par ville (FCFA). Les clés alimentent aussi la liste des villes du formulaire. */
  cityFees: Record<string, number>;
  /** Quantité maximale commandable par commande. */
  maxQuantity: number;
  /**
   * Témoignages clients : UNIQUEMENT des témoignages réels et vérifiés, ajoutés
   * par le marchand. Vide par défaut → la section n'est pas affichée (aucun faux avis).
   */
  testimonials: Testimonial[];
};

const SETTING_KEY = "shop";

export const DEFAULT_SETTINGS: ShopSettings = {
  shopName: "KAYRO",
  tagline: "Qualité, praticité et style pour votre quotidien",
  description: "Bienvenue chez KAYRO, votre boutique en ligne dédiée à la découverte de produits soigneusement sélectionnés pour améliorer votre quotidien. Découvrez une sélection variée de produits alliant qualité, praticité, style et accessibilité. Explorez nos nouveautés, profitez de nos offres et commandez facilement vos articles préférés. Avec KAYRO, le shopping devient simple, rapide et agréable.",
  logoUrl: "/img/kayro-logo.png",
  bannerUrl: "",
  bannerTitle: "Découvrez les essentiels de votre quotidien",
  bannerLink: "/#produits",
  primaryColor: "#17150f",
  facebookUrl: "",
  instagramUrl: "",
  tiktokUrl: "",
  whatsapp: "",
  contactPhone: "",
  defaultDeliveryFee: 0,
  // Frais indicatifs par ville — À AJUSTER dans l'administration (Paramètres → Livraison).
  cityFees: {
    "Ouagadougou": 0,
    "Bobo-Dioulasso": 2000,
    "Koudougou": 2500,
    "Ouahigouya": 2500,
    "Kaya": 2500,
    "Fada N'gourma": 2500,
    "Tenkodogo": 2500,
    "Ziniaré": 2500,
    "Manga": 2500,
    "Banfora": 3000,
    "Gaoua": 3000,
    "Dédougou": 3000,
    "Réo": 3000,
    "Pô": 3000,
  },
  maxQuantity: 5,
  testimonials: [],
};

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

/** Fusionne les valeurs stockées avec les défauts (robuste aux champs manquants). */
export function mergeSettings(stored: unknown): ShopSettings {
  const out: ShopSettings = { ...DEFAULT_SETTINGS };
  if (!isRecord(stored)) return out;
  for (const key of Object.keys(DEFAULT_SETTINGS) as (keyof ShopSettings)[]) {
    const v = stored[key];
    if (v === undefined || v === null) continue;
    if (key === "cityFees") {
      if (isRecord(v)) {
        const fees: Record<string, number> = {};
        for (const [city, fee] of Object.entries(v)) {
          const n = Number(fee);
          if (city.trim() && Number.isFinite(n) && n >= 0) fees[city.trim()] = Math.round(n);
        }
        out.cityFees = fees;
      }
    } else if (key === "testimonials") {
      if (Array.isArray(v)) {
        out.testimonials = v
          .filter((t): t is Testimonial =>
            isRecord(t) && typeof t.name === "string" && typeof t.text === "string" &&
            t.name.trim() !== "" && t.text.trim() !== "" && typeof t.city === "string"
          )
          .map((t) => ({ name: t.name.trim(), city: (t.city || "").trim(), text: t.text.trim() }));
      }
    } else if (key === "maxQuantity" || key === "defaultDeliveryFee") {
      const n = Number(v);
      if (Number.isFinite(n) && n >= 0) out[key] = Math.round(n) as never;
    } else if (typeof v === "string") {
      (out[key] as string) = v.trim() as never;
    }
  }
  return out;
}

/** Lit les paramètres depuis la base (avec valeurs par défaut en secours). */
export async function getSettings(): Promise<ShopSettings> {
  const row = await prisma.setting.findUnique({ where: { key: SETTING_KEY } });
  return mergeSettings(row?.value ?? null);
}

/** Écrit les paramètres (validation effectuée par l'appelant). */
export async function saveSettings(value: ShopSettings): Promise<void> {
  await prisma.setting.upsert({
    where: { key: SETTING_KEY },
    update: { value: value as object },
    create: { key: SETTING_KEY, value: value as object },
  });
}

/** Frais de livraison pour une ville donnée. */
export function deliveryFeeFor(settings: ShopSettings, city: string): number {
  const fee = settings.cityFees[city];
  return fee ?? settings.defaultDeliveryFee;
}

/** Liste des villes proposées au client (clés de cityFees + « Autre ville »). */
export function cityOptions(settings: ShopSettings): string[] {
  return [...Object.keys(settings.cityFees).sort((a, b) => a.localeCompare(b, "fr")), "Autre ville"];
}
