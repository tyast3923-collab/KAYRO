// Petit client API pour l'administration : gère la session expirée.

export async function api(path: string, init?: RequestInit): Promise<Response> {
  const res = await fetch(path, { ...init, credentials: "same-origin" });
  if (res.status === 401) {
    // Redirection hors d'un composant React (utilitaire) : window.location est le seul moyen
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.href = "/admin/login";
    throw new Error("Session expirée");
  }
  return res;
}

export async function apiJson<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await api(path, init);
  const body = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) {
    throw new Error(body.error ?? `Erreur ${res.status}`);
  }
  return body;
}
