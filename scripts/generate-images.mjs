// Générateur des visuels par défaut de la boutique (SVG autonomes, sans dépendance).
// Usage : node scripts/generate-images.mjs
// Ces images sont des PLACEHOLDERS élégants à remplacer par vos vraies photos
// depuis l'administration (Produit → Photos).

import { writeFileSync, mkdirSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const imgDir = resolve(root, "public/img");
mkdirSync(imgDir, { recursive: true });

// ── Palette ────────────────────────────────────────────────────────────────
const IVORY = "#F7F3EC";
const CREAM = "#EFE7D8";
const SAND = "#E4D9C4";
const GOLD = "#B0852F";
const GOLD_LIGHT = "#D6B25E";

// ── Bouteille paramétrique ─────────────────────────────────────────────────
// bodyTop/bodyBottom : couleurs du corps ; capFill : bouchon ; bande dorée.
function bottle({ id, bodyTop, bodyBottom, capFill, capTop, bg = IVORY, circle = true }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" width="1000" height="1000" role="img">
  <defs>
    <radialGradient id="bg${id}" cx="50%" cy="42%" r="75%">
      <stop offset="0%" stop-color="#FCFAF4"/>
      <stop offset="70%" stop-color="${bg}"/>
      <stop offset="100%" stop-color="${CREAM}"/>
    </radialGradient>
    <linearGradient id="body${id}" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="${bodyTop}"/>
      <stop offset="55%" stop-color="${bodyBottom}"/>
      <stop offset="100%" stop-color="${bodyTop}"/>
    </linearGradient>
    <linearGradient id="cap${id}" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="${capFill}"/>
      <stop offset="50%" stop-color="${capTop}"/>
      <stop offset="100%" stop-color="${capFill}"/>
    </linearGradient>
    <linearGradient id="gold${id}" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="${GOLD}"/>
      <stop offset="50%" stop-color="${GOLD_LIGHT}"/>
      <stop offset="100%" stop-color="${GOLD}"/>
    </linearGradient>
    <linearGradient id="shine${id}" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.02"/>
      <stop offset="38%" stop-color="#FFFFFF" stop-opacity="0.34"/>
      <stop offset="62%" stop-color="#FFFFFF" stop-opacity="0.06"/>
      <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0"/>
    </linearGradient>
    <filter id="blur${id}" x="-40%" y="-40%" width="180%" height="180%">
      <feGaussianBlur stdDeviation="26"/>
    </filter>
    <clipPath id="bodyClip${id}">
      <rect x="410" y="330" width="180" height="470" rx="88"/>
    </clipPath>
  </defs>

  <rect width="1000" height="1000" fill="url(#bg${id})"/>
  ${circle ? `<circle cx="500" cy="470" r="290" fill="${SAND}" opacity="0.55"/>
  <circle cx="500" cy="470" r="335" fill="none" stroke="${GOLD_LIGHT}" stroke-opacity="0.5" stroke-width="2"/>` : ""}

  <ellipse cx="500" cy="820" rx="185" ry="34" fill="#B9AE9A" opacity="0.38" filter="url(#blur${id})"/>

  <!-- Bouteille -->
  <g>
    <!-- corps -->
    <rect x="410" y="330" width="180" height="470" rx="88" fill="url(#body${id})"/>
    <!-- reflet vertical -->
    <rect x="410" y="330" width="180" height="470" rx="88" fill="url(#shine${id})"/>
    <!-- col + bouchon -->
    <rect x="452" y="258" width="96" height="86" rx="30" fill="url(#body${id})"/>
    <rect x="443" y="196" width="114" height="76" rx="26" fill="url(#cap${id})"/>
    <rect x="443" y="272" width="114" height="12" rx="6" fill="url(#gold${id})"/>
    <!-- anneau du bouchon -->
    <path d="M 443 258 a 57 26 0 0 1 114 0 z" fill="${capTop}" opacity="0.85"/>
    <!-- monogramme discret sur le corps -->
    <g opacity="0.62">
      <rect x="470" y="560" width="60" height="3" rx="1.5" fill="#FFFFFF" opacity="0.35"/>
      <text x="500" y="640" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="34" letter-spacing="6" fill="${bodyBottom === "#191813" ? "#E8DCC0" : "#8C7A57"}" opacity="0.9">ISO</text>
      <rect x="470" y="672" width="60" height="3" rx="1.5" fill="#FFFFFF" opacity="0.35"/>
    </g>
    <!-- fine ligne de lumière au bord gauche -->
    <rect x="424" y="360" width="10" height="410" rx="5" fill="#FFFFFF" opacity="0.5"/>
  </g>
</svg>`;
}

function write(name, svg) {
  writeFileSync(resolve(imgDir, name), svg.trim() + "\n");
  console.log("✔", "public/img/" + name);
}

// ── Product shots (une par coloris) ───────────────────────────────────────
write(
  "bouteille-hero.svg",
  bottle({ id: "H", bodyTop: "#33302A", bodyBottom: "#191813", capFill: "#D9CDB4", capTop: "#EBE2CC" })
);
write(
  "bouteille-noir.svg",
  bottle({ id: "N", bodyTop: "#33302A", bodyBottom: "#191813", capFill: "#D9CDB4", capTop: "#EBE2CC" })
);
write(
  "bouteille-blanc.svg",
  bottle({ id: "B", bodyTop: "#FCFAF6", bodyBottom: "#E7DFD0", capFill: "#23211B", capTop: "#38352D" })
);
write(
  "bouteille-beige.svg",
  bottle({ id: "G", bodyTop: "#E9DFC8", bodyBottom: "#D2C3A0", capFill: "#23211B", capTop: "#38352D" })
);

// ── Contextes d'usage (scènes stylisées, formes géométriques sobres) ───────

function sceneBureau() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" width="1000" height="1000" role="img">
  <defs>
    <linearGradient id="bgB" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#F7F3EC"/>
      <stop offset="100%" stop-color="#E7DFD0"/>
    </linearGradient>
    <linearGradient id="bodyB" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#33302A"/>
      <stop offset="55%" stop-color="#191813"/>
      <stop offset="100%" stop-color="#33302A"/>
    </linearGradient>
    <filter id="shB" x="-40%" y="-40%" width="180%" height="180%">
      <feGaussianBlur stdDeviation="22"/>
    </filter>
  </defs>
  <rect width="1000" height="1000" fill="url(#bgB)"/>
  <!-- table -->
  <rect x="0" y="780" width="1000" height="220" fill="#D9CDB0"/>
  <!-- silhouette ordinateur -->
  <g>
    <rect x="560" y="480" width="330" height="220" rx="16" fill="#2B2923"/>
    <rect x="576" y="496" width="298" height="188" rx="8" fill="#4A463D"/>
    <rect x="640" y="700" width="170" height="14" rx="7" fill="#38352D"/>
    <rect x="560" y="714" width="330" height="10" rx="5" fill="#38352D"/>
    <rect x="600" y="516" width="120" height="10" rx="5" fill="#D6B25E" opacity="0.85"/>
    <rect x="600" y="540" width="200" height="8" rx="4" fill="#EAE3D2" opacity="0.5"/>
    <rect x="600" y="562" width="160" height="8" rx="4" fill="#EAE3D2" opacity="0.5"/>
  </g>
  <!-- bouteille -->
  <ellipse cx="385" cy="816" rx="120" ry="22" fill="#B9AE9A" opacity="0.4" filter="url(#shB)"/>
  <rect x="330" y="430" width="112" height="360" rx="54" fill="url(#bodyB)"/>
  <rect x="356" y="386" width="60" height="62" rx="20" fill="url(#bodyB)"/>
  <rect x="350" y="344" width="72" height="52" rx="18" fill="#EBE2CC"/>
  <rect x="350" y="396" width="72" height="8" rx="4" fill="#B0852F"/>
  <rect x="340" y="452" width="7" height="320" rx="3.5" fill="#FFFFFF" opacity="0.4"/>
  <!-- cahier -->
  <g>
    <rect x="120" y="700" width="180" height="60" rx="10" fill="#FCFAF6"/>
    <rect x="130" y="716" width="160" height="6" rx="3" fill="#D9CDB0"/>
    <rect x="130" y="734" width="120" height="6" rx="3" fill="#D9CDB0"/>
  </g>
</svg>`;
}

function sceneSport() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" width="1000" height="1000" role="img">
  <defs>
    <radialGradient id="bgS" cx="50%" cy="40%" r="80%">
      <stop offset="0%" stop-color="#F7F3EC"/>
      <stop offset="100%" stop-color="#E7DFD0"/>
    </radialGradient>
    <linearGradient id="bodyS" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#FCFAF6"/>
      <stop offset="55%" stop-color="#E7DFD0"/>
      <stop offset="100%" stop-color="#FCFAF6"/>
    </linearGradient>
    <filter id="shS" x="-40%" y="-40%" width="180%" height="180%">
      <feGaussianBlur stdDeviation="22"/>
    </filter>
  </defs>
  <rect width="1000" height="1000" fill="url(#bgS)"/>
  <circle cx="500" cy="430" r="300" fill="#E4D9C4" opacity="0.5"/>

  <!-- bouteille au centre -->
  <ellipse cx="500" cy="812" rx="130" ry="24" fill="#B9AE9A" opacity="0.4" filter="url(#shS)"/>
  <rect x="440" y="400" width="120" height="392" rx="58" fill="url(#bodyS)"/>
  <rect x="468" y="352" width="64" height="64" rx="20" fill="url(#bodyS)"/>
  <rect x="460" y="306" width="80" height="56" rx="19" fill="#23211B"/>
  <rect x="460" y="362" width="80" height="9" rx="4.5" fill="#B0852F"/>
  <rect x="452" y="424" width="8" height="340" rx="4" fill="#FFFFFF" opacity="0.55"/>

  <!-- haltère stylisée -->
  <g fill="#38352D">
    <rect x="118" y="640" width="180" height="34" rx="17"/>
    <rect x="94" y="590" width="52" height="132" rx="22"/>
    <rect x="270" y="590" width="52" height="132" rx="22"/>
  </g>
  <!-- balle -->
  <circle cx="806" cy="660" r="64" fill="#C96F4E"/>
  <path d="M 806 614 q 22 46 0 92 M 806 614 q -22 46 0 92" stroke="#F7F3EC" stroke-width="7" fill="none"/>

  <!-- foulard / bandeau -->
  <g>
    <rect x="700" y="840" width="190" height="26" rx="13" fill="#B0852F" transform="rotate(-6 795 853)"/>
    <rect x="730" y="872" width="120" height="20" rx="10" fill="#D6B25E" transform="rotate(-6 790 882)"/>
  </g>
</svg>`;
}

write("contexte-bureau.svg", sceneBureau());
write("contexte-sport.svg", sceneSport());

console.log("✅ Images SVG générées dans public/img/");
