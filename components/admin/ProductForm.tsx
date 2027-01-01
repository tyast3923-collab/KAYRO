"use client";

import { useEffect, useState } from "react";
import { apiJson } from "./api";
import { formatFcfa } from "@/lib/format";
import { IconCheck, IconEdit, IconEye, IconPlus, IconTrash, IconX } from "@/components/icons";

type VariantRow = { id?: string; name: string; stock: number; isActive: boolean };
type ImageRow = { url: string; alt?: string; type?: "image" | "video" };

type ProductData = {
  id: string;
  name: string;
  description: string;
  shortDescription?: string;
  priceFcfa: number;
  oldPriceFcfa?: number | null;
  isNew?: boolean;
  isPopular?: boolean;
  isFeatured?: boolean;
  categoryId?: string | null;
  isActive: boolean;
  images: ImageRow[];
  features: string[];
  variants: { id: string; name: string; stock: number; isActive: boolean }[];
};

export default function ProductForm() {
  const [products, setProducts] = useState<ProductData[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [price, setPrice] = useState(10000);
  const [description, setDescription] = useState("");
  const [shortDescription, setShortDescription] = useState("");
  const [oldPrice, setOldPrice] = useState<number | "">("");
  const [isNew, setIsNew] = useState(false);
  const [isPopular, setIsPopular] = useState(false);
  const [isFeatured, setIsFeatured] = useState(false);
  const [categoryId, setCategoryId] = useState("");
  const [categories, setCategories] = useState<{ id: string; name: string }[]>([]);
  const [newCategory, setNewCategory] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [features, setFeatures] = useState<string[]>([]);
  const [images, setImages] = useState<ImageRow[]>([]);
  const [variants, setVariants] = useState<VariantRow[]>([]);
  const [uploading, setUploading] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [message, setMessage] = useState<{ type: "ok" | "error"; text: string } | null>(null);

  useEffect(() => {
    apiJson<{ products: ProductData[] }>("/api/admin/product")
      .then(({ products }) => {
        setProducts(products);
        const product = products[0];
        if (product) {
          setSelectedId(product.id);
          setName(product.name);
          setPrice(product.priceFcfa);
          setDescription(product.description);
          setShortDescription(product.shortDescription ?? "");
          setOldPrice(product.oldPriceFcfa ?? "");
          setIsNew(product.isNew ?? false);
          setIsPopular(product.isPopular ?? false);
          setIsFeatured(product.isFeatured ?? false);
          setCategoryId(product.categoryId ?? "");
          setIsActive(product.isActive);
          setFeatures(Array.isArray(product.features) ? product.features : []);
          setImages(Array.isArray(product.images) ? product.images : []);
          setVariants(product.variants.map((v) => ({ ...v })));
        }
      })
      .catch((e) => setMessage({ type: "error", text: e.message }))
      .finally(() => setLoading(false));
    apiJson<{ categories: { id: string; name: string }[] }>("/api/admin/categories")
      .then(({ categories }) => setCategories(categories))
      .catch(() => undefined);
  }, []);

  const loadProduct = (product: ProductData) => {
    setSelectedId(product.id);
    setName(product.name);
    setPrice(product.priceFcfa);
    setDescription(product.description);
    setShortDescription(product.shortDescription ?? "");
    setOldPrice(product.oldPriceFcfa ?? "");
    setIsNew(product.isNew ?? false);
    setIsPopular(product.isPopular ?? false);
    setIsFeatured(product.isFeatured ?? false);
    setCategoryId(product.categoryId ?? "");
    setIsActive(product.isActive);
    setFeatures(Array.isArray(product.features) ? product.features : []);
    setImages(Array.isArray(product.images) ? product.images : []);
    setVariants(product.variants.map((v) => ({ ...v })));
  };

  const startNewProduct = () => {
    setSelectedId(null);
    setName("");
    setPrice(10000);
    setDescription("");
    setShortDescription("");
    setOldPrice("");
    setIsNew(false);
    setIsPopular(false);
    setIsFeatured(false);
    setCategoryId("");
    setIsActive(true);
    setFeatures([]);
    setImages([]);
    setVariants([]);
    setMessage(null);
  };

  const save = async () => {
    setSaving(true);
    setMessage(null);
    try {
      const saved = await apiJson<{ product: ProductData }>(selectedId ? `/api/admin/product?id=${selectedId}` : "/api/admin/product", {
        method: selectedId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          description: description.trim(),
          shortDescription: shortDescription.trim(),
          priceFcfa: Math.round(price),
          oldPriceFcfa: oldPrice === "" ? null : Math.round(Number(oldPrice)),
          isActive,
          isNew,
          isPopular,
          isFeatured,
          categoryId: categoryId || null,
          features: features.map((f) => f.trim()).filter(Boolean),
          images: images.map((i) => ({ url: i.url.trim(), alt: (i.alt ?? "").trim() || undefined, type: i.type ?? "image" })).filter((i) => i.url),
          variants: variants.map((v) => ({
            ...(v.id ? { id: v.id } : {}),
            name: v.name.trim(),
            stock: Math.max(0, Math.round(v.stock)),
            isActive: v.isActive,
          })),
        }),
      });
      setSelectedId(saved.product.id);
      setProducts((list) => {
        const existing = list.some((product) => product.id === saved.product.id);
        return existing ? list.map((product) => (product.id === saved.product.id ? saved.product : product)) : [...list, saved.product];
      });
      setMessage({ type: "ok", text: selectedId ? "Produit mis à jour." : "Nouveau produit ajouté." });
    } catch (e) {
      setMessage({ type: "error", text: e instanceof Error ? e.message : "Erreur lors de la sauvegarde." });
    } finally {
      setSaving(false);
    }
  };

  const uploadMedia = async (files: FileList | null) => {
    if (!files?.length) return;
    setUploading(true);
    setMessage(null);
    try {
      const uploaded: ImageRow[] = [];
      for (const file of Array.from(files)) {
        const form = new FormData();
        form.append("file", file);
        const response = await fetch("/api/admin/upload", { method: "POST", body: form });
        const body = await response.json();
        if (!response.ok) throw new Error(body.error ?? "Échec de l'envoi.");
        uploaded.push({ url: body.url, alt: file.name, type: body.type });
      }
      setImages((list) => [...list, ...uploaded].slice(0, 10));
      setMessage({ type: "ok", text: `${uploaded.length} fichier(s) ajouté(s).` });
    } catch (e) {
      setMessage({ type: "error", text: e instanceof Error ? e.message : "Échec de l'envoi." });
    } finally {
      setUploading(false);
    }
  };

  const createCategory = async () => {
    const name = newCategory.trim();
    if (name.length < 2) return;
    try {
      const result = await apiJson<{ category: { id: string; name: string } }>("/api/admin/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      setCategories((list) => [...list, result.category]);
      setCategoryId(result.category.id);
      setNewCategory("");
    } catch (e) {
      setMessage({ type: "error", text: e instanceof Error ? e.message : "Erreur catégorie." });
    }
  };

  const removeProduct = async () => {
    if (!selectedId) return;
    const current = products.find((product) => product.id === selectedId);
    if (!window.confirm(`Supprimer « ${current?.name ?? "ce produit"} » de la boutique ?`)) return;

    setDeleting(true);
    setMessage(null);
    try {
      const result = await apiJson<{ deleted?: boolean; archived?: boolean; message?: string }>(
        `/api/admin/product?id=${selectedId}`,
        { method: "DELETE" }
      );
      setProducts((list) => list.filter((product) => product.id !== selectedId));
      const next = products.find((product) => product.id !== selectedId);
      if (next) loadProduct(next);
      else startNewProduct();
      setMessage({
        type: "ok",
        text: result.archived
          ? result.message ?? "Produit retiré de la boutique."
          : "Produit supprimé.",
      });
    } catch (e) {
      setMessage({ type: "error", text: e instanceof Error ? e.message : "Erreur lors de la suppression." });
    } finally {
      setDeleting(false);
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

  return (
    <div className="mx-auto max-w-3xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight md:text-3xl">Gestion du produit</h1>
          <p className="mt-1 text-sm text-muted">Toute modification est immédiatement visible sur la boutique.</p>
        </div>
        <a href="/" target="_blank" rel="noopener noreferrer" className="btn btn-outline px-4 py-2 text-xs">
          <IconEye className="h-3.5 w-3.5" /> Voir la boutique
        </a>
      </div>

      {selectedId && (
        <div className="mt-4 flex justify-end">
          <button
            type="button"
            onClick={() => void removeProduct()}
            disabled={deleting}
            className="btn btn-outline border-brick/30 px-4 py-2 text-xs text-brick"
          >
            <IconTrash className="h-3.5 w-3.5" />
            {deleting ? "Suppression…" : "Supprimer ce produit"}
          </button>
        </div>
      )}

      <div className="mt-6 flex flex-wrap gap-2 rounded-2xl border border-ink/10 bg-white p-3 shadow-sm">
        {products.map((product) => (
          <button
            key={product.id}
            type="button"
            onClick={() => loadProduct(product)}
            className={`rounded-xl px-4 py-2 text-sm font-semibold ${selectedId === product.id ? "bg-ink text-white" : "bg-ink/5 text-ink"}`}
          >
            {product.name}
          </button>
        ))}
        <button type="button" onClick={startNewProduct} className="btn btn-outline px-4 py-2 text-xs">
          <IconPlus className="h-3.5 w-3.5" /> Nouveau produit
        </button>
      </div>

      {message && (
        <p
          role="status"
          className={`mt-4 flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold ${
            message.type === "ok" ? "bg-leafsoft text-leaf" : "bg-brick/8 text-brick"
          }`}
        >
          {message.type === "ok" ? <IconCheck className="h-4 w-4" /> : <IconX className="h-4 w-4" />}
          {message.text}
        </p>
      )}

      {/* Fiche produit */}
      <section className="mt-6 space-y-5 rounded-2xl border border-ink/10 bg-white p-6 shadow-sm">
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="name">Nom du produit</label>
            <input id="name" className="field" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div>
            <label className="label" htmlFor="price">Prix unitaire (FCFA)</label>
            <input
              id="price"
              type="number"
              min={100}
              step={100}
              className="field"
              value={price}
              onChange={(e) => setPrice(Number(e.target.value))}
            />
            <p className="mt-1.5 text-xs text-muted">Affiché en boutique : {formatFcfa(price)}</p>
          </div>
          <div>
            <label className="label" htmlFor="oldPrice">Ancien prix (optionnel)</label>
            <input id="oldPrice" type="number" min={100} className="field" value={oldPrice} onChange={(e) => setOldPrice(e.target.value === "" ? "" : Number(e.target.value))} />
          </div>
          <div>
            <label className="label" htmlFor="category">Catégorie</label>
            <select id="category" className="field" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
              <option value="">Sans catégorie</option>
              {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
            </select>
            <div className="mt-2 flex gap-2">
              <input className="field" value={newCategory} onChange={(e) => setNewCategory(e.target.value)} placeholder="Nouvelle catégorie" />
              <button type="button" onClick={() => void createCategory()} className="btn btn-outline shrink-0 px-3 text-xs">Ajouter</button>
            </div>
          </div>
        </div>

        <div>
          <label className="label" htmlFor="short-desc">Description courte</label>
          <textarea id="short-desc" rows={2} className="field" value={shortDescription} onChange={(e) => setShortDescription(e.target.value)} />
        </div>

        <div>
          <label className="label" htmlFor="desc">Description commerciale</label>
          <textarea id="desc" rows={6} className="field" value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          {[
            ["Nouveau", isNew, setIsNew],
            ["Populaire", isPopular, setIsPopular],
            ["En vedette", isFeatured, setIsFeatured],
          ].map(([label, value, setter]) => (
            <label key={String(label)} className="flex items-center gap-2 rounded-xl bg-ink/5 px-4 py-3 text-sm font-semibold">
              <input type="checkbox" checked={Boolean(value)} onChange={(e) => (setter as (v: boolean) => void)(e.target.checked)} />
              {String(label)}
            </label>
          ))}
        </div>

        <div>
          <label className="label">Disponibilité du produit</label>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setIsActive((v) => !v)}
              className={`relative h-7 w-12 rounded-full transition-colors ${isActive ? "bg-leaf" : "bg-ink/20"}`}
              role="switch"
              aria-checked={isActive}
            >
              <span
                className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${
                  isActive ? "left-6" : "left-1"
                }`}
              />
            </button>
            <span className="text-sm font-semibold">{isActive ? "Produit en vente" : "Produit masqué (boutique fermée)"}</span>
          </div>
        </div>
      </section>

      {/* Caractéristiques */}
      <section className="mt-6 rounded-2xl border border-ink/10 bg-white p-6 shadow-sm">
        <h2 className="font-display text-xl font-semibold">Caractéristiques affichées</h2>
        <p className="mt-1 text-sm text-muted">Une ligne = une puce affichée sur la page produit.</p>
        <div className="mt-4 space-y-2.5">
          {features.map((f, i) => (
            <div key={i} className="flex gap-2">
              <input
                className="field"
                value={f}
                onChange={(e) => setFeatures((list) => list.map((x, j) => (j === i ? e.target.value : x)))}
              />
              <button
                onClick={() => setFeatures((list) => list.filter((_, j) => j !== i))}
                className="btn btn-outline h-auto w-10 shrink-0 p-0 text-brick"
                aria-label="Supprimer la caractéristique"
              >
                <IconTrash className="h-4 w-4" />
              </button>
            </div>
          ))}
          <button onClick={() => setFeatures((l) => [...l, ""])} className="btn btn-outline px-4 py-2 text-xs">
            <IconPlus className="h-3.5 w-3.5" /> Ajouter une caractéristique
          </button>
        </div>
      </section>

      {/* Médias */}
      <section className="mt-6 rounded-2xl border border-ink/10 bg-white p-6 shadow-sm">
        <h2 className="font-display text-xl font-semibold">Photos et vidéos du produit</h2>
        <p className="mt-1 text-sm text-muted">
          Importez directement vos fichiers ou utilisez une URL. JPEG, PNG, WebP, GIF et MP4/WebM jusqu’à 50 Mo.
        </p>
        <label className="btn btn-outline mt-4 cursor-pointer px-5 py-3">
          {uploading ? "Envoi en cours…" : "Importer des photos ou vidéos"}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm"
            multiple
            className="hidden"
            disabled={uploading}
            onChange={(e) => void uploadMedia(e.target.files)}
          />
        </label>
        <div className="mt-4 space-y-3">
          {images.map((img, i) => (
            <div key={i} className="flex gap-2 rounded-xl border border-ink/10 bg-[#F6F3EC] p-2.5">
              {img.type === "video" ? (
                <video src={img.url} className="h-16 w-16 shrink-0 rounded-lg object-cover" muted />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={img.url} alt="" className="h-16 w-16 shrink-0 rounded-lg border border-ink/10 bg-white object-cover" />
              )}
              <div className="grid flex-1 gap-2 sm:grid-cols-2">
                <input
                  className="field"
                  placeholder="https://… (URL de la photo)"
                  value={img.url}
                  onChange={(e) => setImages((list) => list.map((x, j) => (j === i ? { ...x, url: e.target.value } : x)))}
                />
                <input
                  className="field"
                  placeholder="Texte alternatif (facultatif)"
                  value={img.alt ?? ""}
                  onChange={(e) => setImages((list) => list.map((x, j) => (j === i ? { ...x, alt: e.target.value } : x)))}
                />
              </div>
              <button
                onClick={() => setImages((list) => list.filter((_, j) => j !== i))}
                className="btn btn-outline h-auto w-10 shrink-0 p-0 text-brick"
                aria-label="Supprimer la photo"
              >
                <IconTrash className="h-4 w-4" />
              </button>
              {i > 0 && (
                <button
                  type="button"
                  onClick={() => setImages((list) => {
                    const next = [...list];
                    [next[i - 1], next[i]] = [next[i], next[i - 1]];
                    return next;
                  })}
                  className="btn btn-outline h-auto w-10 shrink-0 p-0"
                  aria-label="Déplacer le média vers la gauche"
                >
                  ↑
                </button>
              )}
              {i === 0 && <span className="flex h-10 items-center px-2 text-xs font-bold text-gold">Principal</span>}
            </div>
          ))}
          <button
            onClick={() => setImages((l) => [...l, { url: "", alt: "" }])}
            className="btn btn-outline px-4 py-2 text-xs"
          >
            <IconPlus className="h-3.5 w-3.5" /> Ajouter une photo
          </button>
        </div>
      </section>

      {/* Couleurs & stock */}
      <section className="mt-6 rounded-2xl border border-ink/10 bg-white p-6 shadow-sm">
        <h2 className="font-display text-xl font-semibold">Couleurs et stock</h2>
        <p className="mt-1 text-sm text-muted">
          Désactivez une couleur pour la masquer ; mettez le stock à 0 pour « épuisée ». Le stock diminue
          automatiquement à chaque commande.
        </p>
        <div className="mt-4 space-y-2.5">
          {variants.map((v, i) => (
            <div key={v.id ?? `new-${i}`} className="flex flex-wrap items-center gap-2.5 rounded-xl border border-ink/10 bg-[#F6F3EC] p-2.5">
              <input
                className="field flex-1 min-w-[10rem]"
                placeholder="Nom de la couleur"
                value={v.name}
                onChange={(e) => setVariants((list) => list.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))}
              />
              <input
                type="number"
                min={0}
                className="field w-28"
                value={v.stock}
                onChange={(e) => setVariants((list) => list.map((x, j) => (j === i ? { ...x, stock: Number(e.target.value) } : x)))}
                aria-label="Stock"
              />
              <button
                type="button"
                onClick={() => setVariants((list) => list.map((x, j) => (j === i ? { ...x, isActive: !x.isActive } : x)))}
                className={`btn px-3.5 py-2 text-xs font-bold ${v.isActive ? "bg-leaf text-white" : "bg-ink/10 text-muted"}`}
                aria-pressed={v.isActive}
              >
                {v.isActive ? "Active" : "Désactivée"}
              </button>
              <button
                onClick={() => setVariants((list) => list.filter((_, j) => j !== i))}
                className="btn btn-outline h-auto w-10 p-0 text-brick"
                aria-label="Supprimer la couleur"
              >
                <IconTrash className="h-4 w-4" />
              </button>
            </div>
          ))}
          <button onClick={() => setVariants((l) => [...l, { name: "", stock: 10, isActive: true }])} className="btn btn-outline px-4 py-2 text-xs">
            <IconPlus className="h-3.5 w-3.5" /> Ajouter une couleur
          </button>
        </div>
      </section>

      <div className="sticky bottom-4 mt-6">
        <button onClick={save} disabled={saving} className="btn btn-primary w-full px-8 py-4 text-base shadow-xl">
          <IconEdit className="h-4 w-4" />
          {saving ? "Enregistrement…" : selectedId ? "ENREGISTRER LES MODIFICATIONS" : "AJOUTER LE PRODUIT"}
        </button>
      </div>
    </div>
  );
}
