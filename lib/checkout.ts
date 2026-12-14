import { prisma } from "./db";
import { computeTotals, discountRejectionReason } from "./money";
import { toNumber } from "./format";
import { chargeCard, type CardInput } from "./payments";
import { COMMERCE } from "./settings";

/**
 * Placing an order.
 *
 * Everything that must not half-happen is inside ONE transaction: stock is
 * decremented (guarded, so two simultaneous buyers can not oversell), the order
 * and its first timeline event are written, the discount usage is counted and
 * the cart is emptied. The card charge and the email happen outside it, because
 * neither can be rolled back by a database.
 *
 * Prices are re-read from the database here. A total sent by the browser is
 * never trusted.
 */

export type CheckoutInput = {
  userId: string;
  cartId: string;
  email: string;
  address: {
    fullName: string;
    line1: string;
    line2?: string | null;
    city: string;
    postalCode: string;
    country?: string;
    phone: string;
  };
  card: CardInput;
};

export type CheckoutResult =
  | { ok: true; orderNumber: string; orderId: string; total: number; email: string }
  | { ok: false; status: number; error: string };

export async function placeOrder(input: CheckoutInput): Promise<CheckoutResult> {
  return placeOrderUnsafe(input);
}

async function placeOrderUnsafe(input: CheckoutInput): Promise<CheckoutResult> {
  const cart = await prisma.cart.findUnique({
    where: { id: input.cartId },
    include: {
      discountCode: true,
      items: {
        include: {
          product: { select: { id: true, title: true, slug: true, price: true, stock: true, isActive: true } },
          variant: { select: { id: true, label: true, stock: true, priceDelta: true } },
        },
      },
    },
  });

  if (!cart) return { ok: false, status: 409, error: "Votre panier est vide." };
  if (cart.userId !== input.userId)
    return { ok: false, status: 403, error: "Ce panier ne vous appartient pas." };
  if (cart.items.length === 0)
    return { ok: false, status: 409, error: "Votre panier est vide." };

  // ---- re-price every line from the database -------------------------------
  const pricedLines: { unitPrice: number; quantity: number }[] = [];
  for (const item of cart.items) {
    if (!item.product.isActive) {
      return {
        ok: false,
        status: 409,
        error: `« ${item.product.title} » n'est plus disponible. Retirez-le de votre panier.`,
      };
    }
    const unitPrice =
      toNumber(item.product.price) + (item.variant ? toNumber(item.variant.priceDelta) : 0);
    pricedLines.push({ unitPrice, quantity: item.quantity });
  }

  const code = cart.discountCode;
  if (code) {
    const reason = discountRejectionReason(code, pricedLines.reduce((s, l) => s + l.unitPrice * l.quantity, 0));
    if (reason) return { ok: false, status: 409, error: reason };
  }

  const totals = computeTotals(pricedLines, code);

  const payment = await chargeCard(input.card, totals.total);
  if (!payment.ok) return { ok: false, status: 402, error: payment.error };

  // ---- the atomic part -----------------------------------------------------
  try {
    const order = await prisma.$transaction(async (tx) => {
      // Guarded stock decrement: the where clause makes a second concurrent
      // buyer fail here rather than oversell.
      for (const item of cart.items) {
        if (item.variantId) {
          const updated = await tx.productVariant.updateMany({
            where: { id: item.variantId, stock: { gte: item.quantity } },
            data: { stock: { decrement: item.quantity } },
          });
          if (updated.count === 0) {
            throw new StockError(
              `« ${item.product.title} » n'a plus assez de stock dans cette déclinaison.`,
            );
          }
        }
        const updated = await tx.product.updateMany({
          where: { id: item.productId, stock: { gte: item.quantity } },
          data: { stock: { decrement: item.quantity } },
        });
        if (updated.count === 0) {
          throw new StockError(`« ${item.product.title} » n'a plus assez de stock.`);
        }
      }

      if (code) {
        await tx.discountCode.update({
          where: { id: code.id },
          data: { usedCount: { increment: 1 } },
        });
      }

      const orderNumber = await nextOrderNumber(tx);

      const created = await tx.order.create({
        data: {
          orderNumber,
          userId: input.userId,
          email: input.email,
          status: "PAID",
          subtotal: totals.subtotal,
          discountTotal: totals.discountTotal,
          shippingTotal: totals.shippingTotal,
          taxTotal: totals.taxTotal,
          total: totals.total,
          discountCodeId: code?.id ?? null,
          shippingAddress: {
            fullName: input.address.fullName,
            line1: input.address.line1,
            line2: input.address.line2 ?? null,
            city: input.address.city,
            postalCode: input.address.postalCode,
            country: input.address.country ?? "France",
            phone: input.address.phone,
          },
          paymentRef: `${payment.reference}·${payment.last4}`,
          items: {
            create: cart.items.map((item) => ({
              productId: item.productId,
              title: item.product.title,
              slug: item.product.slug,
              imageUrl: `/api/product-image/${item.product.slug}`,
              variantLabel: item.variant?.label ?? null,
              unitPrice:
                toNumber(item.product.price) +
                (item.variant ? toNumber(item.variant.priceDelta) : 0),
              quantity: item.quantity,
            })),
          },
          events: {
            create: [
              { status: "PENDING", message: "Commande reçue" },
              { status: "PAID", message: "Paiement confirmé" },
            ],
          },
        },
      });

      await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
      await tx.cart.update({
        where: { id: cart.id },
        data: { discountCodeId: null },
      });

      await tx.notification.create({
        data: {
          userId: input.userId,
          type: "order",
          title: `Commande ${orderNumber} confirmée`,
          body: `Votre paiement de ${totals.total.toFixed(2).replace(".", ",")} € est confirmé. Nous préparons votre colis.`,
          orderId: created.id,
        },
      });

      return created;
    });

    return {
      ok: true,
      orderId: order.id,
      orderNumber: order.orderNumber,
      total: totals.total,
      email: order.email,
    };
  } catch (error) {
    if (error instanceof StockError) {
      return { ok: false, status: 409, error: error.message };
    }
    if (isPrismaWriteConflict(error)) {
      return {
        ok: false,
        status: 409,
        error: "Une autre commande vient de passer. Vérifiez votre panier et réessayez.",
      };
    }
    console.error("[checkout] transaction failed:", error);
    return {
      ok: false,
      status: 500,
      error: "La commande n'a pas pu être enregistrée. Aucun montant n'a été débité.",
    };
  }
}

class StockError extends Error {}

function isPrismaWriteConflict(error: unknown) {
  const code = (error as { code?: string })?.code;
  return code === "P2034" || code === "P2002";
}

/** VLR-YYMM-XXXX, sequential per month, never sequential overall. */
async function nextOrderNumber(tx: Parameters<Parameters<typeof prisma.$transaction>[0]>[0]) {
  const now = new Date();
  const stamp = `${String(now.getFullYear()).slice(2)}${String(now.getMonth() + 1).padStart(2, "0")}`;
  const count = await tx.order.count();
  const suffix = String(count + 1).padStart(4, "0");
  let candidate = `VLR-${stamp}-${suffix}`;
  let attempt = 0;
  while (await tx.order.findUnique({ where: { orderNumber: candidate } })) {
    attempt += 1;
    candidate = `VLR-${stamp}-${String(count + 1 + attempt).padStart(4, "0")}`;
  }
  return candidate;
}

export { COMMERCE };
