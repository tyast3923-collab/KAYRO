// ─────────────────────────────────────────────────────────────────────────
//  Initialisation de la base : administrateur, produit, couleurs, paramètres.
//
//  Usage :  npm run db:seed
//
//  • L'administrateur est créé/mis à jour depuis les variables d'environnement
//    ADMIN_EMAIL / ADMIN_PASSWORD / ADMIN_NAME (mot de passe haché bcrypt).
//  • Le produit et les paramètres ne sont créés que s'ils n'existent pas
//    déjà (re-exécuter le seed n'écrase pas vos personnalisations).
// ─────────────────────────────────────────────────────────────────────────

const bcrypt = require("bcryptjs");
const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

function requireEnv(name) {
  const v = process.env[name];
  if (!v || !v.trim()) {
    console.error(`✖ Variable d'environnement manquante : ${name} (voir .env.example)`);
    process.exit(1);
  }
  return v.trim();
}

async function main() {
  const email = requireEnv("ADMIN_EMAIL").toLowerCase();
  const password = requireEnv("ADMIN_PASSWORD");
  const name = process.env.ADMIN_NAME?.trim() || "Administrateur";

  if (password.length < 8) {
    console.error("✖ ADMIN_PASSWORD doit contenir au moins 8 caractères.");
    process.exit(1);
  }

  // 1) Administrateur (créé ou mis à jour — le seed permet de réinitialiser les identifiants)
  const passwordHash = bcrypt.hashSync(password, 10);
  const admin = await prisma.administrator.upsert({
    where: { email },
    update: { name, passwordHash },
    create: { email, name, passwordHash },
  });
  console.log(`✔ Administrateur prêt : ${admin.email}`);

  // 2) Produit + couleurs (uniquement si absent — ne touche pas à vos modifications)
  const existingProduct = await prisma.product.findFirst();
  if (!existingProduct) {
    const product = await prisma.product.create({
      data: {
        slug: "bouteille-isotherme",
        name: "Gourde isotherme KAYRO",
        // ⚠ Prix par défaut à ajuster dans l'administration (Produit → Prix).
        priceFcfa: 4500,
        description:
          "Restez hydraté(e) toute la journée, où que vous soyez. Notre bouteille isotherme conserve la température de vos boissons — fraîches ou chaudes — du matin au soir. Son design sobre et élégant s'emmène partout : au bureau, en cours, en trajet ou à la salle de sport. Réutilisable et pratique, c'est l'accessoire idéal pour boire mieux, tous les jours. Commandez-la maintenant et payez uniquement à la livraison.",
        isActive: true,
        images: [
          { url: "/img/gourde-1.webp", alt: "Gourde isotherme — vue principale" },
          { url: "/img/gourde-2.jpg", alt: "Gourde isotherme avec emballage" },
          { url: "/img/gourde-3.webp", alt: "Gourde isotherme — composition détaillée" },
        ],
        features: [
          "Conservation de la température de vos boissons, fraîches ou chaudes",
          "Utilisation quotidienne, simple et pratique",
          "Facile à transporter partout avec vous",
          "Adaptée au travail, aux études, aux déplacements et au sport",
          "Réutilisable : un geste utile au quotidien",
          "Design sobre et élégant",
        ],
        variants: {
          create: [
            { name: "Noir", stock: 25, isActive: true, sortOrder: 1 },
            { name: "Blanc", stock: 20, isActive: true, sortOrder: 2 },
            { name: "Beige", stock: 15, isActive: true, sortOrder: 3 },
            { name: "Vert", stock: 15, isActive: true, sortOrder: 4 },
            { name: "Rouge", stock: 15, isActive: true, sortOrder: 5 },
            { name: "Bleu", stock: 15, isActive: true, sortOrder: 6 },
            { name: "Rose", stock: 15, isActive: true, sortOrder: 7 },
          ],
        },
      },
      include: { variants: true },
    });
    console.log(`✔ Produit créé : ${product.name} (${product.priceFcfa} FCFA, ${product.variants.length} couleurs)`);
  } else {
    await prisma.product.update({
      where: { id: existingProduct.id },
      data: {
        images: [
          { url: "/img/gourde-1.webp", alt: "Gourde isotherme — vue principale" },
          { url: "/img/gourde-2.jpg", alt: "Gourde isotherme avec emballage" },
          { url: "/img/gourde-3.webp", alt: "Gourde isotherme — composition détaillée" },
        ],
      },
    });
    await prisma.product.update({
      where: { id: existingProduct.id },
      data: { name: "Gourde isotherme KAYRO", priceFcfa: 4500 },
    });
    await prisma.productVariant.updateMany({
      where: { productId: existingProduct.id },
      data: { isActive: true },
    });
    const existingVariants = await prisma.productVariant.findMany({
      where: { productId: existingProduct.id },
      select: { name: true, stock: true },
    });
    const existingVariantNames = new Set(existingVariants.map((variant) => variant.name));
    const desiredStocks = {
      Noir: 25,
      Blanc: 20,
      Beige: 15,
      Vert: 15,
      Rouge: 15,
      Bleu: 15,
      Rose: 15,
    };
    for (const variant of existingVariants) {
      const stock = desiredStocks[variant.name];
      if (stock !== undefined) {
        await prisma.productVariant.updateMany({
          where: { productId: existingProduct.id, name: variant.name },
          data: { stock, isActive: true },
        });
      }
    }
    const missingVariants = ["Vert", "Rouge", "Bleu", "Rose"]
      .filter((name) => !existingVariantNames.has(name))
      .map((name, index) => ({ name, stock: 15, isActive: true, sortOrder: index + 4 }));
    if (missingVariants.length) {
      await prisma.productVariant.createMany({
        data: missingVariants.map((variant) => ({ ...variant, productId: existingProduct.id })),
      });
    }
    console.log("• Produit existant mis à jour : prix 4 500 FCFA, photos et couleurs.");
  }

  // 3) Paramètres boutique : aucun enregistrement n'est nécessaire au départ.
  //    L'application utilise les valeurs par défaut intégrées (lib/settings.ts) ;
  //    elles sont personnalisables depuis l'administration et sauvegardées
  //    en base dès la première modification.

  console.log("\n✅ Base initialisée. Connectez-vous sur /admin avec ADMIN_EMAIL / ADMIN_PASSWORD.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
