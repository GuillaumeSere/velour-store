import Link from "next/link";
import { listProducts, getCategories, getPriceBounds, SORT_OPTIONS, type SortKey } from "@/lib/catalog";
import { ProductCard } from "@/components/product-card";
import { StoreShell } from "@/components/store-shell";
import { EmptyState, buttonClass } from "@/components/ui";
import { FilterPanel } from "@/components/filter-panel";
import { PackageSearch } from "lucide-react";

export const dynamic = "force-dynamic";

export const metadata = { title: "Catalogue" };

type SearchParams = { [key: string]: string | string[] | undefined };

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function ProductsPage({ searchParams }: { searchParams: SearchParams }) {
  const q = one(searchParams.q);
  const category = one(searchParams.category);
  const sort = (one(searchParams.sort) as SortKey) ?? "relevance";
  const page = Number(one(searchParams.page) ?? 1) || 1;
  const minPrice = one(searchParams.minPrice) ? Number(one(searchParams.minPrice)) : undefined;
  const maxPrice = one(searchParams.maxPrice) ? Number(one(searchParams.maxPrice)) : undefined;
  const minRating = one(searchParams.minRating) ? Number(one(searchParams.minRating)) : undefined;
  const sale = one(searchParams.sale) === "1";

  const [result, categories, bounds] = await Promise.all([
    listProducts({ q, category, sort, page, minPrice, maxPrice, minRating, onSale: sale }),
    getCategories(),
    getPriceBounds(),
  ]);

  const activeCategory = categories.find((c) => c.slug === category);

  return (
    <StoreShell>
      <div className="mx-auto max-w-shell px-4 py-10 sm:px-6">
        <nav className="text-label text-muted" aria-label="Fil d'Ariane">
          <Link href="/" className="hover:text-ink">
            Accueil
          </Link>
          <span className="px-1.5">/</span>
          <span className="text-ink">{activeCategory?.name ?? "Catalogue"}</span>
        </nav>

        <header className="mt-3 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-h1">{activeCategory?.name ?? "Tous les produits"}</h1>
            <p className="mt-2 max-w-xl text-body text-muted">
              {activeCategory?.description ??
                "Vaisselle, textiles, lumière, mobilier, vêtements et entretien — trente et une pièces choisies."}
            </p>
          </div>
          <p className="text-label text-muted tabular">
            {result.total} produit{result.total > 1 ? "s" : ""}
            {q ? ` pour « ${q} »` : ""}
          </p>
        </header>

        <div className="mt-8 grid gap-8 lg:grid-cols-[220px_1fr]">
          <FilterPanel
            categories={categories.map((c) => ({
              name: c.name,
              slug: c.slug,
              count: c._count.products,
            }))}
            bounds={bounds}
            sortOptions={SORT_OPTIONS}
            current={{
              q,
              category,
              sort,
              minPrice: minPrice !== undefined ? String(minPrice) : undefined,
              maxPrice: maxPrice !== undefined ? String(maxPrice) : undefined,
              minRating: minRating !== undefined ? String(minRating) : undefined,
              sale: sale || undefined,
            }}
          />

          <div>
            {result.items.length === 0 ? (
              <EmptyState
                icon={<PackageSearch size={28} />}
                title="Aucun produit ne correspond"
                description="Essayez de retirer un filtre ou de chercher un autre mot. Le catalogue complet reste accessible."
                action={
                  <Link href="/products" className={buttonClass("primary", "md")}>
                    Voir tout le catalogue
                  </Link>
                }
              />
            ) : (
              <>
                <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 lg:grid-cols-3">
                  {result.items.map((product, i) => (
                    <ProductCard key={product.id} product={product} priority={i < 3} />
                  ))}
                </div>

                {result.pageCount > 1 && (
                  <nav
                    className="mt-10 flex items-center justify-between border-t border-line pt-5"
                    aria-label="Pagination"
                  >
                    <PaginationLink
                      searchParams={searchParams}
                      page={result.page - 1}
                      disabled={result.page <= 1}
                      label="Précédent"
                    />
                    <p className="text-label text-muted tabular">
                      Page {result.page} sur {result.pageCount}
                    </p>
                    <PaginationLink
                      searchParams={searchParams}
                      page={result.page + 1}
                      disabled={result.page >= result.pageCount}
                      label="Suivant"
                    />
                  </nav>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </StoreShell>
  );
}

function PaginationLink({
  searchParams,
  page,
  disabled,
  label,
}: {
  searchParams: SearchParams;
  page: number;
  disabled: boolean;
  label: string;
}) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(searchParams)) {
    const v = one(value);
    if (v && key !== "page") params.set(key, v);
  }
  params.set("page", String(page));

  if (disabled) {
    return (
      <span className="rounded border border-line px-3 py-2 text-label text-faint">{label}</span>
    );
  }
  return (
    <Link
      href={`/products?${params.toString()}`}
      className="rounded border border-line bg-surface px-3 py-2 text-label transition-colors hover:border-ink/40"
    >
      {label}
    </Link>
  );
}
