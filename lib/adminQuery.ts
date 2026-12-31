import { ORDER_STATUSES, type OrderStatus } from "./format";

// Construit le filtre Prisma « orders » partagé par la liste et l'export CSV.

export type OrderFilters = {
  q?: string | null;
  status?: string | null;
  from?: string | null;
  to?: string | null;
};

function safeDate(value: string | null | undefined): Date | null {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function buildOrderWhere(filters: OrderFilters) {
  const where: {
    AND: Record<string, unknown>[];
  } = { AND: [] };

  const q = filters.q?.trim();
  if (q) {
    where.AND.push({
      OR: [
        { orderNumber: { contains: q, mode: "insensitive" } },
        { firstName: { contains: q, mode: "insensitive" } },
        { lastName: { contains: q, mode: "insensitive" } },
        { phoneMain: { contains: q } },
        { phoneAlt: { contains: q } },
        { city: { contains: q, mode: "insensitive" } },
        { quartier: { contains: q, mode: "insensitive" } },
        { commune: { contains: q, mode: "insensitive" } },
      ],
    });
  }

  if (filters.status && (ORDER_STATUSES as readonly string[]).includes(filters.status)) {
    where.AND.push({ status: filters.status as OrderStatus });
  }

  const from = safeDate(filters.from);
  if (from) where.AND.push({ createdAt: { gte: from } });

  const to = safeDate(filters.to);
  if (to) {
    // Jusqu'à la fin de la journée choisie
    const end = new Date(to);
    end.setHours(23, 59, 59, 999);
    where.AND.push({ createdAt: { lte: end } });
  }

  return where.AND.length > 0 ? where : {};
}

export function readFilters(url: URL): OrderFilters {
  return {
    q: url.searchParams.get("q"),
    status: url.searchParams.get("status"),
    from: url.searchParams.get("from"),
    to: url.searchParams.get("to"),
  };
}

export const SORTABLE_FIELDS = ["createdAt", "totalFcfa", "city", "status", "orderNumber"] as const;
export type SortField = (typeof SORTABLE_FIELDS)[number];

export function readSort(url: URL): { field: SortField; order: "asc" | "desc" } {
  const raw = url.searchParams.get("sort") ?? "createdAt";
  const field = (SORTABLE_FIELDS as readonly string[]).includes(raw) ? (raw as SortField) : "createdAt";
  const order = url.searchParams.get("order") === "asc" ? "asc" : "desc";
  return { field, order };
}
