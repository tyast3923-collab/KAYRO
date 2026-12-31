import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 px-6 text-center">
      <p className="font-display text-6xl font-semibold text-gold">404</p>
      <h1 className="font-display text-2xl font-semibold">Page introuvable</h1>
      <p className="max-w-md text-inksoft">La page que vous cherchez n’existe pas ou plus.</p>
      <Link href="/" className="btn btn-dark px-6 py-3">
        Retour à la boutique
      </Link>
    </main>
  );
}
