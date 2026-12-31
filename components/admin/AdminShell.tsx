"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { IconChart, IconBox, IconSettings, IconLogout, IconMenu, IconX } from "@/components/icons";

const NAV = [
  { href: "/admin", label: "Tableau de bord", icon: "chart" },
  { href: "/admin/produit", label: "Produit", icon: "box" },
  { href: "/admin/parametres", label: "Paramètres", icon: "settings" },
];

function NavIcon({ name }: { name: string }) {
  const cls = "h-4.5 w-4.5";
  switch (name) {
    case "chart":
      return <IconChart className={cls} />;
    case "box":
      return <IconBox className={cls} />;
    default:
      return <IconSettings className={cls} />;
  }
}

export default function AdminShell({
  adminName,
  adminEmail,
  children,
}: {
  adminName: string;
  adminEmail: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  const logout = async () => {
    await fetch("/api/admin/logout", { method: "POST" }).catch(() => {});
    router.push("/admin/login");
    router.refresh();
  };

  const navLinks = (
    <nav className="flex flex-col gap-1.5 md:flex-none">
      {NAV.map((item) => {
        const active = pathname === item.href;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={() => setMobileOpen(false)}
            className={`flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors ${
              active ? "bg-ivory/10 text-goldlight" : "text-ivory/70 hover:bg-ivory/5 hover:text-ivory"
            }`}
          >
            <NavIcon name={item.icon} />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-[#F2EFE7] text-ink">
      {/* Barre latérale (desktop) */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col bg-ink px-4 py-6 text-ivory md:flex">
        <div className="px-3">
          <p className="font-display text-lg font-semibold text-ivory">Administration</p>
          <p className="mt-0.5 truncate text-xs text-ivory/50">Boutique isotherme</p>
        </div>
        <div className="mt-8 flex-1">{navLinks}</div>
        <div className="border-t border-ivory/10 pt-4">
          <p className="truncate px-3 text-sm font-semibold">{adminName}</p>
          <p className="truncate px-3 text-xs text-ivory/50">{adminEmail}</p>
          <button
            onClick={logout}
            className="mt-3 flex w-full items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-semibold text-ivory/70 transition-colors hover:bg-brick/20 hover:text-ivory"
          >
            <IconLogout className="h-4.5 w-4.5" />
            Se déconnecter
          </button>
        </div>
      </aside>

      {/* En-tête mobile */}
      <header className="sticky top-0 z-40 flex items-center justify-between border-b border-ink/10 bg-ink px-4 py-3 text-ivory md:hidden">
        <p className="font-display font-semibold">Administration</p>
        <button onClick={() => setMobileOpen((v) => !v)} className="rounded-lg p-2" aria-label="Menu">
          {mobileOpen ? <IconX className="h-5 w-5" /> : <IconMenu className="h-5 w-5" />}
        </button>
      </header>
      {mobileOpen && (
        <div className="border-b border-ivory/10 bg-ink px-4 pb-4 text-ivory md:hidden">
          {navLinks}
          <button
            onClick={logout}
            className="mt-2 flex w-full items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-semibold text-ivory/70 hover:bg-brick/20"
          >
            <IconLogout className="h-4.5 w-4.5" /> Se déconnecter
          </button>
        </div>
      )}

      <main className="px-4 py-6 pb-14 md:ml-64 md:px-8 md:py-8">{children}</main>
    </div>
  );
}
