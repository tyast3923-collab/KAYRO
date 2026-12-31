import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Rendu dynamique classique : chaque page/commande lit la base en temps réel
  // (les modifications de l'administration apparaissent immédiatement en boutique).
  cacheComponents: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
