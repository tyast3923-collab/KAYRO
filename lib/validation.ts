import { z } from "zod";
import { ORDER_STATUSES } from "./format";

// ─────────────────────────────────────────────────────────────────────────
//  VALIDATION — partagée entre le frontend et l'API (zod).
//  Toute donnée entrante est revalidée côté serveur, quelle que soit la source.
// ─────────────────────────────────────────────────────────────────────────

// ── Téléphones (Burkina Faso : 8 chiffres, ex. 70 12 34 56) ───────────────

/** Normalise un numéro burkinabè en 8 chiffres ; '' si invalide. */
export function normalizePhoneBf(input: string): string {
  const digits = String(input ?? "").replace(/\D/g, "");
  let local = "";
  if (digits.length === 8) local = digits;
  else if (digits.length === 9 && digits.startsWith("0")) local = digits.slice(1);
  else if (digits.length === 11 && digits.startsWith("226")) local = digits.slice(3);
  else if (digits.length === 13 && digits.startsWith("00226")) local = digits.slice(5);
  return local;
}

export const phoneBf = z
  .string()
  .trim()
  .min(1, "Numéro de téléphone requis")
  .transform((v, ctx) => {
    const local = normalizePhoneBf(v);
    if (!local) {
      ctx.addIssue({ code: "custom", message: "Numéro invalide (format attendu : 8 chiffres, ex. 70 12 34 56)" });
      return z.NEVER;
    }
    return local;
  });

// ── Création de commande (page publique) ──────────────────────────────────

export const orderCreateSchema = z.object({
  productId: z.string().trim().min(1).optional(),

  // Informations personnelles
  firstName: z.string().trim().min(2, "Nom trop court").max(60, "Nom trop long"),
  lastName: z.string().trim().min(2, "Prénom trop court").max(60, "Prénom trop long"),
  phoneMain: phoneBf,
  phoneAlt: z.literal("").optional().transform(() => undefined),

  // Informations de livraison
  city: z.literal("Ouagadougou").default("Ouagadougou"),
  commune: z.literal("Ouagadougou").default("Ouagadougou"),
  quartier: z.string().trim().min(2, "Quartier requis").max(120),
  secteur: z.literal("").optional().transform(() => undefined),
  addressDetails: z.string().trim().min(1).max(400).default("À confirmer par téléphone"),
  landmark: z.literal("").optional().transform(() => undefined),
  requestedDeliveryAt: z
    .string()
    .min(1, "Heure de livraison requise")
    .transform((value, ctx) => {
      const date = new Date(value);
      if (Number.isNaN(date.getTime()) || date.getTime() < Date.now() + 30 * 60 * 1000) {
        ctx.addIssue({ code: "custom", message: "Choisissez une livraison dans au moins 30 minutes." });
        return z.NEVER;
      }
      if (date.getTime() > Date.now() + 8 * 60 * 60 * 1000) {
        ctx.addIssue({ code: "custom", message: "Choisissez une livraison dans au plus 8 heures." });
        return z.NEVER;
      }
      return date;
    }),

  // Commande
  variantId: z.string().trim().min(1).optional(),
  quantity: z.number({ message: "Quantité invalide" }).int().min(1).optional(),
  items: z.array(z.object({
    productId: z.string().trim().min(1),
    variantId: z.string().trim().min(1),
    quantity: z.number().int().min(1).max(50),
  })).min(1).max(50).optional(),

  // Confirmation obligatoire + anti-spam
  confirm: z.literal(true).optional().default(true),
  company: z.string().max(0).optional().default(""), // champ leurre (honeypot) — doit rester vide
  formStartedAt: z.number().optional(),
});
export type OrderCreateInput = z.infer<typeof orderCreateSchema>;

// ── Administration ────────────────────────────────────────────────────────

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Adresse e-mail invalide"),
  password: z.string().min(1, "Mot de passe requis"),
});

export const statusChangeSchema = z.object({
  status: z.enum(ORDER_STATUSES),
});

export const passwordChangeSchema = z.object({
  currentPassword: z.string().min(1, "Mot de passe actuel requis"),
  newPassword: z
    .string()
    .min(10, "Le nouveau mot de passe doit contenir au moins 10 caractères")
    .max(200)
    .refine((v) => /[A-Za-z]/.test(v) && /[0-9]/.test(v), "Le mot de passe doit contenir au moins une lettre et un chiffre"),
});

export const productUpdateSchema = z.object({
  name: z.string().trim().min(2, "Nom requis").max(120),
  description: z.string().trim().min(10, "Description trop courte").max(4000),
  shortDescription: z.string().trim().max(500).optional().default(""),
  priceFcfa: z.number().int().min(100, "Prix minimum : 100 FCFA").max(10_000_000),
  oldPriceFcfa: z.number().int().min(100).max(10_000_000).optional().nullable(),
  isActive: z.boolean(),
  isNew: z.boolean().optional().default(false),
  isPopular: z.boolean().optional().default(false),
  isFeatured: z.boolean().optional().default(false),
  categoryId: z.string().trim().min(1).optional().nullable(),
  features: z.array(z.string().trim().min(2).max(200)).max(12),
  images: z
    .array(
      z.object({
        url: z.string().trim().min(1).max(500),
        alt: z.string().trim().max(200).optional(),
        type: z.enum(["image", "video"]).optional().default("image"),
      })
    )
    .max(10),
  variants: z
    .array(
      z.object({
        id: z.string().optional(),
        name: z.string().trim().min(1, "Nom de couleur requis").max(40),
        stock: z.number().int().min(0, "Stock invalide").max(100_000),
        isActive: z.boolean(),
      })
    )
    .max(20),
});

export const settingsUpdateSchema = z.object({
  shopName: z.string().trim().min(2, "Nom de boutique requis").max(60),
  tagline: z.string().trim().min(2, "Accroche requise").max(160),
  description: z.string().trim().min(20).max(1000).optional().default(""),
  logoUrl: z.string().trim().max(500).optional().default("/img/kayro-logo.png"),
  bannerUrl: z.string().trim().max(500).optional().default(""),
  bannerTitle: z.string().trim().max(160).optional().default(""),
  bannerLink: z.string().trim().max(500).optional().default("/#produits"),
  primaryColor: z.string().trim().regex(/^#[0-9a-fA-F]{6}$/).optional().default("#17150f"),
  facebookUrl: z.string().trim().max(300).optional().default(""),
  instagramUrl: z.string().trim().max(300).optional().default(""),
  tiktokUrl: z.string().trim().max(300).optional().default(""),
  whatsapp: z
    .string()
    .trim()
    .max(20)
    .transform((v) => {
      if (!v) return "";
      const digits = v.replace(/\D/g, "");
      // Numéro local burkinabè (8 chiffres) → ajouter l'indicatif 226 pour wa.me
      if (digits.length === 8) return `226${digits}`;
      // Sinon (déjà avec indicatif, ou format international) → conserver les chiffres
      return digits;
    })
    .optional()
    .default(""),
  contactPhone: z.string().trim().max(40).optional().default(""),
  defaultDeliveryFee: z.number().int().min(0).max(100_000),
  cityFees: z.array(z.object({ city: z.string().trim().min(2).max(60), fee: z.number().int().min(0).max(100_000) })).max(80),
  maxQuantity: z.number().int().min(1).max(50),
  testimonials: z
    .array(
      z.object({
        name: z.string().trim().min(2).max(60),
        city: z.string().trim().max(60).optional().default(""),
        text: z.string().trim().min(5).max(600),
      })
    )
    .max(20),
});

export const adminNoteSchema = z.object({
  adminNote: z.string().trim().max(1000).optional().default(""),
});
