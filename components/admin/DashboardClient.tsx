"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { api, apiJson } from "./api";
import OrderDetailModal, { type AdminOrder } from "./OrderDetailModal";
import {
  formatDateTime,
  formatFcfa,
  nextStatuses,
  STATUS_LABELS,
  STATUS_BADGES,
  statusLabel,
  ORDER_STATUSES,
  type OrderStatus,
} from "@/lib/format";
import {
  IconBell,
  IconBellOff,
  IconDownload,
  IconEye,
  IconPhone,
  IconRefresh,
  IconSearch,
  IconVolume,
  IconVolumeOff,
  IconWhatsApp,
  IconX,
} from "@/components/icons";

type Stats = {
  total: number;
  nouvelle: number;
  confirmee: number;
  preparation: number;
  livraison: number;
  livree: number;
  annulee: number;
  revenueLivree: number;
};

const EMPTY_STATS: Stats = {
  total: 0,
  nouvelle: 0,
  confirmee: 0,
  preparation: 0,
  livraison: 0,
  livree: 0,
  annulee: 0,
  revenueLivree: 0,
};

const POLL_INTERVAL_MS = 15_000;

function beep() {
  try {
    const ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.type = "sine";
    osc.frequency.value = 880;
    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
    osc.start();
    osc.stop(ctx.currentTime + 0.5);
  } catch {
    /* son indisponible — sans conséquence */
  }
}

export default function DashboardClient() {
  const [stats, setStats] = useState<Stats>(EMPTY_STATS);
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const pageSize = 25;

  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const [sort, setSort] = useState<{ field: string; order: "asc" | "desc" }>({ field: "createdAt", order: "desc" });
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<AdminOrder | null>(null);
  const [toasts, setToasts] = useState<AdminOrder[]>([]);
  const [unseen, setUnseen] = useState(0);

  // Réglages de notification persistés
  const [notifEnabled, setNotifEnabled] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const lastSince = useRef<number>(0);

  // Horodatage du dernier contrôle de nouvelles commandes
  useEffect(() => {
    lastSince.current = Date.now();
  }, []);

  useEffect(() => {
    const n = localStorage.getItem("bi_notif_enabled");
    const s = localStorage.getItem("bi_sound_enabled");
    if (n !== null) setNotifEnabled(n === "1");
    if (s !== null) setSoundEnabled(s === "1");
  }, []);

  const toggleNotif = () => {
    setNotifEnabled((v) => {
      localStorage.setItem("bi_notif_enabled", v ? "0" : "1");
      return !v;
    });
  };
  const toggleSound = () => {
    setSoundEnabled((v) => {
      localStorage.setItem("bi_sound_enabled", v ? "0" : "1");
      return !v;
    });
  };

  const query = useCallback(
    (extra: Record<string, string> = {}) => {
      const params = new URLSearchParams();
      if (q.trim()) params.set("q", q.trim());
      if (status) params.set("status", status);
      if (from) params.set("from", from);
      if (to) params.set("to", to);
      params.set("page", String(page));
      params.set("pageSize", String(pageSize));
      params.set("sort", sort.field);
      params.set("order", sort.order);
      for (const [k, v] of Object.entries(extra)) params.set(k, v);
      return params.toString();
    },
    [q, status, from, to, page, sort]
  );

  const loadOrders = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      try {
        const data = await apiJson<{ orders: AdminOrder[]; total: number }>(`/api/admin/orders?${query()}`);
        setOrders(data.orders);
        setTotal(data.total);
      } catch {
        /* géré par api() */
      } finally {
        setLoading(false);
      }
    },
    [query]
  );

  const loadStats = useCallback(async () => {
    try {
      const data = await apiJson<Stats>("/api/admin/stats");
      setStats(data);
    } catch {
      /* géré par api() */
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => loadOrders(), q ? 350 : 0);
    return () => clearTimeout(t);
  }, [q, loadOrders]);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  // ── Notifications : actualisation automatique des nouvelles commandes ──
  useEffect(() => {
    if (!notifEnabled) return;
    const id = setInterval(async () => {
      try {
        const res = await api(`/api/admin/orders?since=${new Date(lastSince.current).toISOString()}`);
        if (!res.ok) return;
        const data = (await res.json()) as { orders: AdminOrder[] };
        lastSince.current = Date.now();
        if (data.orders.length === 0) return;

        setToasts((t) => [...data.orders, ...t].slice(0, 4));
        setUnseen((n) => n + data.orders.length);
        if (soundEnabled) beep();
        // Actualise le tableau et les statistiques sans intervention
        loadOrders(true);
        loadStats();
      } catch {
        /* réseau indisponible — réessaiera au prochain cycle */
      }
    }, POLL_INTERVAL_MS);
    return () => clearInterval(id);
  }, [notifEnabled, soundEnabled, loadOrders, loadStats]);

  // Toasts auto-fermés
  useEffect(() => {
    if (toasts.length === 0) return;
    const t = setTimeout(() => setToasts((list) => list.slice(0, -1)), 8000);
    return () => clearTimeout(t);
  }, [toasts]);

  const refreshAll = async () => {
    await Promise.all([loadOrders(), loadStats()]);
  };

  const onOrderChanged = async () => {
    if (selected) {
      // Recharge la commande sélectionnée après modification
      try {
        const data = await apiJson<{ order: AdminOrder }>(`/api/admin/orders/${selected.id}`);
        setSelected(data.order);
      } catch {
        setSelected(null);
      }
    }
    await refreshAll();
  };

  const exportUrl = () => `/api/admin/export?${query()}`;

  const statCards: { key: keyof Stats | "revenueLivree"; label: string; value: string; accent: string; filterable?: string }[] = [
    { key: "total", label: "Total des commandes", value: String(stats.total), accent: "bg-ink text-ivory" },
    { key: "nouvelle", label: "Nouvelles", value: String(stats.nouvelle), accent: "bg-amber-100 text-amber-900", filterable: "nouvelle" },
    { key: "confirmee", label: "Confirmées", value: String(stats.confirmee), accent: "bg-sky-100 text-sky-900", filterable: "confirmee" },
    { key: "preparation", label: "En préparation", value: String(stats.preparation), accent: "bg-violet-100 text-violet-900", filterable: "preparation" },
    { key: "livraison", label: "En livraison", value: String(stats.livraison), accent: "bg-blue-100 text-blue-900", filterable: "livraison" },
    { key: "livree", label: "Livrées", value: String(stats.livree), accent: "bg-emerald-100 text-emerald-900", filterable: "livree" },
    { key: "annulee", label: "Annulées", value: String(stats.annulee), accent: "bg-rose-100 text-rose-900", filterable: "annulee" },
    { key: "revenueLivree", label: "CA des commandes livrées", value: formatFcfa(stats.revenueLivree), accent: "bg-goldsoft text-gold" },
  ];

  const pages = Math.max(1, Math.ceil(total / pageSize));
  const first = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const last = Math.min(total, page * pageSize);

  const sortIndicator = (field: string) =>
    sort.field === field ? (sort.order === "asc" ? "↑" : "↓") : "";

  const toggleSort = (field: string) => {
    setSort((s) =>
      s.field === field
        ? { field, order: s.order === "asc" ? "desc" : "asc" }
        : { field, order: "desc" }
    );
  };

  return (
    <div className="mx-auto max-w-7xl">
      {/* ── En-tête ── */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight md:text-3xl">Tableau de bord</h1>
          <p className="mt-1 flex items-center gap-2 text-sm text-muted">
            <IconRefresh className={`h-4 w-4 ${loading ? "animate-spin" : "text-leaf"}`} />
            {notifEnabled ? "Actualisation automatique active" : "Actualisation automatique désactivée"}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={toggleNotif}
            className={`btn gap-2 rounded-full px-3.5 py-2 text-xs font-semibold ${
              notifEnabled ? "bg-leaf text-white" : "bg-ink/8 text-muted"
            }`}
            title={notifEnabled ? "Désactiver les notifications" : "Activer les notifications"}
          >
            {notifEnabled ? <IconBell className="h-4 w-4" /> : <IconBellOff className="h-4 w-4" />}
            {notifEnabled ? "Notifications ON" : "Notifications OFF"}
          </button>
          <button
            onClick={toggleSound}
            className={`btn gap-2 rounded-full px-3.5 py-2 text-xs font-semibold ${
              soundEnabled ? "bg-ink text-ivory" : "bg-ink/8 text-muted"
            }`}
            title={soundEnabled ? "Désactiver le son" : "Activer le son"}
          >
            {soundEnabled ? <IconVolume className="h-4 w-4" /> : <IconVolumeOff className="h-4 w-4" />}
            Son
          </button>
        </div>
      </div>

      {/* ── Cartes statistiques ── */}
      <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        {statCards.map((card) => (
          <button
            key={card.key}
            onClick={() => {
              if (card.filterable) {
                setStatus(card.filterable === status ? "" : (card.filterable as string));
                setPage(1);
              }
            }}
            className={`rounded-2xl px-4 py-4 text-left shadow-sm transition-transform ${
              card.filterable ? "cursor-pointer hover:-translate-y-0.5" : "cursor-default"
            } ${card.accent}`}
          >
            <p className="text-[0.7rem] font-bold uppercase tracking-wide opacity-80">{card.label}</p>
            <p className="mt-1.5 font-display text-2xl font-bold md:text-3xl">{card.value}</p>
          </button>
        ))}
      </div>

      {/* ── Filtres & outils ── */}
      <div className="mt-8 rounded-2xl border border-ink/10 bg-white p-4 shadow-sm">
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-5">
          <div className="relative lg:col-span-2">
            <IconSearch className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              className="field pl-10"
              placeholder="Rechercher (n°, nom, téléphone, ville, quartier…)"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
            />
          </div>
          <select
            className="field"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
          >
            <option value="">Tous les statuts</option>
            {ORDER_STATUSES.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABELS[s]}
              </option>
            ))}
          </select>
          <input type="date" className="field" value={from} onChange={(e) => setFrom(e.target.value)} aria-label="Du" />
          <input type="date" className="field" value={to} onChange={(e) => setTo(e.target.value)} aria-label="Au" />
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted">
            {loading ? "Chargement…" : `${total} commande(s) — affichage ${first} à ${last}`}
          </p>
          <div className="flex flex-wrap gap-2">
            {(q || status || from || to) && (
              <button
                onClick={() => {
                  setQ("");
                  setStatus("");
                  setFrom("");
                  setTo("");
                  setPage(1);
                }}
                className="btn btn-outline px-4 py-2 text-xs"
              >
                <IconX className="h-3.5 w-3.5" /> Réinitialiser les filtres
              </button>
            )}
            <button onClick={() => refreshAll()} className="btn btn-outline px-4 py-2 text-xs">
              <IconRefresh className="h-3.5 w-3.5" /> Actualiser
            </button>
            <a href={exportUrl()} className="btn btn-dark px-4 py-2 text-xs">
              <IconDownload className="h-3.5 w-3.5" /> Exporter en CSV / Excel
            </a>
          </div>
        </div>
      </div>

      {/* ── Tableau des commandes (desktop) ── */}
      <div className="mt-6 hidden overflow-hidden rounded-2xl border border-ink/10 bg-white shadow-sm lg:block">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1100px] text-left text-sm">
            <thead className="bg-[#F6F3EC] text-xs font-bold uppercase tracking-wide text-inksoft">
              <tr>
                <th className="cursor-pointer px-4 py-3" onClick={() => toggleSort("orderNumber")}>N° {sortIndicator("orderNumber")}</th>
                <th className="cursor-pointer px-4 py-3" onClick={() => toggleSort("createdAt")}>Date {sortIndicator("createdAt")}</th>
                <th className="px-4 py-3">Client</th>
                <th className="px-4 py-3">Téléphone</th>
                <th className="cursor-pointer px-4 py-3" onClick={() => toggleSort("city")}>Ville {sortIndicator("city")}</th>
                <th className="px-4 py-3">Quartier</th>
                <th className="px-4 py-3">Produit / couleur</th>
                <th className="px-4 py-3">Qté</th>
                <th className="cursor-pointer px-4 py-3" onClick={() => toggleSort("totalFcfa")}>Total {sortIndicator("totalFcfa")}</th>
                <th className="cursor-pointer px-4 py-3" onClick={() => toggleSort("status")}>Statut {sortIndicator("status")}</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/8">
              {orders.map((o) => (
                <tr key={o.id} className="transition-colors hover:bg-goldsoft/40">
                  <td className="px-4 py-3 font-mono text-xs font-bold text-gold">{o.orderNumber}</td>
                  <td className="px-4 py-3 whitespace-nowrap text-inksoft">{formatDateTime(o.createdAt)}</td>
                  <td className="px-4 py-3 font-semibold">{o.lastName} {o.firstName}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1.5">
                      <a href={`tel:+226${o.phoneMain}`} title="Appeler le client" className="btn btn-outline h-8 w-8 p-0 text-xs">
                        <IconPhone className="h-3.5 w-3.5" />
                      </a>
                      <a
                        href={`https://wa.me/226${o.phoneMain}?text=${encodeURIComponent(`Bonjour ${o.firstName}, au sujet de votre commande ${o.orderNumber} : `)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        title="Contacter sur WhatsApp"
                        className="btn h-8 w-8 p-0 bg-[#25D366] text-white"
                      >
                        <IconWhatsApp className="h-3.5 w-3.5" />
                      </a>
                      <span className="ml-1 whitespace-nowrap text-inksoft">+226 {o.phoneMain}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-inksoft">{o.city}</td>
                  <td className="px-4 py-3 text-inksoft">{o.quartier}</td>
                  <td className="px-4 py-3 text-inksoft">
                    Isotherme · <strong className="text-ink">{o.items[0]?.variantName ?? "—"}</strong>
                  </td>
                  <td className="px-4 py-3 font-semibold">{o.quantity}</td>
                  <td className="px-4 py-3 font-bold">{formatFcfa(o.totalFcfa)}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full border px-2.5 py-1 text-xs font-bold ${STATUS_BADGES[o.status as OrderStatus] ?? ""}`}>
                      {statusLabel(o.status)}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1.5">
                      <button onClick={() => setSelected(o)} className="btn btn-dark h-8 w-8 p-0 text-xs" title="Consulter la commande">
                        <IconEye className="h-3.5 w-3.5" />
                      </button>
                      {nextStatuses(o.status)
                        .filter((s) => s !== "annulee")
                        .map((s) => (
                          <button
                            key={s}
                            onClick={async () => {
                              await apiJson(`/api/admin/orders/${o.id}`, {
                                method: "PATCH",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({ status: s }),
                              });
                              await refreshAll();
                            }}
                            className="btn btn-outline px-2.5 py-1.5 text-[0.7rem] font-bold"
                            title={`Marquer « ${STATUS_LABELS[s]} »`}
                          >
                            {STATUS_LABELS[s].replace("En ", "")}
                          </button>
                        ))}
                    </div>
                  </td>
                </tr>
              ))}
              {!loading && orders.length === 0 && (
                <tr>
                  <td colSpan={11} className="px-4 py-16 text-center text-muted">
                    Aucune commande ne correspond à ces critères.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Cartes commandes (mobile/tablette) ── */}
      <div className="mt-6 space-y-3 lg:hidden">
        {orders.map((o) => (
          <div key={o.id} className="rounded-2xl border border-ink/10 bg-white p-4 shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-mono text-xs font-bold text-gold">{o.orderNumber}</p>
                <p className="mt-1 font-semibold">{o.lastName} {o.firstName}</p>
                <p className="text-sm text-muted">{formatDateTime(o.createdAt)}</p>
              </div>
              <span className={`rounded-full border px-2.5 py-1 text-xs font-bold ${STATUS_BADGES[o.status as OrderStatus] ?? ""}`}>
                {statusLabel(o.status)}
              </span>
            </div>
            <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5 text-sm text-inksoft">
              <div className="flex gap-1"><dt className="font-semibold">Ville :</dt><dd>{o.city}</dd></div>
              <div className="flex gap-1"><dt className="font-semibold">Quartier :</dt><dd>{o.quartier}</dd></div>
              <div className="flex gap-1"><dt className="font-semibold">Couleur :</dt><dd>{o.items[0]?.variantName ?? "—"}</dd></div>
              <div className="flex gap-1"><dt className="font-semibold">Qté :</dt><dd>{o.quantity}</dd></div>
              <div className="col-span-2 flex gap-1"><dt className="font-semibold">Tél. :</dt><dd>+226 {o.phoneMain}</dd></div>
            </dl>
            <p className="mt-2 font-display text-lg font-bold">{formatFcfa(o.totalFcfa)}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <a href={`tel:+226${o.phoneMain}`} className="btn btn-dark h-9 w-9 p-0"><IconPhone className="h-4 w-4" /></a>
              <a
                href={`https://wa.me/226${o.phoneMain}?text=${encodeURIComponent(`Bonjour ${o.firstName}, au sujet de votre commande ${o.orderNumber} : `)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="btn h-9 w-9 bg-[#25D366] p-0 text-white"
              >
                <IconWhatsApp className="h-4 w-4" />
              </a>
              <button onClick={() => setSelected(o)} className="btn btn-outline px-3.5 py-2 text-xs">
                <IconEye className="h-3.5 w-3.5" /> Détails
              </button>
              {nextStatuses(o.status)
                .filter((s) => s !== "annulee")
                .map((s) => (
                  <button
                    key={s}
                    onClick={async () => {
                      await apiJson(`/api/admin/orders/${o.id}`, {
                        method: "PATCH",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ status: s }),
                      });
                      await refreshAll();
                    }}
                    className="btn btn-dark px-3 py-2 text-xs"
                  >
                    {STATUS_LABELS[s]}
                  </button>
                ))}
            </div>
          </div>
        ))}
        {!loading && orders.length === 0 && (
          <div className="rounded-2xl border border-dashed border-ink/15 bg-white p-10 text-center text-muted">
            Aucune commande ne correspond à ces critères.
          </div>
        )}
      </div>

      {/* ── Pagination ── */}
      {pages > 1 && (
        <div className="mt-5 flex items-center justify-center gap-2">
          <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1} className="btn btn-outline px-4 py-2 text-xs">
            ← Précédent
          </button>
          <span className="text-sm font-semibold text-inksoft">
            Page {page} / {pages}
          </span>
          <button onClick={() => setPage((p) => Math.min(pages, p + 1))} disabled={page >= pages} className="btn btn-outline px-4 py-2 text-xs">
            Suivant →
          </button>
        </div>
      )}

      {/* ── Modale détail ── */}
      {selected && (
        <OrderDetailModal order={selected} onClose={() => setSelected(null)} onChanged={onOrderChanged} />
      )}

      {/* ── Notifications visuelles (toasts) ── */}
      <div aria-live="polite" className="pointer-events-none fixed right-4 top-4 z-[60] flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2">
        {toasts.map((o) => (
          <div key={o.id} className="animate-rise pointer-events-auto rounded-2xl border border-leaf/30 bg-white p-4 shadow-xl">
            <div className="flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-leaf text-white">
                <IconBell className="h-4 w-4" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold">Nouvelle commande reçue</p>
                <p className="mt-0.5 truncate text-sm text-inksoft">
                  {o.firstName} {o.lastName} · {o.city} · {formatFcfa(o.totalFcfa)}
                </p>
              </div>
              <button onClick={() => setToasts((t) => t.filter((x) => x.id !== o.id))} className="text-muted hover:text-ink" aria-label="Fermer">
                <IconX className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
        {unseen > 0 && (
          <button
            onClick={() => {
              setUnseen(0);
              setToasts([]);
            }}
            className="pointer-events-auto ml-auto rounded-full bg-ink px-4 py-2 text-xs font-bold text-ivory shadow-lg"
          >
            {unseen} nouvelle(s) commande(s) — masquer
          </button>
        )}
      </div>
    </div>
  );
}
