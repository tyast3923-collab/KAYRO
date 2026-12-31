// Petite pastille de couleur pour un nom de coloris (utilisé par les
// sélecteurs de couleur). Repli : beige — aucune signification spéciale.

const DOTS: Record<string, string> = {
  noir: "#1c1a15",
  black: "#1c1a15",
  blanc: "#f8f5ee",
  white: "#f8f5ee",
  beige: "#d8cbb4",
  crème: "#e9dfc8",
  gris: "#8a8378",
  "gris foncé": "#4a463d",
  argent: "#c9c6c0",
  inox: "#c4c0b8",
  bleu: "#2b3a55",
  "bleu marine": "#232c3f",
  vert: "#3a5f4a",
  "vert foncé": "#2c4a39",
  rouge: "#8e3b2f",
  bordeaux: "#6e2a22",
  orange: "#d07a3a",
  jaune: "#d9b64a",
  rose: "#d9a5b3",
  violet: "#5c4a6e",
  or: "#b0852f",
  doré: "#b0852f",
  cuivre: "#b0785a",
};

export function dotColorFor(variantName: string): string {
  return DOTS[variantName.trim().toLowerCase()] ?? "#cfc4ae";
}
