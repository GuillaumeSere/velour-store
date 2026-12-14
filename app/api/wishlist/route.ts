import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser, readJson, withAuth } from "@/lib/session";
import { toNumber } from "@/lib/format";

export const dynamic = "force-dynamic";

export const GET = withAuth(async () => {
  const user = await requireUser();
  const items = await prisma.wishlistItem.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    include: {
      product: { include: { category: { select: { name: true, slug: true } } } },
    },
  });

  return NextResponse.json({
    items: items
      .filter((item) => item.product.isActive)
      .map((item) => ({
        id: item.id,
        productId: item.productId,
        title: item.product.title,
        slug: item.product.slug,
        price: toNumber(item.product.price),
        compareAtPrice:
          item.product.compareAtPrice === null ? null : toNumber(item.product.compareAtPrice),
        stock: item.product.stock,
        ratingAvg: item.product.ratingAvg,
        ratingCount: item.product.ratingCount,
        category: item.product.category,
      })),
  });
});

const schema = z.object({ productId: z.string().min(1) });

/** Toggles: adds when absent, removes when present. One membership per user. */
export const POST = withAuth(async (req: Request) => {
  const user = await requireUser();
  const parsed = schema.safeParse(await readJson(req));
  if (!parsed.success) {
    return NextResponse.json({ error: "Produit invalide." }, { status: 400 });
  }

  const product = await prisma.product.findUnique({
    where: { id: parsed.data.productId },
    select: { id: true },
  });
  if (!product) {
    return NextResponse.json({ error: "Produit introuvable." }, { status: 404 });
  }

  const existing = await prisma.wishlistItem.findUnique({
    where: { userId_productId: { userId: user.id, productId: product.id } },
  });

  if (existing) {
    await prisma.wishlistItem.delete({ where: { id: existing.id } });
    return NextResponse.json({ favourited: false });
  }

  await prisma.wishlistItem.create({
    data: { userId: user.id, productId: product.id },
  });
  return NextResponse.json({ favourited: true });
});

/** The ids the current shopper has favourited, for the heart buttons. */
export const HEAD = withAuth(async () => {
  await requireUser();
  return new Response(null, { status: 204 });
});
