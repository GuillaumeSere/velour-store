import { redirect } from "next/navigation";
import Link from "next/link";
import { Heart } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { StoreShell } from "@/components/store-shell";
import { EmptyState, buttonClass, Rating } from "@/components/ui";
import { WishlistButton } from "@/components/wishlist-button";
import { formatPrice } from "@/lib/format";
import { toNumber } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata = { title: "Mes favoris" };

export default async function WishlistPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/wishlist");

  const items = await prisma.wishlistItem.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    include: { product: { include: { category: { select: { name: true } } } } },
  });

  const active = items.filter((i) => i.product.isActive);

  return (
    <StoreShell>
      <div className="mx-auto max-w-shell px-4 py-10 sm:px-6">
        <h1 className="text-h1">Mes favoris</h1>
        <p className="mt-2 text-body text-muted">
          {active.length > 0
            ? `${active.length} pièce${active.length > 1 ? "s" : ""} gardée${active.length > 1 ? "s" : ""} de côté pour plus tard.`
            : "Gardez les pièces qui vous plaisent d'un clic sur le cœur."}
        </p>

        <div className="mt-8">
          {active.length === 0 ? (
            <EmptyState
              icon={<Heart size={28} />}
              title="Aucun favori pour l'instant"
              description="Cliquez sur le cœur d'un produit pour le retrouver ici, même après avoir fermé votre navigateur."
              action={
                <Link href="/products" className={buttonClass("primary", "md")}>
                  Parcourir le catalogue
                </Link>
              }
            />
          ) : (
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {active.map(({ product }) => (
                <li
                  key={product.id}
                  className="flex gap-4 rounded-lg border border-line bg-surface p-3"
                >
                  <Link
                    href={`/products/${product.slug}`}
                    className="h-28 w-24 shrink-0 overflow-hidden rounded bg-sunk"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={`/api/product-image/${product.slug}`}
                      alt={product.title}
                      className="h-full w-full object-cover"
                    />
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <p className="text-[0.75rem] uppercase tracking-wide text-faint">
                      {product.category.name}
                    </p>
                    <Link
                      href={`/products/${product.slug}`}
                      className="font-medium leading-snug hover:text-brand"
                    >
                      {product.title}
                    </Link>
                    {product.ratingCount > 0 && (
                      <div className="mt-1">
                        <Rating
                          value={product.ratingAvg}
                          count={product.ratingCount}
                          size={12}
                        />
                      </div>
                    )}
                    <p className="mt-auto flex items-baseline gap-2 pt-2">
                      <span className="font-medium tabular">{formatPrice(toNumber(product.price))}</span>
                      {product.compareAtPrice && (
                        <span className="text-label text-faint line-through tabular">
                          {formatPrice(toNumber(product.compareAtPrice))}
                        </span>
                      )}
                    </p>
                    <div className="mt-2 scale-90 origin-left">
                      <WishlistButton
                        productId={product.id}
                        initialFavourited
                        signedIn
                        variant="full"
                      />
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </StoreShell>
  );
}
