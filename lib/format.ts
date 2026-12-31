// Utilitaires de formatage (FCFA, dates, statuts de commande)

const NBSP = "\u202F"; // espace fine insécable

export function formatFcfa(amount: number): string {
  const n = Math.round(amount || 0);
  return `${n.toLocaleString("fr-FR").replace(/[\u00A0\u202F]/g, NBSP)}${NBSP}FCFA`;
}

export function fcfaPlain(amount: number): string {
  return `${Math.round(amount || 0).toLocaleString("fr-FR")} FCFA`;
}

export function formatDateTime(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleString("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatDate(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleDateString("fr-FR", { day: "2-digit", month: "long", year: "numeric" });
}

// ── Statuts de commande ──────────────────────────────────────────────────

export const ORDER_STATUSES = ["nouvelle", "confirmee", "preparation", "livraison", "livree", "annulee"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const STATUS_LABELS: Record<OrderStatus, string> = {
  nouvelle: "Nouvelle",
  confirmee: "Confirmée",
  preparation: "En préparation",
  livraison: "En livraison",
  livree: "Livrée",
  annulee: "Annulée",
};

export const STATUS_BADGES: Record<OrderStatus, string> = {
  nouvelle: "bg-amber-100 text-amber-900 border-amber-200",
  confirmee: "bg-sky-100 text-sky-900 border-sky-200",
  preparation: "bg-violet-100 text-violet-900 border-violet-200",
  livraison: "bg-blue-100 text-blue-900 border-blue-200",
  livree: "bg-emerald-100 text-emerald-900 border-emerald-200",
  annulee: "bg-rose-100 text-rose-900 border-rose-200",
};

export function statusLabel(s: string): string {
  return STATUS_LABELS[s as OrderStatus] ?? s;
}

/** Prochaine étape logique suggérée pour chaque statut (boutons d'action). */
export function nextStatuses(current: string): OrderStatus[] {
  switch (current) {
    case "nouvelle":
      return ["confirmee", "annulee"];
    case "confirmee":
      return ["preparation", "annulee"];
    case "preparation":
      return ["livraison", "annulee"];
    case "livraison":
      return ["livree", "annulee"];
    default:
      return [];
  }
}
