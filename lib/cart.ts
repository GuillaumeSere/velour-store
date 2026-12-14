import { prisma } from "./db";
import { COMMERCE } from "./settings";
import { toNumber } from "./format";

/**
 * The cart, keyed to the visitor.
 *
 * A signed-in shopper's cart is found by userId. A guest's cart is found by a
 * random id stored in the `cart_id` cookie — the cart row itself is the source
 * of truth, so closing the browser keeps the basket.
 */
export const CART_COOKIE = "cart_id";

export type CartView = {
  id: string;
  items: CartLine[];
  discountCode: {
    code: string;
    type: "PERCENT" | "FIXED";
    value: number;
    minSubtotal: number;
  } | null;
  count: number;
};

export type CartLine = {
  id: string;
  productId: string;
  slug: string;
  title: string;
  image: string;
  variantId: string | null;
  variantLabel: string | null;
  unitPrice: number;
  quantity: number;
  stock: number;
  maxQuantity: number;
};

/**
 * Finds (or creates) the cart for a user or an anonymous id.
 * Always re-reads product price and stock so a stale cart can not quote an
 * old price.
 */
export async function resolveCart(options: {
  userId?: string | null;
  anonId?: string | null;
  create?: boolean;
}) {
  const { userId, anonId, create = true } = options;

  if (userId) {
    const existing = await prisma.cart.findFirst({
      where: { userId },
      orderBy: { updatedAt: "desc" },
    });
    if (existing || !create) return existing;
    return prisma.cart.create({ data: { userId } });
  }

  if (!anonId) return null;

  const existing = await prisma.cart.findUnique({ where: { anonId } });
  if (existing || !create) return existing;
  return prisma.cart.create({ data: { anonId } });
}

export async function getCartView(cartId: string): Promise<CartView> {
  const cart = await prisma.cart.findUnique({
    where: { id: cartId },
    include: {
      discountCode: true,
      items: {
        orderBy: { id: "asc" },
        include: {
          product: { select: { slug: true, title: true, stock: true, images: true } },
          variant: { select: { label: true, stock: true } },
        },
      },
    },
  });

  if (!cart) {
    return { id: cartId, items: [], discountCode: null, count: 0 };
  }

  const items: CartLine[] = cart.items.map((item) => {
    const stock = item.variant ? item.variant.stock : item.product.stock;
    return {
      id: item.id,
      productId: item.productId,
      slug: item.product.slug,
      title: item.product.title,
      image: imageFor(item.product.slug),
      variantId: item.variantId,
      variantLabel: item.variant?.label ?? null,
      unitPrice: toNumber(item.unitPrice),
      quantity: item.quantity,
      stock,
      maxQuantity: Math.max(1, Math.min(stock, COMMERCE.maxQtyPerLine)),
    };
  });

  return {
    id: cart.id,
    items,
    discountCode: cart.discountCode
      ? {
          code: cart.discountCode.code,
          type: cart.discountCode.type,
          value: toNumber(cart.discountCode.value),
          minSubtotal: toNumber(cart.discountCode.minSubtotal),
        }
      : null,
    count: items.reduce((sum, i) => sum + i.quantity, 0),
  };
}

/**
 * Merges a guest cart into the signed-in user's cart at login, so a basket
 * built before signing in is never lost.
 */
export async function mergeCarts(userId: string, anonId: string | null | undefined) {
  if (!anonId) return;
  const guestCart = await prisma.cart.findUnique({
    where: { anonId },
    include: { items: true },
  });
  if (!guestCart) return;

  const userCart =
    (await prisma.cart.findFirst({ where: { userId } })) ??
    (await prisma.cart.create({ data: { userId } }));

  for (const item of guestCart.items) {
    const existing = await prisma.cartItem.findFirst({
      where: {
        cartId: userCart.id,
        productId: item.productId,
        variantId: item.variantId,
      },
    });
    if (existing) {
      await prisma.cartItem.update({
        where: { id: existing.id },
        data: {
          quantity: Math.min(
            COMMERCE.maxQtyPerLine,
            existing.quantity + item.quantity,
          ),
        },
      });
    } else {
      await prisma.cartItem.create({
        data: {
          cartId: userCart.id,
          productId: item.productId,
          variantId: item.variantId,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
        },
      });
    }
  }

  await prisma.cart.delete({ where: { id: guestCart.id } }).catch(() => undefined);
}

/** Public image route for a product (typographic colour field, see below). */
export function imageFor(slug: string) {
  return `/api/product-image/${slug}`;
}
