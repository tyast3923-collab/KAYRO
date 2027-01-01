"use client";

import { useEffect, useState } from "react";
import { apiJson } from "./api";
import { normalizePhoneBf } from "@/lib/validation";
import { IconCheck, IconLock, IconPlus, IconTrash, IconX } from "@/components/icons";

type TestimonialRow = { name: string; city: string; text: string };
type CityFeeRow = { city: string; fee: number };

type SettingsData = {
  shopName: string;
  tagline: string;
  description: string;
  bannerUrl: string;
  bannerTitle: string;
  logoUrl: string;
  whatsapp: string;
  contactPhone: string;
  defaultDeliveryFee: number;
  cityFees: Record<string, number>;
  maxQuantity: number;
  testimonials: { name: string; city: string; text: string }[];
};

function Banner({ type, text }: { type: "ok" | "error"; text: string }) {
  return (
    <p
      role="status"
      className={`flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold ${
        type === "ok" ? "bg-leafsoft text-leaf" : "bg-brick/8 text-brick"
      }`}
    >
      {type === "ok" ? <IconCheck className="h-4 w-4" /> : <IconX className="h-4 w-4" />}
      {text}
    </p>
  );
}

export default function SettingsForm() {
  const [shopName, setShopName] = useState("");
  const [tagline, setTagline] = useState("");
  const [description, setDescription] = useState("");
  const [bannerUrl, setBannerUrl] = useState("");
  const [bannerTitle, setBannerTitle] = useState("");
  const [logoUrl, setLogoUrl] = useState("/img/kayro-logo.png");
  const [whatsapp, setWhatsapp] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [defaultFee, setDefaultFee] = useState(2000);
  const [maxQuantity, setMaxQuantity] = useState(5);
  const [cityFees, setCityFees] = useState<CityFeeRow[]>([]);
  const [testimonials, setTestimonials] = useState<TestimonialRow[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: "ok" | "error"; text: string } | null>(null);

  // Changement de mot de passe
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newPassword2, setNewPassword2] = useState("");
  const [pwBusy, setPwBusy] = useState(false);
  const [pwMessage, setPwMessage] = useState<{ type: "ok" | "error"; text: string } | null>(null);

  useEffect(() => {
    apiJson<{ settings: SettingsData }>("/api/admin/settings")
      .then(({ settings }) => {
        setShopName(settings.shopName);
        setTagline(settings.tagline);
        setDescription(settings.description);
        setBannerUrl(settings.bannerUrl);
        setBannerTitle(settings.bannerTitle);
        setLogoUrl(settings.logoUrl);
        setWhatsapp(settings.whatsapp);
        setContactPhone(settings.contactPhone);
        setDefaultFee(settings.defaultDeliveryFee);
        setMaxQuantity(settings.maxQuantity);
        setCityFees(Object.entries(settings.cityFees).map(([city, fee]) => ({ city, fee })));
        setTestimonials(settings.testimonials.map((t) => ({ ...t })));
      })
      .catch((e) => setMessage({ type: "error", text: e.message }))
      .finally(() => setLoading(false));
  }, []);

  const save = async () => {
    setSaving(true);
    setMessage(null);
    try {
      await apiJson("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          shopName: shopName.trim(),
          tagline: tagline.trim(),
          description: description.trim(),
          bannerUrl: bannerUrl.trim(),
          bannerTitle: bannerTitle.trim(),
          logoUrl: logoUrl.trim(),
          whatsapp: whatsapp.trim(),
          contactPhone: contactPhone.trim(),
          defaultDeliveryFee: Math.max(0, Math.round(defaultFee)),
          maxQuantity: Math.max(1, Math.round(maxQuantity)),
          cityFees: cityFees
            .map((c) => ({ city: c.city.trim(), fee: Math.max(0, Math.round(c.fee)) }))
            .filter((c) => c.city),
          testimonials: testimonials
            .map((t) => ({ name: t.name.trim(), city: t.city.trim(), text: t.text.trim() }))
            .filter((t) => t.name && t.text),
        }),
      });
      setMessage({ type: "ok", text: "Paramètres enregistrés — appliqués immédiatement sur la boutique." });
    } catch (e) {
      setMessage({ type: "error", text: e instanceof Error ? e.message : "Erreur lors de la sauvegarde." });
    } finally {
      setSaving(false);
    }
  };

  const changePassword = async () => {
    setPwBusy(true);
    setPwMessage(null);
    if (newPassword !== newPassword2) {
      setPwMessage({ type: "error", text: "Les deux mots de passe saisis ne correspondent pas." });
      setPwBusy(false);
      return;
    }
    try {
      const data = await apiJson<{ message: string }>("/api/admin/password", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      setPwMessage({ type: "ok", text: data.message });
      setCurrentPassword("");
      setNewPassword("");
      setNewPassword2("");
    } catch (e) {
      setPwMessage({ type: "error", text: e instanceof Error ? e.message : "Erreur." });
    } finally {
      setPwBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl">
        <div className="h-8 w-1/2 animate-pulse rounded-lg bg-ink/8" />
        <div className="mt-6 h-96 animate-pulse rounded-2xl bg-ink/6" />
      </div>
    );
  }

  const whatsappHint = whatsapp.trim() ? normalizePhoneBf(whatsapp.replace(/^\+?226/, "")) : "";

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="font-display text-2xl font-semibold tracking-tight md:text-3xl">Paramètres de la boutique</h1>
      <p className="mt-1 text-sm text-muted">Identité, contact, livraison et témoignages réels de vos clients.</p>

      {message && <div className="mt-4">{<Banner type={message.type} text={message.text} />}</div>}

      {/* Identité */}
      <section className="mt-6 space-y-5 rounded-2xl border border-ink/10 bg-white p-6 shadow-sm">
        <h2 className="font-display text-xl font-semibold">Identité</h2>
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="shopName">Nom de la boutique</label>
            <input id="shopName" className="field" value={shopName} onChange={(e) => setShopName(e.target.value)} />
          </div>
          <div>
            <label className="label" htmlFor="tagline">Accroche (sous le nom du produit)</label>
            <input id="tagline" className="field" value={tagline} onChange={(e) => setTagline(e.target.value)} />
          </div>
          <div className="sm:col-span-2">
            <label className="label" htmlFor="description">Description de la boutique</label>
            <textarea id="description" rows={5} className="field" value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
          <div>
            <label className="label" htmlFor="logoUrl">URL du logo</label>
            <input id="logoUrl" className="field" value={logoUrl} onChange={(e) => setLogoUrl(e.target.value)} />
          </div>
          <div>
            <label className="label" htmlFor="bannerTitle">Titre de la bannière</label>
            <input id="bannerTitle" className="field" value={bannerTitle} onChange={(e) => setBannerTitle(e.target.value)} />
          </div>
          <div className="sm:col-span-2">
            <label className="label" htmlFor="bannerUrl">Image ou vidéo de bannière (URL)</label>
            <input id="bannerUrl" className="field" value={bannerUrl} onChange={(e) => setBannerUrl(e.target.value)} />
          </div>
          <div>
            <label className="label" htmlFor="whatsapp">Numéro WhatsApp du marchand</label>
            <input id="whatsapp" className="field" placeholder="Ex. : 22670123456" value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} />
            <p className="mt-1.5 text-xs text-muted">
              Format international sans « + » (ex. 22670123456). Laissez vide pour masquer le bouton WhatsApp.
              {whatsappHint ? ` → lien : wa.me/226${whatsappHint}` : ""}
            </p>
          </div>
          <div>
            <label className="label" htmlFor="contactPhone">Téléphone affiché (facultatif)</label>
            <input id="contactPhone" className="field" placeholder="+226 70 12 34 56" value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} />
          </div>
        </div>
      </section>

      {/* Livraison */}
      <section className="mt-6 rounded-2xl border border-ink/10 bg-white p-6 shadow-sm">
        <h2 className="font-display text-xl font-semibold">Livraison</h2>
        <p className="mt-1 text-sm text-muted">
          Ces villes alimentent le formulaire de commande ; les frais s’ajoutent au prix du produit.
        </p>
        <div className="mt-4 grid gap-5 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="defaultFee">Frais par défaut (FCFA) — villes non listées</label>
            <input id="defaultFee" type="number" min={0} step={100} className="field" value={defaultFee} onChange={(e) => setDefaultFee(Number(e.target.value))} />
          </div>
          <div>
            <label className="label" htmlFor="maxQuantity">Quantité maximale par commande</label>
            <input id="maxQuantity" type="number" min={1} max={50} className="field" value={maxQuantity} onChange={(e) => setMaxQuantity(Number(e.target.value))} />
          </div>
        </div>
        <div className="mt-4 space-y-2.5">
          {cityFees.map((c, i) => (
            <div key={i} className="flex flex-wrap items-center gap-2.5 rounded-xl border border-ink/10 bg-[#F6F3EC] p-2.5">
              <input
                className="field flex-1 min-w-[12rem]"
                placeholder="Nom de la ville"
                value={c.city}
                onChange={(e) => setCityFees((list) => list.map((x, j) => (j === i ? { ...x, city: e.target.value } : x)))}
              />
              <input
                type="number"
                min={0}
                step={100}
                className="field w-32"
                value={c.fee}
                onChange={(e) => setCityFees((list) => list.map((x, j) => (j === i ? { ...x, fee: Number(e.target.value) } : x)))}
                aria-label="Frais de livraison"
              />
              <button
                onClick={() => setCityFees((list) => list.filter((_, j) => j !== i))}
                className="btn btn-outline h-auto w-10 p-0 text-brick"
                aria-label="Supprimer la ville"
              >
                <IconTrash className="h-4 w-4" />
              </button>
            </div>
          ))}
          <button onClick={() => setCityFees((l) => [...l, { city: "", fee: 2000 }])} className="btn btn-outline px-4 py-2 text-xs">
            <IconPlus className="h-3.5 w-3.5" /> Ajouter une ville
          </button>
        </div>
      </section>

      {/* Témoignages */}
      <section className="mt-6 rounded-2xl border border-ink/10 bg-white p-6 shadow-sm">
        <h2 className="font-display text-xl font-semibold">Témoignages clients</h2>
        <p className="mt-1 text-sm text-muted">
          <strong>Uniquement des témoignages réels et vérifiés</strong> — avec l’accord de vos clients. La section
          reste masquée tant qu’aucun témoignage n’est saisi.
        </p>
        <div className="mt-4 space-y-3">
          {testimonials.map((t, i) => (
            <div key={i} className="space-y-2 rounded-xl border border-ink/10 bg-[#F6F3EC] p-3">
              <div className="flex gap-2">
                <input
                  className="field"
                  placeholder="Nom du client"
                  value={t.name}
                  onChange={(e) => setTestimonials((list) => list.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))}
                />
                <input
                  className="field"
                  placeholder="Ville (facultatif)"
                  value={t.city}
                  onChange={(e) => setTestimonials((list) => list.map((x, j) => (j === i ? { ...x, city: e.target.value } : x)))}
                />
              </div>
              <textarea
                rows={2}
                className="field"
                placeholder="Son témoignage, mot pour mot"
                value={t.text}
                onChange={(e) => setTestimonials((list) => list.map((x, j) => (j === i ? { ...x, text: e.target.value } : x)))}
              />
              <button
                onClick={() => setTestimonials((list) => list.filter((_, j) => j !== i))}
                className="btn btn-outline px-3.5 py-1.5 text-xs text-brick"
              >
                <IconTrash className="h-3.5 w-3.5" /> Supprimer ce témoignage
              </button>
            </div>
          ))}
          <button onClick={() => setTestimonials((l) => [...l, { name: "", city: "", text: "" }])} className="btn btn-outline px-4 py-2 text-xs">
            <IconPlus className="h-3.5 w-3.5" /> Ajouter un témoignage
          </button>
        </div>
      </section>

      <button onClick={save} disabled={saving} className="btn btn-primary mt-6 w-full px-8 py-4 text-base">
        {saving ? "Enregistrement…" : "ENREGISTRER LES PARAMÈTRES"}
      </button>

      {/* Mot de passe */}
      <section className="mt-10 rounded-2xl border border-ink/10 bg-white p-6 shadow-sm">
        <h2 className="flex items-center gap-2 font-display text-xl font-semibold">
          <IconLock className="h-5 w-5 text-gold" /> Mot de passe administrateur
        </h2>
        <p className="mt-1 text-sm text-muted">Au moins 10 caractères, avec lettres et chiffres.</p>
        {pwMessage && <div className="mt-4">{<Banner type={pwMessage.type} text={pwMessage.text} />}</div>}
        <div className="mt-4 space-y-4">
          <div>
            <label className="label" htmlFor="curpw">Mot de passe actuel</label>
            <input id="curpw" type="password" className="field" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} autoComplete="current-password" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="newpw">Nouveau mot de passe</label>
              <input id="newpw" type="password" className="field" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} autoComplete="new-password" />
            </div>
            <div>
              <label className="label" htmlFor="newpw2">Confirmer le nouveau mot de passe</label>
              <input id="newpw2" type="password" className="field" value={newPassword2} onChange={(e) => setNewPassword2(e.target.value)} autoComplete="new-password" />
            </div>
          </div>
          <button onClick={changePassword} disabled={pwBusy || !currentPassword || !newPassword || !newPassword2} className="btn btn-dark px-6 py-3 text-sm">
            {pwBusy ? "Modification…" : "Changer le mot de passe"}
          </button>
        </div>
      </section>
    </div>
  );
}
