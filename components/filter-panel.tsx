"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useState, useTransition } from "react";
import { SlidersHorizontal, X } from "lucide-react";
import type { SortKey } from "@/lib/catalog";

/**
 * Filters live entirely in the URL, so a filtered catalogue can be shared,
 * bookmarked and reloaded. Every change replaces the query string.
 */
export function FilterPanel({
  categories,
  bounds,
  sortOptions,
  current,
}: {
  categories: { name: string; slug: string; count: number }[];
  bounds: { min: number; max: number };
  sortOptions: { value: SortKey; label: string }[];
  current: {
    q?: string;
    category?: string;
    sort: SortKey;
    minPrice?: string;
    maxPrice?: string;
    minRating?: string;
    sale?: boolean;
  };
}) {
  const router = useRouter();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();
  const [open, setOpen] = useState(false);

  const [minPrice, setMinPrice] = useState(current.minPrice ?? "");
  const [maxPrice, setMaxPrice] = useState(current.maxPrice ?? "");

  const apply = useCallback(
    (updates: Record<string, string | undefined>) => {
      const next = new URLSearchParams(params.toString());
      for (const [key, value] of Object.entries(updates)) {
        if (value === undefined || value === "") next.delete(key);
        else next.set(key, value);
      }
      next.delete("page");
      startTransition(() => router.push(`/products?${next.toString()}`));
    },
    [params, router],
  );

  const activeCount =
    (current.category ? 1 : 0) +
    (current.minPrice ? 1 : 0) +
    (current.maxPrice ? 1 : 0) +
    (current.minRating ? 1 : 0) +
    (current.sale ? 1 : 0);

  const body = (
    <div className={`space-y-6 ${pending ? "opacity-60" : ""}`}>
      <fieldset>
        <legend className="text-label font-medium">Rayon</legend>
        <div className="mt-2 space-y-0.5">
          <button
            type="button"
            onClick={() => apply({ category: undefined })}
            className={`flex w-full items-center justify-between rounded px-2 py-1.5 text-left text-label transition-colors hover:bg-sunk ${
              !current.category ? "bg-brand-soft font-medium text-brand" : "text-muted"
            }`}
          >
            Tous les rayons
          </button>
          {categories.map((c) => (
            <button
              key={c.slug}
              type="button"
              onClick={() => apply({ category: c.slug })}
              className={`flex w-full items-center justify-between rounded px-2 py-1.5 text-left text-label transition-colors hover:bg-sunk ${
                current.category === c.slug ? "bg-brand-soft font-medium text-brand" : "text-muted"
              }`}
            >
              <span>{c.name}</span>
              <span className="tabular text-faint">{c.count}</span>
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="text-label font-medium">Prix</legend>
        <div className="mt-2 flex items-center gap-2">
          <input
            type="number"
            inputMode="numeric"
            aria-label="Prix minimum"
            placeholder={String(bounds.min)}
            value={minPrice}
            onChange={(e) => setMinPrice(e.target.value)}
            onBlur={() => apply({ minPrice })}
            onKeyDown={(e) => e.key === "Enter" && apply({ minPrice })}
            className="h-10 w-full rounded border border-line bg-surface px-2 text-label tabular outline-none focus:border-brand"
          />
          <span className="text-faint">—</span>
          <input
            type="number"
            inputMode="numeric"
            aria-label="Prix maximum"
            placeholder={String(bounds.max)}
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            onBlur={() => apply({ maxPrice })}
            onKeyDown={(e) => e.key === "Enter" && apply({ maxPrice })}
            className="h-10 w-full rounded border border-line bg-surface px-2 text-label tabular outline-none focus:border-brand"
          />
        </div>
        <p className="mt-1.5 text-[0.75rem] text-faint tabular">
          Catalogue de {bounds.min} € à {bounds.max} €
        </p>
      </fieldset>

      <fieldset>
        <legend className="text-label font-medium">Note minimum</legend>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {[4, 3, 0].map((rating) => (
            <button
              key={rating}
              type="button"
              onClick={() =>
                apply({ minRating: rating === 0 ? undefined : String(rating) })
              }
              className={`rounded border px-2.5 py-1 text-label transition-colors ${
                (rating === 0 && !current.minRating) ||
                (rating > 0 && current.minRating === String(rating))
                  ? "border-brand bg-brand-soft text-brand"
                  : "border-line text-muted hover:border-ink/30"
              }`}
            >
              {rating === 0 ? "Toutes" : `${rating}★ et +`}
            </button>
          ))}
        </div>
      </fieldset>

      <label className="flex items-center gap-2 text-label">
        <input
          type="checkbox"
          checked={Boolean(current.sale)}
          onChange={(e) => apply({ sale: e.target.checked ? "1" : undefined })}
          className="h-4 w-4 accent-[var(--brand)]"
        />
        Uniquement les promotions
      </label>

      {activeCount > 0 && (
        <button
          type="button"
          onClick={() =>
            apply({
              category: undefined,
              minPrice: undefined,
              maxPrice: undefined,
              minRating: undefined,
              sale: undefined,
            })
          }
          className="flex items-center gap-1 text-label text-brand hover:underline"
        >
          <X size={13} /> Retirer les {activeCount} filtres
        </button>
      )}
    </div>
  );

  return (
    <>
      {/* toolbar: sort is always visible, filters collapse on small screens */}
      <div className="mb-4 flex items-center justify-between gap-3 lg:hidden">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="inline-flex h-10 items-center gap-2 rounded border border-line bg-surface px-3 text-label"
          aria-expanded={open}
        >
          <SlidersHorizontal size={15} /> Filtres
          {activeCount > 0 && (
            <span className="grid h-5 min-w-5 place-items-center rounded-full bg-brand px-1 text-[0.6875rem] text-brand-on">
              {activeCount}
            </span>
          )}
        </button>
        <SortSelect sortOptions={sortOptions} value={current.sort} onChange={(v) => apply({ sort: v })} />
      </div>
      {open && (
        <div className="mb-6 rounded-lg border border-line bg-surface p-4 lg:hidden">{body}</div>
      )}

      <aside className="hidden lg:block">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-label font-medium uppercase tracking-wide text-muted">Filtres</h2>
        </div>
        <div className="mb-6">
          <SortSelect sortOptions={sortOptions} value={current.sort} onChange={(v) => apply({ sort: v })} />
        </div>
        {body}
      </aside>
    </>
  );
}

function SortSelect({
  sortOptions,
  value,
  onChange,
}: {
  sortOptions: { value: SortKey; label: string }[];
  value: SortKey;
  onChange: (value: string) => void;
}) {
  return (
    <label className="flex items-center gap-2 text-label text-muted">
      <span className="shrink-0">Trier</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-10 w-full rounded border border-line bg-surface px-2 text-label text-ink outline-none focus:border-brand"
      >
        {sortOptions.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}
