"use client";

import { useEffect, useState } from "react";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { buttonClass, inputClass } from "@/components/ui";

type Category = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  sortOrder: number;
  _count: { products: number };
};

export function AdminCategories() {
  const [categories, setCategories] = useState<Category[] | null>(null);
  const [form, setForm] = useState({ name: "", description: "" });
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  async function load() {
    const res = await fetch("/api/admin/categories", { cache: "no-store" });
    if (!res.ok) return setCategories([]);
    const data = (await res.json()) as { categories: Category[] };
    setCategories(data.categories);
  }

  useEffect(() => {
    void load();
  }, []);

  async function create(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setNotice(null);
    const res = await fetch("/api/admin/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: form.name,
        description: form.description || null,
        sortOrder: (categories?.length ?? 0) + 1,
      }),
    });
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) setNotice(data.error ?? "Le rayon n'a pas pu être créé.");
    else {
      setForm({ name: "", description: "" });
      setNotice("Rayon créé.");
      await load();
    }
    setPending(false);
  }

  async function remove(category: Category) {
    const res = await fetch(`/api/admin/categories?id=${category.id}`, { method: "DELETE" });
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    setNotice(res.ok ? "Rayon supprimé." : data.error ?? "Suppression impossible.");
    await load();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-h2">Rayons</h1>
        <p className="mt-1 text-label text-muted">
          Les rayons structurent le catalogue et la navigation du site.
        </p>
      </div>

      {notice && <p className="rounded bg-brand-soft px-3 py-2 text-label text-brand">{notice}</p>}

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="overflow-hidden rounded-lg border border-line bg-surface">
          <table className="w-full text-left text-label">
            <thead className="bg-sunk text-muted">
              <tr>
                <th className="py-2.5 pl-4 pr-3 font-medium">Rayon</th>
                <th className="py-2.5 pr-3 font-medium">Slug</th>
                <th className="py-2.5 pr-3 text-right font-medium">Produits</th>
                <th className="py-2.5 pr-4 text-right font-medium" />
              </tr>
            </thead>
            <tbody>
              {categories === null && (
                <tr>
                  <td colSpan={4} className="py-10 text-center">
                    <Loader2 size={18} className="mx-auto animate-spin text-muted" />
                  </td>
                </tr>
              )}
              {categories?.map((category) => (
                <tr key={category.id} className="border-t border-line">
                  <td className="py-2.5 pl-4 pr-3">
                    <span className="font-medium">{category.name}</span>
                    {category.description && (
                      <span className="block text-[0.75rem] text-muted">{category.description}</span>
                    )}
                  </td>
                  <td className="py-2.5 pr-3 text-muted">{category.slug}</td>
                  <td className="py-2.5 pr-3 text-right tabular">{category._count.products}</td>
                  <td className="py-2.5 pr-4 text-right">
                    <button
                      type="button"
                      onClick={() => remove(category)}
                      aria-label={`Supprimer ${category.name}`}
                      className="text-muted hover:text-signal"
                    >
                      <Trash2 size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <form onSubmit={create} className="rounded-lg border border-line bg-surface p-4">
          <p className="text-label font-medium">Nouveau rayon</p>
          <div className="mt-3 space-y-3">
            <div>
              <label htmlFor="cat-name" className="text-label text-muted">
                Nom
              </label>
              <input
                id="cat-name"
                required
                minLength={2}
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                className={`${inputClass} mt-1`}
                placeholder="Art de la table"
              />
            </div>
            <div>
              <label htmlFor="cat-desc" className="text-label text-muted">
                Description (facultatif)
              </label>
              <textarea
                id="cat-desc"
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                className="mt-1 min-h-[70px] w-full rounded border border-line bg-surface px-3 py-2 text-body outline-none focus:border-brand"
              />
            </div>
          </div>
          <button type="submit" disabled={pending} className={`${buttonClass("primary", "sm")} mt-3`}>
            {pending ? <Loader2 size={14} className="animate-spin" /> : (<><Plus size={14} /> Créer</>)}
          </button>
        </form>
      </div>
    </div>
  );
}
