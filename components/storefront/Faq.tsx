import { IconChevron } from "../icons";

const FAQ_ITEMS = [
  {
    q: "Comment passer commande ?",
    a: "Cliquez sur « COMMANDER MAINTENANT », choisissez votre couleur et votre quantité, remplissez le formulaire (nom, téléphone, adresse de livraison) puis confirmez. Cela prend moins de 2 minutes et aucune carte bancaire n'est demandée.",
  },
  {
    q: "Quand dois-je payer ma bouteille ?",
    a: "Uniquement à la livraison : vous payez en espèces au livreur au moment où vous recevez votre commande. Aucun paiement en ligne n'est demandé.",
  },
  {
    q: "Puis-je choisir ma couleur ?",
    a: "Oui. Les couleurs disponibles s'affichent dans le formulaire de commande selon le stock du moment. Si une couleur est épuisée, elle apparaît barrée et ne peut pas être sélectionnée.",
  },
  {
    q: "Quels sont les frais de livraison ?",
    a: "Les frais dépendent de votre ville et sont affichés clairement dans le récapitulatif avant que vous ne confirmiez votre commande — aucun frais caché.",
  },
  {
    q: "Comment suivre ou modifier ma commande ?",
    a: "Après confirmation, vous recevez un numéro de commande unique. Gardez-le : il suffit de le communiquer pour toute question sur votre commande.",
  },
  {
    q: "Livrez-vous partout au Burkina Faso ?",
    a: "Les villes desservies avec leurs frais de livraison apparaissent dans le formulaire de commande. Si votre ville n'est pas listée, choisissez « Autre ville » : les frais par défaut s'appliquent.",
  },
];

export default function Faq() {
  return (
    <div className="mx-auto max-w-3xl space-y-3">
      {FAQ_ITEMS.map((item) => (
        <details
          key={item.q}
          className="group rounded-2xl border border-ink/10 bg-white/80 shadow-[0_10px_30px_-24px_rgba(23,21,15,0.4)] open:bg-white"
        >
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 font-semibold text-ink [&::-webkit-details-marker]:hidden">
            {item.q}
            <IconChevron className="h-5 w-5 shrink-0 text-gold transition-transform duration-300 group-open:rotate-180" />
          </summary>
          <p className="px-5 pb-5 leading-relaxed text-inksoft">{item.a}</p>
        </details>
      ))}
    </div>
  );
}
