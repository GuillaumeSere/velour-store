"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { buttonClass, inputClass } from "@/components/ui";

type Variant = { id?: string; label: string; stock: number; priceDelta: number };

export type ProductFormValues = {
  id?: string;
  title: string;
  description: string;
  brand: string;
  price: number;
  compareAtPrice: number | null;
  stock: number;
  categoryId: string;
  materials: string;
  isFeatured: boolean;
  isActive: boolean;
  variants: Variant[];
};

export function ProductForm({
  categories,
  initial,
}: {
  categories: { id: string; name: string }[];
  initial?: ProductFormValues;
}) {
  const router = useRouter();
  const editing = Boolean(initial?.id);

  const [form, setForm] = useState<ProductFormValues>(
    initial ?? {
      title: "",
      description: "",
      brand: "",
      price: 0,
      compareAtPrice: null,
      stock: 0,
      categoryId: categories[0]?.id ?? "",
      materials: "",
      isFeatured: false,
      isActive: true,
      variants: [],
    },
  );
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);

    const payload = {
      ...form,
      price: Number(form.price),
      compareAtPrice: form.compareAtPrice ? Number(form.compareAtPrice) : null,
      stock: Number(form.stock),
      variants: form.variants.map((v) => ({
        ...(v.id ? { id: v.id } : {}),
        label: v.label,
        stock: Number(v.stock),
        priceDelta: Number(v.priceDelta),
      })),
    };

    const res = await fetch(
      editing ? `/api/admin/products/${form.id}` : "/api/admin/products",
      {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      },
    );

    const data = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) {
      setError(data.error ?? "L'enregistrement a échoué.");
      setPending(false);
      return;
    }
    router.push("/admin/products");
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="max-w-3xl space-y-5">
      <div>
        <h1 className="text-h2">{editing ? "Modifier le produit" : "Nouveau produit"}</h1>
        <p className="mt-1 text-label text-muted">
          Le slug et l&apos;image sont générés depuis le titre.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor="p-title" className="text-label font-medium">
            Titre
          </label>
          <input
            id="p-title"
            required
            minLength={3}
            value={form.title}
            onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
            className={`${inputClass} mt-1`}
          />
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="p-description" className="text-label font-medium">
            Description
          </label>
          <textarea
            id="p-description"
            required
            minLength={20}
            value={form.description}
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            className="mt-1 min-h-[100px] w-full rounded border border-line bg-surface px-3 py-2 text-body outline-none focus:border-brand"
          />
        </div>

        <div>
          <label htmlFor="p-brand" className="text-label font-medium">
            Marque
          </label>
          <input
            id="p-brand"
            value={form.brand}
            onChange={(e) => setForm((f) => ({ ...f, brand: e.target.value }))}
            className={`${inputClass} mt-1`}
          />
        </div>

        <div>
          <label htmlFor="p-category" className="text-label font-medium">
            Rayon
          </label>
          <select
            id="p-category"
            required
            value={form.categoryId}
            onChange={(e) => setForm((f) => ({ ...f, categoryId: e.target.value }))}
            className={`${inputClass} mt-1`}
          >
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="p-price" className="text-label font-medium">
            Prix (€)
          </label>
          <input
            id="p-price"
            type="number"
            step="0.01"
            min="0.5"
            required
            value={form.price}
            onChange={(e) => setForm((f) => ({ ...f, price: Number(e.target.value) }))}
            className={`${inputClass} mt-1 tabular`}
          />
        </div>

        <div>
          <label htmlFor="p-compare" className="text-label font-medium">
            Prix barré (facultatif)
          </label>
          <input
            id="p-compare"
            type="number"
            step="0.01"
            min="0"
            value={form.compareAtPrice ?? ""}
            onChange={(e) =>
              setForm((f) => ({
                ...f,
                compareAtPrice: e.target.value === "" ? null : Number(e.target.value),
              }))
            }
            className={`${inputClass} mt-1 tabular`}
          />
        </div>

        <div>
          <label htmlFor="p-stock" className="text-label font-medium">
            Stock global
          </label>
          <input
            id="p-stock"
            type="number"
            min="0"
            value={form.stock}
            onChange={(e) => setForm((f) => ({ ...f, stock: Number(e.target.value) }))}
            className={`${inputClass} mt-1 tabular`}
            disabled={form.variants.length > 0}
          />
          {form.variants.length > 0 && (
            <p className="mt-1 text-[0.75rem] text-faint">
              Calculé depuis les déclinaisons.
            </p>
          )}
        </div>

        <div>
          <label htmlFor="p-materials" className="text-label font-medium">
            Matières
          </label>
          <input
            id="p-materials"
            value={form.materials}
            onChange={(e) => setForm((f) => ({ ...f, materials: e.target.value }))}
            className={`${inputClass} mt-1`}
          />
        </div>
      </div>

      <div className="flex gap-5">
        <label className="flex items-center gap-2 text-label">
          <input
            type="checkbox"
            checked={form.isActive}
            onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))}
            className="h-4 w-4 accent-[var(--brand)]"
          />
          En vente
        </label>
        <label className="flex items-center gap-2 text-label">
          <input
            type="checkbox"
            checked={form.isFeatured}
            onChange={(e) => setForm((f) => ({ ...f, isFeatured: e.target.checked }))}
            className="h-4 w-4 accent-[var(--brand)]"
          />
          Mettre en avant
        </label>
      </div>

      <fieldset className="rounded-lg border border-line bg-surface p-4">
        <legend className="px-1 text-label font-medium">Déclinaisons</legend>
        {form.variants.length === 0 && (
          <p className="text-label text-muted">
            Aucune déclinaison : le produit est vendu en une seule version.
          </p>
        )}
        <div className="space-y-2">
          {form.variants.map((variant, index) => (
            <div key={index} className="grid grid-cols-[1fr_90px_110px_36px] items-end gap-2">
              <div>
                <label htmlFor={`v-label-${index}`} className="text-[0.75rem] text-muted">
                  Libellé
                </label>
                <input
                  id={`v-label-${index}`}
                  value={variant.label}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      variants: f.variants.map((v, i) =>
                        i === index ? { ...v, label: e.target.value } : v,
                      ),
                    }))
                  }
                  className={`${inputClass} h-9`}
                />
              </div>
              <div>
                <label htmlFor={`v-stock-${index}`} className="text-[0.75rem] text-muted">
                  Stock
                </label>
                <input
                  id={`v-stock-${index}`}
                  type="number"
                  min="0"
                  value={variant.stock}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      variants: f.variants.map((v, i) =>
                        i === index ? { ...v, stock: Number(e.target.value) } : v,
                      ),
                    }))
                  }
                  className={`${inputClass} h-9 tabular`}
                />
              </div>
              <div>
                <label htmlFor={`v-delta-${index}`} className="text-[0.75rem] text-muted">
                  Écart prix
                </label>
                <input
                  id={`v-delta-${index}`}
                  type="number"
                  step="0.01"
                  value={variant.priceDelta}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      variants: f.variants.map((v, i) =>
                        i === index ? { ...v, priceDelta: Number(e.target.value) } : v,
                      ),
                    }))
                  }
                  className={`${inputClass} h-9 tabular`}
                />
              </div>
              <button
                type="button"
                aria-label="Supprimer la déclinaison"
                onClick={() =>
                  setForm((f) => ({
                    ...f,
                    variants: f.variants.filter((_, i) => i !== index),
                  }))
                }
                className="grid h-9 w-9 place-items-center rounded border border-line text-muted hover:text-signal"
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>
        <button
          type="button"
          onClick={() =>
            setForm((f) => ({
              ...f,
              variants: [...f.variants, { label: "", stock: 0, priceDelta: 0 }],
            }))
          }
          className={`${buttonClass("secondary", "sm")} mt-3`}
        >
          <Plus size={14} /> Ajouter une déclinaison
        </button>
      </fieldset>

      {error && <p role="alert" className="text-label text-signal">{error}</p>}

      <div className="flex gap-2">
        <button type="submit" disabled={pending} className={buttonClass("primary", "md")}>
          {pending ? <Loader2 size={16} className="animate-spin" /> : "Enregistrer"}
        </button>
        <button
          type="button"
          onClick={() => router.push("/admin/products")}
          className={buttonClass("ghost", "md")}
        >
          Annuler
        </button>
      </div>
    </form>
  );
}
