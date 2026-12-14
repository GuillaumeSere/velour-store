import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { resolveCart } from "@/lib/cart";
import { cookies } from "next/headers";
import { CartProvider } from "./cart-provider";
import { SiteHeader } from "./site-header";
import { SiteFooter } from "./site-footer";
import { CART_COOKIE } from "@/lib/cart";

/**
 * The storefront shell.
 *
 * Rendered by a layout so the header's cart badge and account menu are correct
 * on first paint — no flash of "0 articles" before a fetch resolves.
 */
export async function StoreShell({ children }: { children: React.ReactNode }) {
  const [user, categories] = await Promise.all([
    getCurrentUser(),
    prisma.category.findMany({ orderBy: { sortOrder: "asc" }, select: { name: true, slug: true } }),
  ]);

  const anonId = cookies().get(CART_COOKIE)?.value ?? null;
  const cart = await resolveCart({ userId: user?.id ?? null, anonId, create: false });
  const count = cart
    ? await prisma.cartItem
        .aggregate({ where: { cartId: cart.id }, _sum: { quantity: true } })
        .then((r) => r._sum.quantity ?? 0)
    : 0;

  return (
    <CartProvider initialCount={count}>
      <div className="flex min-h-screen flex-col">
        <SiteHeader
          user={user ? { id: user.id, name: user.name, email: user.email, role: user.role } : null}
          categories={categories}
        />
        <main className="flex-1">{children}</main>
        <SiteFooter categories={categories} />
      </div>
    </CartProvider>
  );
}
