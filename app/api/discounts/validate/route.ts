import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { resolveCart, getCartView } from "@/lib/cart";
import { getCurrentUser } from "@/lib/session";
import { cookies } from "next/headers";
import { computeTotals, discountRejectionReason } from "@/lib/money";

export const dynamic = "force-dynamic";

const schema = z.object({
  code: z.string().trim().min(2).max(40).nullable(),
});

/**
 * Applies or removes a discount code and returns the real recalculated totals,
 * so the cart screen never works the discount out for itself.
 */
export async function POST(req: Request) {
  const parsed = schema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ error: "Code invalide." }, { status: 400 });
  }

  const user = await getCurrentUser();
  const anonId = cookies().get("cart_id")?.value ?? null;
  const cart = await resolveCart({ userId: user?.id ?? null, anonId, create: false });
  if (!cart) {
    return NextResponse.json({ error: "Votre panier est vide." }, { status: 409 });
  }

  const view = await getCartView(cart.id);
  const subtotal = view.items.reduce((s, i) => s + i.unitPrice * i.quantity, 0);

  if (parsed.data.code === null || parsed.data.code === "") {
    await prisma.cart.update({ where: { id: cart.id }, data: { discountCodeId: null } });
    return NextResponse.json({
      ok: true,
      discountCode: null,
      totals: computeTotals(view.items, null),
    });
  }

  const code = await prisma.discountCode.findUnique({
    where: { code: parsed.data.code.toUpperCase() },
  });

  const reason = discountRejectionReason(code, subtotal);
  if (reason) {
    return NextResponse.json({ error: reason }, { status: code ? 409 : 404 });
  }

  await prisma.cart.update({
    where: { id: cart.id },
    data: { discountCodeId: code!.id },
  });

  return NextResponse.json({
    ok: true,
    discountCode: {
      code: code!.code,
      type: code!.type,
      value: Number(code!.value),
      minSubtotal: Number(code!.minSubtotal),
    },
    totals: computeTotals(view.items, code),
  });
}
