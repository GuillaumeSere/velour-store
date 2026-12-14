import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { computeTotals } from "@/lib/money";
import { cartPayload, currentCart } from "@/lib/cart-api";

export const dynamic = "force-dynamic";

/**
 * The cart belongs to the caller by construction, not by anything they send.
 *
 * `currentCart()` resolves it from the session when signed in, otherwise from
 * the httpOnly `cart_id` cookie set by this app. No cart id is ever accepted
 * from the request body or the URL, so a caller can only ever reach their own
 * cart and no login is required to shop.
 */
export async function GET() {
  const { cart } = await currentCart(false);
  if (!cart) {
    return NextResponse.json({ count: 0, items: [], totals: computeTotals([]) });
  }
  return NextResponse.json(await cartPayload(cart.id));
}

/**
 * public: emptying a basket needs no account — the cart is identified by the
 * signed-in user's session or by the httpOnly cart_id cookie the browser holds.
 * The id comes from that cookie only, never from the request, so this cannot
 * touch anyone else's cart.
 */
export async function DELETE() {
  const { user, cart, anonId } = await currentCart(false);

  // Belt and braces: only ever act on a cart that is provably the caller's.
  const owned =
    cart &&
    ((user && cart.userId === user.id) || (!user && !cart.userId && cart.anonId && cart.anonId === anonId));

  if (!owned) {
    return NextResponse.json({ ok: true, count: 0, items: [] });
  }

  await prisma.cartItem.deleteMany({ where: { cartId: cart.id } });
  await prisma.cart.update({
    where: { id: cart.id },
    data: { discountCodeId: null },
  });

  return NextResponse.json({ ok: true, count: 0, items: [] });
}
