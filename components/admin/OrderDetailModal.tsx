"use client";

import { useEffect, useState } from "react";
import { apiJson } from "./api";
import { formatDateTime, formatFcfa, nextStatuses, STATUS_LABELS, STATUS_BADGES, statusLabel, type OrderStatus } from "@/lib/format";
import { IconPhone, IconTrash, IconWhatsApp, IconX, IconCheck } from "@/components/icons";

export type AdminOrder = {
  id: string;
  orderNumber: string;
  status: string;
  firstName: string;
  lastName: string;
  phoneMain: string;
  phoneAlt?: string | null;
  city: string;
  commune: string;
  quartier: string;
  secteur?: string | null;
  addressDetails: string;
  landmark?: string | null;
  requestedDeliveryAt: string;
  unitPriceFcfa: number;
  deliveryFeeFcfa: number;
  totalFcfa: number;
  quantity: number;
  adminNote?: string | null;
  createdAt: string;
  items: { id: string; variantName: string; quantity: number; unitPriceFcfa: number }[];
};

type Props = {
  order: AdminOrder;
  onClose: () => void;
  onChanged: () => void;
};

export default function OrderDetailModal({ order, onClose, onChanged }: Props) {
  const [note, setNote] = useState(order.adminNote ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    setNote(order.adminNote ?? "");
    setConfirmDelete(false);
    setError(null);
  }, [order]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const patch = async (payload: Record<string, unknown>) => {
    setBusy(true);
    setError(null);
    try {
      await apiJson(`/api/admin/orders/${order.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      onChanged();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur");
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    setBusy(true);
    setError(null);
    try {
      await apiJson(`/api/admin/orders/${order.id}`, { method: "DELETE" });
      onChanged();
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur");
    } finally {
      setBusy(false);
    }
  };

  const waLink = `https://wa.me/226${order.phoneMain}?text=${encodeURIComponent(
    `Bonjour ${order.firstName}, au sujet de votre commande ${order.orderNumber} : `
  )}`;

  const info = (label: string, value: string, mono = false) => (
    <div>
      <dt className="text-xs font-semibold uppercase tracking-wide text-muted">{label}</dt>
      <dd className={`mt-0.5 text-sm ${mono ? "font-mono" : ""}`}>{value || "—"}</dd>
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/60 p-0 backdrop-blur-sm sm:items-center sm:p-6">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Commande ${order.orderNumber}`}
        className="animate-rise max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-t-2xl bg-white p-6 shadow-2xl sm:rounded-2xl sm:p-7"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="font-mono text-sm font-bold text-gold">{order.orderNumber}</p>
            <p className="mt-1 text-sm text-muted">
              {formatDateTime(order.createdAt)} · {order.city}
            </p>
          </div>
          <button onClick={onClose} className="btn btn-outline h-9 w-9 p-0" aria-label="Fermer">
            <IconX className="h-4 w-4" />
          </button>
        </div>

        {/* Statut */}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className={`rounded-full border px-3 py-1 text-xs font-bold ${STATUS_BADGES[order.status as OrderStatus] ?? ""}`}>
            {statusLabel(order.status)}
          </span>
          <span className="text-sm text-muted">
            {order.quantity} × {formatFcfa(order.unitPriceFcfa)} → <strong className="text-ink">{formatFcfa(order.totalFcfa)}</strong>
          </span>
        </div>

        {/* Actions de statut */}
        <div className="mt-4 flex flex-wrap gap-2">
          {nextStatuses(order.status).map((s) => (
            <button
              key={s}
              disabled={busy}
              onClick={() => patch({ status: s })}
              className={`btn px-4 py-2 text-xs ${s === "annulee" ? "btn-outline text-brick" : "btn-dark"}`}
            >
              {s === "annulee" ? "Annuler la commande" : `Marquer « ${STATUS_LABELS[s]} »`}
            </button>
          ))}
          {nextStatuses(order.status).length === 0 && (
            <p className="text-sm text-muted">Cette commande est terminée (aucun changement de statut proposé).</p>
          )}
        </div>

        {/* Contact rapide */}
        <div className="mt-5 grid grid-cols-2 gap-2">
          <a href={`tel:+226${order.phoneMain}`} className="btn btn-dark px-4 py-2.5 text-xs">
            <IconPhone className="h-4 w-4" /> Appeler le client
          </a>
          <a href={waLink} target="_blank" rel="noopener noreferrer" className="btn btn-outline px-4 py-2.5 text-xs text-[#128C4A] hover:border-[#128C4A]">
            <IconWhatsApp className="h-4 w-4" /> WhatsApp
          </a>
        </div>

        {/* Détails */}
        <div className="mt-6 grid gap-5 rounded-xl bg-[#F6F3EC] p-5 sm:grid-cols-2">
          <dl className="space-y-3 sm:col-span-2 sm:grid sm:grid-cols-2 sm:gap-x-6 sm:space-y-0 sm:gap-y-4">
            {info("Client", `${order.lastName} ${order.firstName}`)}
            {info("Téléphone", `+226 ${order.phoneMain}${order.phoneAlt ? ` / +226 ${order.phoneAlt}` : ""}`)}
            {info("Ville", order.city)}
            {info("Commune / arrondissement", order.commune)}
            {info("Quartier", order.quartier)}
            {info("Livraison souhaitée", formatDateTime(order.requestedDeliveryAt))}
            {info("Secteur", order.secteur ?? "")}
            {info("Produit", `Gourde isotherme KAYRO — ${order.items[0]?.variantName ?? "—"}`)}
            {info("Quantité", String(order.quantity))}
            {info("Adresse / indication", order.addressDetails)}
            {info("Point de repère", order.landmark ?? "")}
            {info("Prix unitaire", formatFcfa(order.unitPriceFcfa))}
            {info("Frais de livraison", formatFcfa(order.deliveryFeeFcfa))}
            <div className="sm:col-span-2">
              <dt className="text-xs font-semibold uppercase tracking-wide text-muted">Montant total à encaisser</dt>
              <dd className="mt-0.5 font-display text-2xl font-bold">{formatFcfa(order.totalFcfa)}</dd>
            </div>
          </dl>
        </div>

        {/* Note interne */}
        <div className="mt-5">
          <label className="label" htmlFor="adminNote">
            Note interne (non visible par le client)
          </label>
          <textarea
            id="adminNote"
            rows={2}
            className="field"
            placeholder="Ex. : client joignable après 18h, livrer avant vendredi…"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
          <button
            disabled={busy || note === (order.adminNote ?? "")}
            onClick={() => patch({ adminNote: note.trim() })}
            className="btn btn-outline mt-2 px-4 py-2 text-xs disabled:opacity-40"
          >
            <IconCheck className="h-3.5 w-3.5" /> Enregistrer la note
          </button>
        </div>

        {error && (
          <p role="alert" className="mt-4 rounded-xl border border-brick/25 bg-brick/8 px-4 py-2.5 text-sm font-medium text-brick">
            {error}
          </p>
        )}

        {/* Suppression */}
        <div className="mt-6 border-t border-ink/10 pt-4">
          {!confirmDelete ? (
            <button onClick={() => setConfirmDelete(true)} className="btn px-4 py-2 text-xs text-brick hover:bg-brick/8">
              <IconTrash className="h-3.5 w-3.5" /> Supprimer la commande…
            </button>
          ) : (
            <div className="flex flex-wrap items-center gap-3 rounded-xl border border-brick/30 bg-brick/6 px-4 py-3">
              <p className="text-sm font-medium text-brick">Supprimer définitivement cette commande ?</p>
              <button disabled={busy} onClick={remove} className="btn bg-brick px-4 py-2 text-xs text-white">
                Oui, supprimer
              </button>
              <button onClick={() => setConfirmDelete(false)} className="btn btn-outline px-4 py-2 text-xs">
                Non, conserver
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
