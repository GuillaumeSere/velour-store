import Link from "next/link";
import type { SerializedProduct } from "@/lib/catalog";
import { formatPrice } from "@/lib/format";
import { Rating } from "./ui";

/**
 * The product card used by every grid and rail.
 *
 * Price is the loudest element on the card, in the two-tier form the design
 * direction describes: current price large, compare-at price struck beneath.
 */
export function ProductCard({
  product,
  priority = false,
}: {
  product: SerializedProduct;
  priority?: boolean;
}) {
  const onSale =
    product.compareAtPrice !== null && product.compareAtPrice > product.price;
  const soldOut = product.stock <= 0;

  return (
    <article className="group flex flex-col">
      <Link
        href={`/products/${product.slug}`}
        className="relative block overflow-hidden rounded-lg bg-sunk"
        aria-label={product.title}
      >
        <div className="aspect-[4/5] w-full">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={`/api/product-image/${product.slug}`}
            alt={product.title}
            loading={priority ? "eager" : "lazy"}
            className="h-full w-full object-cover transition-transform duration-500 ease-theme group-hover:scale-[1.03]"
          />
        </div>
        {onSale && (
          <span className="absolute left-3 top-3 rounded bg-surface px-2 py-1 text-[0.75rem] font-medium text-signal">
            {Math.round((1 - product.price / (product.compareAtPrice ?? 1)) * 100)} % remise
          </span>
        )}
        {soldOut && (
          <span className="absolute inset-x-0 bottom-0 bg-ink/85 py-1.5 text-center text-label text-canvas">
            Épuisé
          </span>
        )}
      </Link>

      <div className="mt-3 flex flex-1 flex-col gap-1">
        <p className="text-[0.75rem] uppercase tracking-wider text-faint">
          {product.category?.name}
        </p>
        <h3 className="text-body font-medium leading-snug">
          <Link href={`/products/${product.slug}`} className="hover:text-brand">
            {product.title}
          </Link>
        </h3>
        {product.ratingCount > 0 && (
          <Rating value={product.ratingAvg} count={product.ratingCount} size={13} />
        )}
        <div className="mt-auto flex items-baseline gap-2 pt-1">
          <span className="text-lead font-medium tabular">
            {formatPrice(product.price)}
          </span>
          {onSale && (
            <span className="text-label text-faint line-through tabular">
              {formatPrice(product.compareAtPrice!)}
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
