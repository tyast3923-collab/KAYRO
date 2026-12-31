import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      // Motif volontaire : synchronisation au montage avec des systèmes externes
      // (lecture localStorage des préférences de notification, chargement initial
      // des données du dashboard). Ces valeurs n'existent pas côté serveur.
      "react-hooks/set-state-in-effect": "off",
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Script CommonJS du seed (require légitime)
    "prisma/seed.cjs",
  ]),
]);

export default eslintConfig;
