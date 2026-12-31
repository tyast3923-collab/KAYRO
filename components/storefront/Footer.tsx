import { IconWhatsApp } from "../icons";

export default function Footer({
  shopName,
  tagline,
  whatsapp,
  contactPhone,
}: {
  shopName: string;
  tagline: string;
  whatsapp: string;
  contactPhone: string;
}) {
  const year = new Date().getFullYear();
  return (
    <footer className="border-t border-ink/10 bg-cream/60">
      <div className="mx-auto grid max-w-6xl gap-8 px-5 py-12 md:grid-cols-3 md:px-8">
        <div>
          <p className="font-display text-xl font-semibold">{shopName}</p>
          <p className="mt-2 max-w-xs text-sm leading-relaxed text-muted">{tagline}</p>
        </div>
        <div className="text-sm">
          <p className="font-semibold text-inksoft">La boutique</p>
          <ul className="mt-3 space-y-2 text-muted">
            <li>
              <a href="#produit" className="transition-colors hover:text-gold">
                Le produit
              </a>
            </li>
            <li>
              <a href="/commander" className="transition-colors hover:text-gold">
                Commander
              </a>
            </li>
            <li>
              <a href="#faq" className="transition-colors hover:text-gold">
                Questions fréquentes
              </a>
            </li>
          </ul>
        </div>
        <div className="text-sm">
          <p className="font-semibold text-inksoft">Paiement</p>
          <p className="mt-3 text-muted">
            Paiement en espèces à la livraison. Aucun paiement en ligne n’est demandé.
          </p>
          {whatsapp && (
            <a
              href={`https://wa.me/${whatsapp}`}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex items-center gap-2 font-semibold text-leaf transition-colors hover:text-ink"
            >
              <IconWhatsApp className="h-5 w-5" /> Écrire sur WhatsApp
            </a>
          )}
          {contactPhone && <p className="mt-2 text-muted">Tél. : {contactPhone}</p>}
        </div>
      </div>
      <div className="border-t border-ink/8 py-4 text-center text-xs text-muted">
        © {year} {shopName} — Tous droits réservés
      </div>
    </footer>
  );
}
