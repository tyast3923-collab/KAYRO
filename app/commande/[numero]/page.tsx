import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { formatDateTime, formatFcfa } from "@/lib/format";
import { IconCheck, IconWhatsApp } from "@/components/icons";

export const metadata: Metadata = {
  title: "Confirmation de commande KAYRO",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function OrderConfirmationPage({
  params,
}: PageProps<"/commande/[numero]">) {
  const { numero } = await params;
  const [order, settings] = await Promise.all([
    prisma.order.findUnique({
      where: { orderNumber: numero },
      include: { items: true },
    }),
    getSettings(),
  ]);

  if (!order) {
    return (
      <main className="flex min-h-screen items-center justify-center px-5 py-16">
        <div className="max-w-md text-center">
          <p className="font-display text-5xl font-semibold text-gold">?</p>
          <h1 className="mt-4 font-display text-2xl font-semibold">Commande introuvable</h1>
          <p className="mt-3 text-inksoft">
            Ce numéro de commande n’existe pas. Vérifiez le numéro reçu lors de votre confirmation, ou retournez à la
            boutique pour commander.
          </p>
          <Link href="/" className="btn btn-dark mt-6 px-6 py-3">
            Retour à la boutique
          </Link>
        </div>
      </main>
    );
  }

  const item = order.items[0];

  return (
    <main className="min-h-screen bg-ivory px-5 py-12 md:py-16">
      <div className="mx-auto max-w-2xl">
        {/* En-tête remerciement */}
        <div className="animate-pop text-center">
          <span className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-leaf text-white shadow-[0_18px_40px_-14px_rgba(30,127,79,0.6)]">
            <IconCheck className="h-10 w-10" strokeWidth={2.4} />
          </span>
          <h1 className="mt-6 font-display text-3xl font-semibold tracking-tight sm:text-4xl">
            Merci {order.firstName} !
          </h1>
          <p className="mt-3 text-inksoft">
            Votre commande est bien enregistrée. Nous vous appellerons très vite au{" "}
            <strong className="text-ink">+226 {order.phoneMain}</strong> pour confirmer la livraison.
          </p>
          <p className="mt-5 inline-flex items-center gap-2 rounded-full border border-gold/30 bg-goldsoft px-5 py-2.5 font-mono text-lg font-bold tracking-wider text-gold">
            {order.orderNumber}
          </p>
          <p className="mt-2 text-xs text-muted">Gardez ce numéro — il vous sert de référence pour toute question.</p>
        </div>

        {/* Récapitulatif */}
        <section className="mt-10 rounded-2xl border border-ink/10 bg-white p-6 shadow-sm sm:p-7">
          <h2 className="font-display text-xl font-semibold">Récapitulatif de votre commande</h2>

          <div className="mt-4 rounded-xl bg-cream/60 p-4">
            <p className="font-semibold">{item ? `Gourde isotherme KAYRO — ${item.variantName}` : "Gourde isotherme KAYRO"}</p>
            <dl className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between text-inksoft">
                <dt>Quantité</dt>
                <dd className="font-semibold text-ink">{order.quantity}</dd>
              </div>
              <div className="flex justify-between text-inksoft">
                <dt>Prix unitaire</dt>
                <dd className="font-semibold text-ink">{formatFcfa(order.unitPriceFcfa)}</dd>
              </div>
              <div className="flex justify-between text-inksoft">
                <dt>Frais de livraison ({order.city})</dt>
                <dd className="font-semibold text-ink">{formatFcfa(order.deliveryFeeFcfa)}</dd>
              </div>
              <div className="flex justify-between text-inksoft">
                <dt>Livraison souhaitée</dt>
                <dd className="font-semibold text-ink">{formatDateTime(order.requestedDeliveryAt)}</dd>
              </div>
              <div className="flex items-baseline justify-between border-t border-ink/10 pt-3">
                <dt className="font-semibold">Montant total à payer</dt>
                <dd className="font-display text-2xl font-bold">{formatFcfa(order.totalFcfa)}</dd>
              </div>
            </dl>
            <p className="mt-3 rounded-lg bg-leafsoft px-3 py-2 text-xs font-semibold text-leaf">
              À payer en espèces à la livraison — vous ne payez rien maintenant.
            </p>
          </div>

          {/* Adresse */}
          <div className="mt-5">
            <h3 className="text-sm font-bold uppercase tracking-wider text-muted">Adresse de livraison</h3>
            <p className="mt-2 text-sm leading-relaxed text-inksoft">
              <strong className="text-ink">
                {order.lastName} {order.firstName}
              </strong>
              <br />
              {order.quartier}
              {order.secteur ? `, ${order.secteur}` : ""}
              <br />
              {order.commune}, {order.city}
              <br />
              Livraison souhaitée : {formatDateTime(order.requestedDeliveryAt)}
              <br />
              <span className="text-muted">Tél. : +226 {order.phoneMain}</span>
              {order.phoneAlt ? <> / +226 {order.phoneAlt}</> : null}
            </p>
          </div>

          <p className="mt-4 text-xs text-muted">Commande passée le {formatDateTime(order.createdAt)}.</p>
        </section>

        {/* Actions */}
        <div className="mt-8 flex flex-col gap-3 text-center">
          {settings.whatsapp && (
            <a
              href={`https://wa.me/${settings.whatsapp}?text=${encodeURIComponent(
                `Bonjour, j'ai une question sur ma commande ${order.orderNumber}.`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-outline px-6 py-3.5 text-sm"
            >
              <IconWhatsApp className="h-4.5 w-4.5 text-leaf" />
              Une question sur cette commande ? Écrivez-nous
            </a>
          )}
          <Link href="/" className="btn btn-dark px-6 py-3.5 text-sm">
            Retour à la boutique
          </Link>
        </div>
      </div>
    </main>
  );
}
