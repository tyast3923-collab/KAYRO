// Limiteur de débit en mémoire (fenêtre glissante).
// Convient à un trafic de lancement mono-instance ; pour un trafic très
// important, brancher un stockage partagé (ex. Upstash Redis) — non requis ici.

type Bucket = number[];

const globalStore = globalThis as unknown as { __rateBuckets?: Map<string, Bucket> };
const buckets: Map<string, Bucket> = globalStore.__rateBuckets ?? new Map();
globalStore.__rateBuckets = buckets;

export type RateResult = {
  ok: boolean;
  remaining: number;
  retryAfterSec: number;
};

/** Vérifie (et consomme) une autorisation. */
export function rateLimit(key: string, limit: number, windowMs: number): RateResult {
  const now = Date.now();
  const cutoff = now - windowMs;
  const hits = (buckets.get(key) ?? []).filter((t) => t > cutoff);

  if (hits.length >= limit) {
    const retryAfterSec = Math.ceil((hits[0] + windowMs - now) / 1000);
    buckets.set(key, hits);
    return { ok: false, remaining: 0, retryAfterSec };
  }

  hits.push(now);
  buckets.set(key, hits);

  // Nettoyage périodique pour éviter la croissance non bornée de la Map.
  if (buckets.size > 5000) {
    for (const [k, v] of buckets) {
      if (v.every((t) => t <= cutoff)) buckets.delete(k);
    }
  }

  return { ok: true, remaining: limit - hits.length, retryAfterSec: 0 };
}

/** Adresse IP du client (best effort derrière un proxy). */
export function clientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return req.headers.get("x-real-ip") ?? "inconnu";
}
