// Génère la bannière Open Graph (public/og.png, 1200×630) à partir d'un SVG,
// puis la rasterise avec sharp (dépendance de développement).
// Usage : node scripts/generate-og.mjs

import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

const ogSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630" width="1200" height="630">
  <defs>
    <radialGradient id="bg" cx="38%" cy="40%" r="85%">
      <stop offset="0%" stop-color="#FBF8F2"/>
      <stop offset="100%" stop-color="#EFE7D8"/>
    </radialGradient>
    <linearGradient id="body" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#33302A"/>
      <stop offset="55%" stop-color="#191813"/>
      <stop offset="100%" stop-color="#33302A"/>
    </linearGradient>
    <linearGradient id="gold" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#B0852F"/>
      <stop offset="50%" stop-color="#D6B25E"/>
      <stop offset="100%" stop-color="#B0852F"/>
    </linearGradient>
    <filter id="sh" x="-40%" y="-40%" width="180%" height="180%">
      <feGaussianBlur stdDeviation="18"/>
    </filter>
  </defs>
  <rect width="1200" height="630" fill="url(#bg)"/>
  <circle cx="820" cy="315" r="250" fill="#E4D9C4" opacity="0.6"/>
  <circle cx="820" cy="315" r="292" fill="none" stroke="#D6B25E" stroke-opacity="0.5" stroke-width="2"/>

  <!-- bouteille -->
  <ellipse cx="820" cy="560" rx="150" ry="26" fill="#B9AE9A" opacity="0.45" filter="url(#sh)"/>
  <rect x="758" y="120" width="124" height="430" rx="60" fill="url(#body)"/>
  <rect x="786" y="60" width="68" height="70" rx="24" fill="url(#body)"/>
  <rect x="778" y="16" width="84" height="58" rx="20" fill="#EBE2CC"/>
  <rect x="778" y="76" width="84" height="9" rx="4.5" fill="url(#gold)"/>
  <rect x="770" y="146" width="9" height="380" rx="4.5" fill="#FFFFFF" opacity="0.45"/>
  <text x="820" y="330" text-anchor="middle" font-family="Georgia, serif" font-size="30" letter-spacing="7" fill="#E8DCC0" opacity="0.85">ISO</text>

  <!-- textes -->
  <text x="92" y="150" font-family="Georgia, 'Times New Roman', serif" font-size="34" fill="#B0852F" letter-spacing="6">BOUTIQUE ISOTHERME</text>
  <text x="92" y="250" font-family="Georgia, 'Times New Roman', serif" font-size="88" fill="#17150F" font-weight="700">La bouteille</text>
  <text x="92" y="352" font-family="Georgia, 'Times New Roman', serif" font-size="88" fill="#17150F" font-weight="700">isotherme</text>
  <rect x="92" y="400" width="430" height="3" fill="url(#gold)" opacity="0.8"/>
  <text x="92" y="452" font-family="Arial, sans-serif" font-size="30" fill="#3A3630">Conservation de la température de vos boissons</text>
  <rect x="92" y="500" width="440" height="58" rx="29" fill="#17150F"/>
  <text x="312" y="536" text-anchor="middle" font-family="Arial, sans-serif" font-size="26" fill="#EBE2CC" font-weight="700">Paiement à la livraison</text>
</svg>`;

await sharp(Buffer.from(ogSvg))
  .resize(1200, 630)
  .png({ compressionLevel: 9 })
  .toFile(resolve(root, "public/og.png"));

console.log("✔ public/og.png (1200×630)");
