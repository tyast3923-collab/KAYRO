"use client";

import { useEffect, useState } from "react";
import { IconMenu, IconX } from "../icons";

const LINKS = [
  { href: "#produit", label: "Le produit" },
  { href: "#caracteristiques", label: "Caractéristiques" },
  { href: "#paiement", label: "Paiement à la livraison" },
  { href: "#faq", label: "FAQ" },
];

export function LogoMark({ className = "" }: { className?: string }) {
  return (
    <span aria-hidden className={`inline-flex h-14 w-14 shrink-0 items-center justify-center ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/img/kayro-logo.png" alt="" className="h-full w-full rounded-lg object-contain" />
    </span>
  );
}

export default function Header({ shopName }: { shopName: string }) {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`sticky top-0 z-50 transition-all duration-300 ${
        scrolled
          ? "border-b border-ink/10 bg-ivory/85 shadow-[0_8px_30px_-18px_rgba(23,21,15,0.35)] backdrop-blur-xl"
          : "bg-transparent"
      }`}
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3.5 md:px-8">
        <a href="#" className="flex items-center gap-2.5" aria-label={shopName}>
          <LogoMark />
          <span className="font-display text-lg font-semibold tracking-tight md:text-xl">{shopName}</span>
        </a>

        <nav className="hidden items-center gap-7 text-[0.95rem] font-medium text-inksoft md:flex" aria-label="Navigation principale">
          {LINKS.map((l) => (
            <a key={l.href} href={l.href} className="transition-colors hover:text-gold">
              {l.label}
            </a>
          ))}
        </nav>

        <a href="/commander" className="btn btn-dark hidden px-5 py-2.5 text-sm md:inline-flex">
          Commander
        </a>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="btn btn-outline h-10 w-10 p-0 md:hidden"
          aria-label={open ? "Fermer le menu" : "Ouvrir le menu"}
          aria-expanded={open}
        >
          {open ? <IconX className="h-5 w-5" /> : <IconMenu className="h-5 w-5" />}
        </button>
      </div>

      {open && (
        <div className="border-t border-ink/10 bg-ivory px-5 pb-5 pt-2 md:hidden">
          <nav className="flex flex-col" aria-label="Navigation mobile">
            {LINKS.map((l) => (
              <a
                key={l.href}
                href={l.href}
                onClick={() => setOpen(false)}
                className="border-b border-ink/5 py-3 font-medium text-inksoft"
              >
                {l.label}
              </a>
            ))}
            <a href="/commander" className="btn btn-primary mt-4 px-5 py-3 text-sm">
              COMMANDER MAINTENANT
            </a>
          </nav>
        </div>
      )}
    </header>
  );
}
