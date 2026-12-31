"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { IconLock, IconMail } from "@/components/icons";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      if (res.ok) {
        router.push("/admin");
        router.refresh();
        return;
      }
      setError(body.error ?? "Connexion impossible. Réessayez.");
    } catch {
      setError("Connexion au serveur impossible.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-ink px-5 py-10">
      <div className="w-full max-w-sm">
        <div className="animate-rise rounded-2xl bg-ivory p-8 shadow-2xl">
          <div className="flex flex-col items-center text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-ink text-goldlight">
              <IconLock className="h-6 w-6" />
            </span>
            <h1 className="mt-4 font-display text-2xl font-semibold">Espace administrateur</h1>
            <p className="mt-1 text-sm text-muted">Accès réservé au marchand</p>
          </div>

          <form onSubmit={submit} className="mt-7 space-y-4">
            <div>
              <label htmlFor="email" className="label">
                Adresse e-mail
              </label>
              <div className="relative">
                <IconMail className="pointer-events-none absolute left-3.5 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-muted" />
                <input
                  id="email"
                  type="email"
                  className="field pl-10"
                  placeholder="admin@exemple.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="username"
                  required
                />
              </div>
            </div>
            <div>
              <label htmlFor="password" className="label">
                Mot de passe
              </label>
              <div className="relative">
                <IconLock className="pointer-events-none absolute left-3.5 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-muted" />
                <input
                  id="password"
                  type="password"
                  className="field pl-10"
                  placeholder="••••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  required
                />
              </div>
            </div>

            {error && (
              <p role="alert" className="rounded-xl border border-brick/25 bg-brick/8 px-4 py-2.5 text-sm font-medium text-brick">
                {error}
              </p>
            )}

            <button type="submit" disabled={loading} className="btn btn-dark w-full py-3">
              {loading ? "Connexion…" : "Se connecter"}
            </button>
          </form>
        </div>
        <p className="mt-5 text-center text-xs text-ivory/40">
          Connexion sécurisée — session chiffrée de 7 jours maximum.
        </p>
      </div>
    </main>
  );
}
