import { prisma } from "@/lib/prisma";
import { resolveCart, getCartView } from "@/lib/cart";
import { getCurrentUser } from "@/lib/session";
import { computeTotals } from "@/lib/money";
import { cookies } from "next/headers";

/**
 * Shared cart lookups for the route handlers.
 *
 * Kept out of the route files themselves: a Route module may only export its
 * HTTP verbs, so helpers live here.
 */
export async function currentCart(create = false) {
  const user = await getCurrentUser();
  const anonId = cookies().get("cart_id")?.value ?? null;
  const cart = await resolveCart({ userId: user?.id ?? null, anonId, create });
  return { user, cart, anonId };
}

/** The cart as JSON, with totals computed by the one money module. */
export async function cartPayload(cartId: string) {
  const view = await getCartView(cartId);
  const cart = await prisma.cart.findUnique({ where: { id: cartId } });
  const code = cart?.discountCodeId
    ? await prisma.discountCode.findUnique({ where: { id: cart.discountCodeId } })
    : null;
  return { ...view, totals: computeTotals(view.items, code ?? null) };
}
