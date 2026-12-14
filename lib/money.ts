import { COMMERCE } from "./settings";
import { toNumber } from "./format";
import type { DiscountCode } from "@prisma/client";

/**
 * The money rules, in ONE place.
 *
 * Every screen that shows a subtotal, a shipping fee, a discount or a total
 * calls these functions over the stored rows — never a copy kept alongside.
 * The server recomputes with the same code at checkout, so a client can not
 * talk the total down.
 */

export type PricedLine = {
  unitPrice: number;
  quantity: number;
};

export function computeSubtotal(lines: PricedLine[]): number {
  return round2(lines.reduce((sum, l) => sum + l.unitPrice * l.quantity, 0));
}

export function discountAmountFor(
  code: Pick<DiscountCode, "type" | "value" | "minSubtotal"> | null | undefined,
  subtotal: number,
): number {
  if (!code) return 0;
  if (subtotal < toNumber(code.minSubtotal)) return 0;
  const raw =
    code.type === "PERCENT"
      ? subtotal * (toNumber(code.value) / 100)
      : toNumber(code.value);
  return round2(Math.min(raw, subtotal));
}

export function shippingFor(netSubtotal: number): number {
  if (netSubtotal <= 0) return 0;
  return netSubtotal >= COMMERCE.freeShippingThreshold ? 0 : COMMERCE.shippingFlat;
}

/**
 * Prices include French VAT, so the tax line is the VAT contained in the
 * total — it is informational and never added on top.
 */
export function taxIncludedIn(total: number): number {
  return round2(total - total / (1 + COMMERCE.taxRate));
}

export type OrderTotals = {
  subtotal: number;
  discountTotal: number;
  shippingTotal: number;
  total: number;
  taxTotal: number;
  freeShippingRemaining: number;
};

export function computeTotals(
  lines: PricedLine[],
  code?: Pick<DiscountCode, "type" | "value" | "minSubtotal"> | null,
): OrderTotals {
  const subtotal = computeSubtotal(lines);
  const discountTotal = discountAmountFor(code, subtotal);
  const net = round2(subtotal - discountTotal);
  const shippingTotal = shippingFor(net);
  const total = round2(net + shippingTotal);
  return {
    subtotal,
    discountTotal,
    shippingTotal,
    total,
    taxTotal: taxIncludedIn(total),
    freeShippingRemaining: Math.max(
      0,
      round2(COMMERCE.freeShippingThreshold - net),
    ),
  };
}

/** Why a code can not be applied right now, or null when it is valid. */
export function discountRejectionReason(
  code: DiscountCode | null,
  subtotal: number,
  now = new Date(),
): string | null {
  if (!code) return "Ce code n'existe pas.";
  if (!code.isActive) return "Ce code n'est plus actif.";
  if (code.startsAt && code.startsAt > now) return "Ce code n'est pas encore valable.";
  if (code.expiresAt && code.expiresAt < now) return "Ce code a expiré.";
  if (code.maxUses !== null && code.usedCount >= code.maxUses)
    return "Ce code a atteint sa limite d'utilisation.";
  if (subtotal < toNumber(code.minSubtotal))
    return `Ce code demande un minimum de ${toNumber(code.minSubtotal).toFixed(2)} € d'achat.`;
  return null;
}

export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}
