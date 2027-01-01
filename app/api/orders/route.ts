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
    const requestedItems = data.items ?? [{
      productId: data.productId ?? "",
      variantId: data.variantId ?? "",
      quantity: data.quantity ?? 1,
    }];
    if (requestedItems.some((item) => !item.productId || !item.variantId)) {
      return NextResponse.json({ error: "Sélection de produit invalide.", status: 422 });
    }

    const products = await prisma.product.findMany({
      where: { id: { in: requestedItems.map((item) => item.productId) }, isActive: true },
      include: { variants: true },
    });
    if (products.length !== new Set(requestedItems.map((item) => item.productId)).size) {
      return NextResponse.json({ error: "Un produit n'est plus disponible." }, { status: 409 });
    }

    const validatedItems = requestedItems.map((item) => {
      const product = products.find((candidate) => candidate.id === item.productId)!;
      const variant = product.variants.find((candidate) => candidate.id === item.variantId && candidate.isActive);
      if (!variant) throw new Error(`VARIANT_INDISPONIBLE:${item.variantId}`);
      if (variant.stock < item.quantity) throw new Error(`STOCK_INSUFFISANT:${variant.name}`);
      return { product, variant, quantity: item.quantity };
    });

    const maxQty = Math.max(1, settings.maxQuantity);
    if (validatedItems.some((item) => item.quantity > maxQty)) {
      return NextResponse.json(
        { error: `Quantité invalide (1 à ${maxQty}).`, field: "quantity" },
        { status: 422 }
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

    const unitPriceFcfa = validatedItems[0].product.priceFcfa;
    const deliveryFeeFcfa = deliveryFeeFor(settings, data.city);
    const totalFcfa = validatedItems.reduce((sum, item) => sum + item.product.priceFcfa * item.quantity, 0) + deliveryFeeFcfa;
    const quantity = validatedItems.reduce((sum, item) => sum + item.quantity, 0);

    // 6) Transaction : décrément du stock + création de la commande
    const order = await prisma.$transaction(async (tx) => {
      for (const item of validatedItems) {
        const reserved = await tx.productVariant.updateMany({
          where: { id: item.variant.id, stock: { gte: item.quantity } },
          data: { stock: { decrement: item.quantity } },
        });
        if (reserved.count === 0) throw new Error(`STOCK_INSUFFISANT:${item.variant.name}`);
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
              quantity,
              items: {
                create: validatedItems.map((item) => ({
                  productId: item.product.id,
                  variantId: item.variant.id,
                  variantName: item.variant.name,
                  quantity: item.quantity,
                  unitPriceFcfa: item.product.priceFcfa,
                })),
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
    if (message.startsWith("STOCK_INSUFFISANT")) {
      return NextResponse.json({ error: "Stock insuffisant — la commande n'a pas été enregistrée." }, { status: 409 });
    }
    if (message.startsWith("VARIANT_INDISPONIBLE")) {
      return NextResponse.json({ error: "Une variante sélectionnée est indisponible.", status: 409 });
    }
    console.error("[orders:POST]", e);
    return NextResponse.json({ error: GENERIC_ERROR }, { status: 500 });
  }
}
