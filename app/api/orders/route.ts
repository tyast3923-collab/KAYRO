import { NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import { prisma } from "@/lib/db";
import { getSettings, deliveryFeeFor } from "@/lib/settings";
import { orderCreateSchema } from "@/lib/validation";
import { rateLimit, clientIp } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

// Alphabet sans caractères ambigus pour les numéros de commande.
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

function generateOrderNumber(): string {
  const d = new Date();
  const ymd = `${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, "0")}${String(
    d.getDate()
  ).padStart(2, "0")}`;
  const suffix = Array.from(randomBytes(5))
    .map((b) => ALPHABET[b % ALPHABET.length])
    .join("");
  return `BOU-${ymd}-${suffix}`;
}

const GENERIC_ERROR = "Impossible d'enregistrer votre commande pour le moment. Réessayez dans un instant.";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Requête invalide." }, { status: 400 });
  }

  // 1) Validation stricte des données (zod, côté serveur)
  const parsed = orderCreateSchema.safeParse(body);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const field = issue.path[0];
    return NextResponse.json(
      { error: issue.message, field: field ?? null },
      { status: 422 }
    );
  }
  const data = parsed.data;

  // 2) Anti-spam : champ leurre rempli → refus silencieux
  if (data.company) {
    return NextResponse.json({ error: GENERIC_ERROR }, { status: 400 });
  }

  // 3) Anti-spam : soumission trop rapide (robot)
  if (data.formStartedAt && Date.now() - data.formStartedAt < 2500) {
    return NextResponse.json(
      { error: "Formulaire soumis trop vite — prenez le temps de vérifier vos informations." },
      { status: 429 }
    );
  }

  // 4) Limitation de débit : par adresse IP et par numéro de téléphone
  const ip = clientIp(request);
  const ipLimit = rateLimit(`ip:${ip}`, 6, 60 * 60 * 1000);
  if (!ipLimit.ok) {
    return NextResponse.json(
      { error: `Trop de commandes envoyées. Réessayez dans ${Math.ceil(ipLimit.retryAfterSec / 60)} minute(s).` },
      { status: 429, headers: { "Retry-After": String(ipLimit.retryAfterSec) } }
    );
  }
  const phoneLimit = rateLimit(`tel:${data.phoneMain}`, 3, 24 * 60 * 60 * 1000);
  if (!phoneLimit.ok) {
    return NextResponse.json(
      { error: "Trop de commandes pour ce numéro aujourd'hui. Si c'est une erreur, contactez-nous." },
      { status: 429 }
    );
  }

  try {
    const settings = await getSettings();
    const product = await prisma.product.findFirst({
      where: data.productId ? { id: data.productId, isActive: true } : { isActive: true },
      include: { variants: true },
    });
    if (!product) {
      return NextResponse.json({ error: "Le produit n'est plus disponible." }, { status: 409 });
    }

    const variant = product.variants.find((v) => v.id === data.variantId && v.isActive);
    if (!variant) {
      return NextResponse.json({ error: "Couleur choisie indisponible.", field: "variantId" }, { status: 422 });
    }

    const maxQty = Math.max(1, settings.maxQuantity);
    if (data.quantity < 1 || data.quantity > maxQty) {
      return NextResponse.json(
        { error: `Quantité invalide (1 à ${maxQty}).`, field: "quantity" },
        { status: 422 }
      );
    }
    if (variant.stock < data.quantity) {
      return NextResponse.json(
        { error: `Stock insuffisant pour « ${variant.name} » (${variant.stock} restant(s)).` },
        { status: 409 }
      );
    }

    // 5) Protection contre les soumissions répétées identiques (< 10 min)
    const tenMinAgo = new Date(Date.now() - 10 * 60 * 1000);
    const duplicate = await prisma.order.findFirst({
      where: {
        phoneMain: data.phoneMain,
        quartier: data.quartier,
        createdAt: { gte: tenMinAgo },
        status: { not: "annulee" },
      },
      orderBy: { createdAt: "desc" },
    });
    if (duplicate) {
      return NextResponse.json(
        {
          error:
            "Une commande identique vient d'être enregistrée pour ce numéro. Votre commande est déjà bien reçue.",
          orderNumber: duplicate.orderNumber,
        },
        { status: 409 }
      );
    }

    const unitPriceFcfa = product.priceFcfa;
    const deliveryFeeFcfa = deliveryFeeFor(settings, data.city);
    const totalFcfa = unitPriceFcfa * data.quantity + deliveryFeeFcfa;

    // 6) Transaction : décrément du stock + création de la commande
    const order = await prisma.$transaction(async (tx) => {
      const reserved = await tx.productVariant.updateMany({
        where: { id: variant.id, stock: { gte: data.quantity } },
        data: { stock: { decrement: data.quantity } },
      });
      if (reserved.count === 0) {
        throw new Error("STOCK_INSUFFISANT");
      }

      for (let attempt = 0; attempt < 6; attempt++) {
        try {
          return await tx.order.create({
            data: {
              orderNumber: generateOrderNumber(),
              status: "nouvelle",
              firstName: data.firstName,
              lastName: data.lastName,
              phoneMain: data.phoneMain,
              phoneAlt: data.phoneAlt,
              city: data.city,
              commune: data.commune,
              quartier: data.quartier,
              secteur: data.secteur,
              addressDetails: data.addressDetails,
              landmark: data.landmark,
              requestedDeliveryAt: data.requestedDeliveryAt,
              unitPriceFcfa,
              deliveryFeeFcfa,
              totalFcfa,
              quantity: data.quantity,
              items: {
                create: {
                  productId: product.id,
                  variantId: variant.id,
                  variantName: variant.name,
                  quantity: data.quantity,
                  unitPriceFcfa,
                },
              },
            },
          });
        } catch (e) {
          if (typeof e === "object" && e !== null && (e as { code?: string }).code === "P2002") {
            continue; // collision de numéro de commande → nouvelle tentative
          }
          throw e;
        }
      }
      throw new Error("NUMERO_UNIQUE_IMPOSSIBLE");
    });

    return NextResponse.json(
      {
        orderNumber: order.orderNumber,
        totalFcfa: order.totalFcfa,
        message: "Commande enregistrée",
      },
      { status: 201 }
    );
  } catch (e) {
    const message = e instanceof Error ? e.message : "";
    if (message === "STOCK_INSUFFISANT") {
      return NextResponse.json({ error: "Stock insuffisant — la commande n'a pas été enregistrée." }, { status: 409 });
    }
    console.error("[orders:POST]", e);
    return NextResponse.json({ error: GENERIC_ERROR }, { status: 500 });
  }
}
