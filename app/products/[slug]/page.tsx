import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Link from "next/link";
import { Package, Ruler, Sparkles } from "lucide-react";
import { getProductBySlug, getRelatedProducts } from "@/lib/catalog";
import { StoreShell } from "@/components/store-shell";
import { BuyBox } from "@/components/buy-box";
import { ProductCard } from "@/components/product-card";
import { Rating, Badge } from "@/components/ui";
import { ReviewForm } from "@/components/review-form";
import { formatDate } from "@/lib/format";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: { slug: string };
}): Promise<Metadata> {
  const product = await getProductBySlug(params.slug);
  if (!product) return { title: "Produit introuvable" };
  return {
    title: product.title,
    description: product.description?.slice(0, 150),
  };
}

export default async function ProductPage({ params }: { params: { slug: string } }) {
  const product = await getProductBySlug(params.slug);
  if (!product) notFound();

  const [related, user, existingReview] = await Promise.all([
    getRelatedProducts(product.categoryId, product.id, 4),
    getCurrentUser(),
    getCurrentUser().then((u) =>
      u
        ? prisma.review.findFirst({ where: { productId: product.id, userId: u.id } })
        : null,
    ),
  ]);

  const gallery = [
    `/api/product-image/${product.slug}`,
    `/api/product-image/${product.slug}?v=2`,
    `/api/product-image/${product.slug}?v=3`,
  ];

  return (
    <StoreShell>
      <div className="mx-auto max-w-shell px-4 py-8 sm:px-6">
        <nav className="text-label text-muted" aria-label="Fil d'Ariane">
          <Link href="/" className="hover:text-ink">
            Accueil
          </Link>
          <span className="px-1.5">/</span>
          <Link href="/products" className="hover:text-ink">
            Catalogue
          </Link>
          <span className="px-1.5">/</span>
          <Link
            href={`/products?category=${product.category?.slug}`}
            className="hover:text-ink"
          >
            {product.category?.name}
          </Link>
          <span className="px-1.5">/</span>
          <span className="text-ink">{product.title}</span>
        </nav>

        <div className="mt-6 grid gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14">
          {/* gallery + description */}
          <div className="flex flex-col gap-8">
            <div className="grid gap-3">
              <div className="overflow-hidden rounded-lg bg-sunk">
                <div className="aspect-[4/5] max-h-[560px]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={gallery[0]}
                    alt={product.title}
                    className="h-full w-full object-cover"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                {gallery.slice(1).map((src, i) => (
                  <div key={src} className="overflow-hidden rounded bg-sunk">
                    <div className="aspect-square">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={src}
                        alt={`${product.title} — vue ${i + 2}`}
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h2 className="text-h3">Description</h2>
              <p className="mt-2 max-w-prose text-body leading-relaxed text-muted">
                {product.description}
              </p>
              <dl className="mt-5 divide-y divide-line border-y border-line text-label">
                {product.brand && <Row term="Marque" value={product.brand} />}
                {product.materials && <Row term="Matières" value={product.materials} />}
                <Row term="Expédition" value="48 h, depuis Paris (11e)" />
                <Row term="Retours" value="30 jours, frais de retour offerts" />
              </dl>
            </div>
          </div>

          {/* buy column */}
          <div className="lg:sticky lg:top-24 lg:self-start">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="brand">{product.category?.name}</Badge>
              {product.compareAtPrice && <Badge tone="signal">Promotion</Badge>}
              {product.isFeatured && <Badge>Sélection de la maison</Badge>}
            </div>
            <h1 className="mt-3 text-h1">{product.title}</h1>
            {product.brand && (
              <p className="mt-1 text-body text-muted">par {product.brand}</p>
            )}
            <div className="mt-2">
              <Rating value={product.ratingAvg} count={product.ratingCount} size={15} />
            </div>

            <div className="mt-6">
              <BuyBox
                productId={product.id}
                slug={product.slug}
                basePrice={product.price}
                baseStock={product.stock}
                compareAtPrice={product.compareAtPrice}
                variants={product.variants}
              />
            </div>

            <ul className="mt-7 grid gap-3 border-t border-line pt-5 text-label text-muted">
              <li className="flex gap-2">
                <Package size={16} className="mt-0.5 shrink-0 text-brand" aria-hidden="true" />
                Emballé sans plastique, carton recyclé.
              </li>
              <li className="flex gap-2">
                <Ruler size={16} className="mt-0.5 shrink-0 text-brand" aria-hidden="true" />
                Dimensions et matières détaillées sur demande à l&apos;atelier.
              </li>
              <li className="flex gap-2">
                <Sparkles size={16} className="mt-0.5 shrink-0 text-brand" aria-hidden="true" />
                Fabriqué en petite série, réassorti chaque saison.
              </li>
            </ul>
          </div>
        </div>

        {/* reviews */}
        <section className="mt-16 border-t border-line pt-10" id="avis">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-h2">Avis clients</h2>
              <p className="mt-1 text-body text-muted">
                {product.ratingCount > 0
                  ? `${product.ratingCount} avis · note moyenne ${product.ratingAvg.toFixed(1)} sur 5`
                  : "Aucun avis pour le moment."}
              </p>
            </div>
            <ReviewForm
              slug={product.slug}
              signedIn={Boolean(user)}
              alreadyReviewed={Boolean(existingReview)}
            />
          </div>

          {product.reviews.length > 0 && (
            <ul className="mt-8 grid gap-6 sm:grid-cols-2">
              {product.reviews.map((review) => (
                <li key={review.id} className="rounded-lg border border-line bg-surface p-5">
                  <div className="flex items-center justify-between gap-3">
                    <Rating value={review.rating} showCount={false} size={14} />
                    <span className="text-[0.75rem] text-faint">{formatDate(review.createdAt)}</span>
                  </div>
                  {review.title && <p className="mt-2 font-medium">{review.title}</p>}
                  <p className="mt-1 text-body text-muted">{review.body}</p>
                  <p className="mt-3 text-label text-faint">— {review.author}</p>
                </li>
              ))}
            </ul>
          )}
        </section>

        {related.length > 0 && (
          <section className="mt-16 border-t border-line pt-10">
            <h2 className="text-h2">Dans le même rayon</h2>
            <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 lg:grid-cols-4">
              {related.map((item) => (
                <ProductCard key={item.id} product={item} />
              ))}
            </div>
          </section>
        )}
      </div>
    </StoreShell>
  );
}

function Row({ term, value }: { term: string; value: string }) {
  return (
    <div className="flex justify-between gap-6 py-2.5">
      <dt className="text-muted">{term}</dt>
      <dd className="text-right">{value}</dd>
    </div>
  );
}
