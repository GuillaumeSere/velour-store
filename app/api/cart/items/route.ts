import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { randomUUID } from "crypto";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { resolveCart } from "@/lib/cart";
import { getCurrentUser } from "@/lib/session";
import { COMMERCE } from "@/lib/settings";
import { toNumber } from "@/lib/format";

export const dynamic = "force-dynamic";

const schema = z.object({
  productId: z.string().min(1),
  variantId: z.string().min(1).nullable().optional(),
  quantity: z.number().int().min(1).max(COMMERCE.maxQtyPerLine).default(1),
});

/**
 * Add to cart.
 *
 * Price and stock are read from the database, never taken from the request —
 * the client can add a quantity, it can not set a price.
 */
export async function POST(req: Request) {
  const parsed = schema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Requête invalide." },
      { status: 400 },
    );
  }
  const { productId, variantId, quantity } = parsed.data;

  const product = await prisma.product.findUnique({
    where: { id: productId },
    include: { variants: true },
  });
  if (!product || !product.isActive) {
    return NextResponse.json({ error: "Ce produit n'est plus disponible." }, { status: 404 });
  }

  const variant = variantId
    ? product.variants.find((v) => v.id === variantId)
    : undefined;
  if (variantId && !variant) {
    return NextResponse.json({ error: "Cette déclinaison n'existe pas." }, { status: 400 });
  }

  const available = variant ? variant.stock : product.stock;
  if (available <= 0) {
    return NextResponse.json(
      { error: "Cet article est épuisé pour le moment." },
      { status: 409 },
    );
  }

  const user = await getCurrentUser();
  const cookieStore = cookies();
  let anonId = cookieStore.get("cart_id")?.value ?? null;
  const settingCookie = !user && !anonId;
  if (settingCookie) anonId = randomUUID();

  const cart = await resolveCart({ userId: user?.id ?? null, anonId, create: true });
  if (!cart) {
    return NextResponse.json({ error: "Panier indisponible." }, { status: 500 });
  }

  const unitPrice = toNumber(product.price) + (variant ? toNumber(variant.priceDelta) : 0);

  // A cart is unique per (cart, product, variant); find the existing line first
  // because Prisma's compound unique treats a NULL variantId as always distinct.
  const existing = await prisma.cartItem.findFirst({
    where: { cartId: cart.id, productId, variantId: variantId ?? null },
  });

  const requested = (existing?.quantity ?? 0) + quantity;
  const capped = Math.min(requested, available, COMMERCE.maxQtyPerLine);

  if (existing) {
    await prisma.cartItem.update({
      where: { id: existing.id },
      data: { quantity: capped, unitPrice },
    });
  } else {
    await prisma.cartItem.create({
      data: {
        cartId: cart.id,
        productId,
        variantId: variantId ?? null,
        quantity: capped,
        unitPrice,
      },
    });
  }

  const count = await prisma.cartItem
    .aggregate({ where: { cartId: cart.id }, _sum: { quantity: true } })
    .then((r) => r._sum.quantity ?? 0);

  const limited = requested > capped;
  const res = NextResponse.json({
    ok: true,
    count,
    limited,
    message: limited
      ? `Quantité ajustée : il reste ${capped} exemplaire${capped > 1 ? "s" : ""}.`
      : "Article ajouté au panier.",
  });

  if (settingCookie && anonId) {
    res.cookies.set("cart_id", anonId, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
  }
  return res;
}
