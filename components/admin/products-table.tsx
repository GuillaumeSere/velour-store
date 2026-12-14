"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Loader2, Plus, Search, Trash2 } from "lucide-react";
import { Badge, buttonClass, inputClass } from "@/components/ui";
import { formatPrice } from "@/lib/format";

type Product = {
  id: string;
  title: string;
  slug: string;
  price: number;
  stock: number;
  isActive: boolean;
  isFeatured: boolean;
  category: { name: string };
  _count: { variants: number };
};

export function AdminProductsTable() {
  const [products, setProducts] = useState<Product[] | null>(null);
  const [query, setQuery] = useState("");
  const [pending, setPending] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function load(q = query) {
    const res = await fetch(`/api/admin/products?q=${encodeURIComponent(q)}`, {
      cache: "no-store",
    });
    if (!res.ok) {
      setProducts([]);
      return;
    }
    const data = (await res.json()) as { items: Product[] };
    setProducts(data.items);
  }

  useEffect(() => {
    void load("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function toggleActive(product: Product) {
    setPending(product.id);
    await fetch(`/api/admin/products/${product.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !product.isActive }),
    });
    await load();
    setPending(null);
  }

  async function remove(product: Product) {
    setPending(product.id);
    const res = await fetch(`/api/admin/products/${product.id}`, { method: "DELETE" });
    const data = (await res.json().catch(() => ({}))) as { message?: string; archived?: boolean };
    setNotice(
      data.message ??
        (data.archived ? "Produit retiré de la vente." : "Produit supprimé."),
    );
    await load();
    setPending(null);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-h2">Produits</h1>
          <p className="mt-1 text-label text-muted">
            {products ? `${products.length} produit(s) affiché(s)` : "Chargement…"}
          </p>
        </div>
        <Link href="/admin/products/new" className={buttonClass("primary", "md")}>
          <Plus size={16} /> Nouveau produit
        </Link>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void load();
        }}
        className="flex items-center gap-2 rounded border border-line bg-surface px-3 sm:max-w-sm"
      >
        <Search size={15} className="text-faint" aria-hidden="true" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Rechercher un titre ou une marque"
          aria-label="Rechercher un produit"
          className="h-10 w-full bg-transparent text-label outline-none placeholder:text-faint"
        />
      </form>

      {notice && (
        <p className="rounded bg-brand-soft px-3 py-2 text-label text-brand">{notice}</p>
      )}

      <div className="overflow-x-auto rounded-lg border border-line bg-surface">
        <table className="w-full min-w-[720px] text-left text-label">
          <thead className="bg-sunk text-muted">
            <tr>
              <th className="py-2.5 pl-4 pr-3 font-medium">Produit</th>
              <th className="py-2.5 pr-3 font-medium">Rayon</th>
              <th className="py-2.5 pr-3 text-right font-medium">Prix</th>
              <th className="py-2.5 pr-3 text-right font-medium">Stock</th>
              <th className="py-2.5 pr-3 font-medium">État</th>
              <th className="py-2.5 pr-4 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {products === null && (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-muted">
                  <Loader2 size={18} className="mx-auto animate-spin" />
                </td>
              </tr>
            )}
            {products?.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-muted">
                  Aucun produit ne correspond.
                </td>
              </tr>
            )}
            {products?.map((product) => (
              <tr key={product.id} className="border-t border-line">
                <td className="py-2.5 pl-4 pr-3">
                  <div className="flex items-center gap-2.5">
                    <div className="h-10 w-8 shrink-0 overflow-hidden rounded bg-sunk">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={`/api/product-image/${product.slug}`}
                        alt=""
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="min-w-0">
                      <Link
                        href={`/admin/products/${product.id}`}
                        className="block truncate font-medium hover:text-brand"
                      >
                        {product.title}
                      </Link>
                      {product._count.variants > 0 && (
                        <span className="text-[0.75rem] text-muted">
                          {product._count.variants} déclinaison(s)
                        </span>
                      )}
                    </div>
                  </div>
                </td>
                <td className="py-2.5 pr-3 text-muted">{product.category.name}</td>
                <td className="py-2.5 pr-3 text-right tabular">{formatPrice(product.price)}</td>
                <td className="py-2.5 pr-3 text-right tabular">
                  <span className={product.stock === 0 ? "text-signal" : ""}>{product.stock}</span>
                </td>
                <td className="py-2.5 pr-3">
                  {product.isActive ? (
                    <Badge tone="success">En vente</Badge>
                  ) : (
                    <Badge tone="neutral">Retiré</Badge>
                  )}
                </td>
                <td className="py-2.5 pr-4 text-right">
                  <div className="flex items-center justify-end gap-3">
                    <button
                      type="button"
                      onClick={() => toggleActive(product)}
                      disabled={pending === product.id}
                      className="text-brand hover:underline"
                    >
                      {product.isActive ? "Retirer" : "Remettre"}
                    </button>
                    <button
                      type="button"
                      onClick={() => remove(product)}
                      disabled={pending === product.id}
                      aria-label={`Supprimer ${product.title}`}
                      className="text-muted hover:text-signal"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export { };

