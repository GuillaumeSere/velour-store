import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { resolveCart } from "@/lib/cart";
import { getCurrentUser } from "@/lib/session";
import { cookies } from "next/headers";
import { COMMERCE } from "@/lib/settings";

export const dynamic = "force-dynamic";

const patchSchema = z.object({
  quantity: z.number().int().min(1).max(COMMERCE.maxQtyPerLine),
});

/** Update a line's quantity, refused if the stock no longer covers it. */
export async function PATCH(
  req: Request,
  { params }: { params: { itemId: string } },
) {
  const parsed = patchSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ error: "Quantité invalide." }, { status: 400 });
  }

  const owned = await ownedItem(params.itemId);
  if (!owned) {
    return NextResponse.json({ error: "Article introuvable." }, { status: 404 });
  }

  const available = owned.variant ? owned.variant.stock : owned.product.stock;
  if (parsed.data.quantity > available) {
    return NextResponse.json(
      {
        error: `Il ne reste que ${available} exemplaire${available > 1 ? "s" : ""} de cet article.`,
      },
      { status: 409 },
    );
  }

  await prisma.cartItem.update({
    where: { id: owned.id },
    data: { quantity: parsed.data.quantity },
  });

  return NextResponse.json({ ok: true });
}

export async function DELETE(
  _req: Request,
  { params }: { params: { itemId: string } },
) {
  const owned = await ownedItem(params.itemId);
  if (!owned) {
    return NextResponse.json({ error: "Article introuvable." }, { status: 404 });
  }
  await prisma.cartItem.delete({ where: { id: owned.id } });
  return NextResponse.json({ ok: true });
}

/**
 * Fetches the line ONLY if it sits in the caller's own cart — an id from the
 * URL is never trusted on its own.
 */
async function ownedItem(itemId: string) {
  const user = await getCurrentUser();
  const anonId = cookies().get("cart_id")?.value ?? null;
  const cart = await resolveCart({ userId: user?.id ?? null, anonId, create: false });
  if (!cart) return null;

  const item = await prisma.cartItem.findUnique({
    where: { id: itemId },
    include: {
      product: { select: { stock: true } },
      variant: { select: { stock: true } },
    },
  });
  if (!item || item.cartId !== cart.id) return null;
  return item;
}
