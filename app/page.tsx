import Link from "next/link";
import { ArrowRight, Truck, RotateCcw, Store } from "lucide-react";
import {
  getBestSellers,
  getCategories,
  getFeaturedProducts,
  getOnSaleProducts,
} from "@/lib/catalog";
import { ProductCard } from "@/components/product-card";
import { StoreShell } from "@/components/store-shell";
import { buttonClass } from "@/components/ui";
import { formatPrice } from "@/lib/format";
import { COMMERCE, SITE } from "@/lib/settings";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [featured, bestSellers, onSale, categories] = await Promise.all([
    getFeaturedProducts(8),
    getBestSellers(5),
    getOnSaleProducts(3),
    getCategories(),
  ]);

  const hero = featured[0];

  return (
    <StoreShell>
      {/* masthead band: the one dark field on the page */}
      <div className="bg-brand text-brand-on">
        <div className="mx-auto flex max-w-shell flex-wrap items-center justify-between gap-x-6 gap-y-1 px-4 py-2.5 text-label sm:px-6">
          <p>
            Livraison offerte dès {formatPrice(COMMERCE.freeShippingThreshold)} · expédition en 48 h depuis Paris
          </p>
          <p className="text-brand-on/70">Code BIENVENUE10 · −10 % sur la première commande</p>
        </div>
      </div>

      {/* hero */}
      <section className="mx-auto max-w-shell px-4 pb-4 pt-10 sm:px-6 md:pt-16">
        <div className="grid items-end gap-8 md:grid-cols-[1.05fr_0.95fr] md:gap-12">
          <div className="max-w-xl">
            <p className="text-label uppercase tracking-[0.14em] text-muted">
              Nouvelle collection · {SITE.tagline}
            </p>
            <h1 className="mt-3 text-display font-medium">
              Des objets qui restent,
              <br />
              une table qui dure.
            </h1>
            <p className="mt-5 max-w-md text-lead text-muted">
              Grès tourné en Berry, lin tissé au Portugal, frêne assemblé à tenons.
              Trente et une pièces choisies une par une, livrées depuis Paris.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link href="/products" className={buttonClass("primary", "lg")}>
                Voir le catalogue
                <ArrowRight size={17} aria-hidden="true" />
              </Link>
              <Link href="/products?sort=newest" className={buttonClass("secondary", "lg")}>
                Les nouveautés
              </Link>
            </div>
            <dl className="mt-10 grid grid-cols-3 gap-4 border-t border-line pt-5 text-label">
              <div>
                <dt className="text-muted">Ateliers</dt>
                <dd className="mt-0.5 text-body font-medium">6 maisons</dd>
              </div>
              <div>
                <dt className="text-muted">Livraison</dt>
                <dd className="mt-0.5 text-body font-medium">48 h en France</dd>
              </div>
              <div>
                <dt className="text-muted">Retours</dt>
                <dd className="mt-0.5 text-body font-medium">30 jours</dd>
              </div>
            </dl>
          </div>

          {hero && (
            <Link
              href={`/products/${hero.slug}`}
              className="group relative block overflow-hidden rounded-lg bg-sunk"
            >
              <div className="aspect-[4/5] max-h-[520px] w-full">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`/api/product-image/${hero.slug}`}
                  alt={hero.title}
                  className="h-full w-full object-cover transition-transform duration-700 ease-theme group-hover:scale-[1.02]"
                />
              </div>
              <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 bg-brand p-4 text-brand-on sm:p-5">
                <div>
                  <p className="text-[0.75rem] uppercase tracking-wider text-brand-on/85">
                    Pièce du moment
                  </p>
                  <p className="mt-1 text-h3 font-medium">{hero.title}</p>
                </div>
                <span className="text-lead font-medium tabular">{formatPrice(hero.price)}</span>
              </div>
            </Link>
          )}
        </div>
      </section>

      {/* featured rail */}
      <Section
        title="Sélection de la maison"
        subtitle="Les pièces que nous conseillons en premier."
        action={{ href: "/products", label: "Tout le catalogue" }}
      >
        <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 md:grid-cols-4">
          {featured.slice(0, 8).map((product, i) => (
            <ProductCard key={product.id} product={product} priority={i < 4} />
          ))}
        </div>
      </Section>

      {/* categories: one wide, four small */}
      <section className="bg-sunk py-14">
        <div className="mx-auto max-w-shell px-4 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-h2">Rayons</h2>
              <p className="mt-1 text-body text-muted">Six familles, rangées comme à la maison.</p>
            </div>
          </div>
          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {categories.map((c, index) => (
              <Link
                key={c.slug}
                href={`/products?category=${c.slug}`}
                className={`lift group flex flex-col overflow-hidden rounded-lg border border-line bg-surface ${
                  index === 0 ? "lg:col-span-2" : ""
                }`}
              >
                <div className="aspect-[16/10] w-full overflow-hidden bg-sunk">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={`/api/category-image/${c.slug}`}
                    alt={c.name}
                    loading="lazy"
                    className="h-full w-full object-cover saturate-[0.96] transition-transform duration-700 ease-theme group-hover:scale-[1.02]"
                  />
                </div>
                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <p className="text-h3 font-medium">{c.name}</p>
                    <p className="mt-1 line-clamp-2 text-label text-muted">{c.description}</p>
                  </div>
                  <p className="mt-4 flex items-center gap-1.5 text-label text-brand">
                    {c._count.products} produit{c._count.products > 1 ? "s" : ""}
                    <ArrowRight
                      size={14}
                      className="transition-transform duration-200 group-hover:translate-x-1"
                      aria-hidden="true"
                    />
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* best sellers as a table-like list */}
      <Section
        title="Les plus commandés"
        subtitle="Classés par nombre d'avis vérifiés."
        action={{ href: "/products?sort=rating", label: "Mieux notés" }}
      >
        <div className="overflow-hidden rounded-lg border border-line bg-surface">
          <table className="w-full text-left">
            <thead className="bg-sunk text-label text-muted">
              <tr>
                <th className="py-2.5 pl-4 pr-2 font-medium">#</th>
                <th className="py-2.5 pr-4 font-medium">Produit</th>
                <th className="hidden py-2.5 pr-4 font-medium sm:table-cell">Catégorie</th>
                <th className="py-2.5 pr-4 text-right font-medium">Prix</th>
                <th className="hidden py-2.5 pr-4 text-right font-medium md:table-cell">Avis</th>
              </tr>
            </thead>
            <tbody>
              {bestSellers.map((product, i) => (
                <tr key={product.id} className="border-t border-line">
                  <td className="py-3 pl-4 pr-2 text-label tabular text-faint">{i + 1}</td>
                  <td className="py-3 pr-4">
                    <Link href={`/products/${product.slug}`} className="font-medium hover:text-brand">
                      {product.title}
                    </Link>
                  </td>
                  <td className="hidden py-3 pr-4 text-label text-muted sm:table-cell">
                    {product.category?.name}
                  </td>
                  <td className="py-3 pr-4 text-right text-body tabular">
                    {formatPrice(product.price)}
                  </td>
                  <td className="hidden py-3 pr-4 text-right text-label tabular text-muted md:table-cell">
                    {product.ratingCount} · {product.ratingAvg.toFixed(1)}/5
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      {/* special offers */}
      {onSale.length > 0 && (
        <section className="bg-surface py-14">
          <div className="mx-auto max-w-shell px-4 sm:px-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="text-h2">Offres du moment</h2>
                <p className="mt-1 text-body text-muted">
                  Fin de série et pièces d&apos;atelier, jusqu&apos;à épuisement.
                </p>
              </div>
              <Link href="/products?sale=1" className={buttonClass("secondary", "sm")}>
                Toutes les offres
              </Link>
            </div>
            <div className="mt-6 grid gap-4 md:grid-cols-3">
              {onSale.map((product) => {
                const percent = Math.round(
                  (1 - product.price / (product.compareAtPrice ?? product.price)) * 100,
                );
                return (
                  <Link
                    key={product.id}
                    href={`/products/${product.slug}`}
                    className="lift flex items-center gap-4 rounded-lg border border-line bg-canvas p-4"
                  >
                    <div className="h-24 w-20 shrink-0 overflow-hidden rounded bg-sunk">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={`/api/product-image/${product.slug}`}
                        alt={product.title}
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate font-medium">{product.title}</p>
                      <p className="mt-0.5 text-label text-signal">−{percent} %</p>
                      <p className="mt-1 flex items-baseline gap-2">
                        <span className="text-lead font-medium tabular">
                          {formatPrice(product.price)}
                        </span>
                        <span className="text-label text-faint line-through tabular">
                          {formatPrice(product.compareAtPrice!)}
                        </span>
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* service strip */}
      <section className="mx-auto max-w-shell px-4 py-14 sm:px-6">
        <div className="grid gap-6 border-y border-line py-8 sm:grid-cols-3">
          <Service icon={<Truck size={20} />} title="Expédition en 48 h">
            Départ de notre entrepôt du 11e, suivi envoyé par e-mail.
          </Service>
          <Service icon={<RotateCcw size={20} />} title="Retours sous 30 jours">
            L&apos;article ne vous plaît pas ? On le récupère, sans question.
          </Service>
          <Service icon={<Store size={20} />} title="Atelier à Paris">
            {SITE.address.line1}, {SITE.address.postalCode} {SITE.address.city} — {SITE.hours}.
          </Service>
        </div>
      </section>
    </StoreShell>
  );
}

function Section({
  title,
  subtitle,
  action,
  children,
}: {
  title: string;
  subtitle?: string;
  action?: { href: string; label: string };
  children: React.ReactNode;
}) {
  return (
    <section className="mx-auto max-w-shell px-4 py-14 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-h2">{title}</h2>
          {subtitle && <p className="mt-1 text-body text-muted">{subtitle}</p>}
        </div>
        {action && (
          <Link href={action.href} className={buttonClass("secondary", "sm")}>
            {action.label}
          </Link>
        )}
      </div>
      <div className="mt-6">{children}</div>
    </section>
  );
}

function Service({
  icon,
  title,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex gap-3">
      <span className="mt-0.5 text-brand" aria-hidden="true">
        {icon}
      </span>
      <div>
        <p className="font-medium">{title}</p>
        <p className="mt-0.5 text-label text-muted">{children}</p>
      </div>
    </div>
  );
}
