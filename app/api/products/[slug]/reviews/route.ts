import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser, readJson, withAuth } from "@/lib/session";

export const dynamic = "force-dynamic";

const schema = z.object({
  rating: z.number().int().min(1).max(5),
  title: z.string().trim().max(80).optional(),
  body: z.string().trim().min(10, "Écrivez au moins une phrase.").max(2000),
});

export const POST = withAuth(
  async (req: Request, { params }: { params: { slug: string } }) => {
    const user = await requireUser();
    const parsed = schema.safeParse(await readJson(req));
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Avis invalide." },
        { status: 400 },
      );
    }

    const product = await prisma.product.findUnique({
      where: { slug: params.slug },
      select: { id: true },
    });
    if (!product) {
      return NextResponse.json({ error: "Produit introuvable." }, { status: 404 });
    }

    const existing = await prisma.review.findUnique({
      where: { productId_userId: { productId: product.id, userId: user.id } },
    });
    if (existing) {
      return NextResponse.json(
        { error: "Vous avez déjà laissé un avis sur cet article." },
        { status: 409 },
      );
    }

    await prisma.review.create({
      data: {
        productId: product.id,
        userId: user.id,
        rating: parsed.data.rating,
        title: parsed.data.title ?? null,
        body: parsed.data.body,
      },
    });

    // Keep the denormalised rating on the product in step with the reviews.
    const agg = await prisma.review.aggregate({
      where: { productId: product.id },
      _avg: { rating: true },
      _count: true,
    });
    await prisma.product.update({
      where: { id: product.id },
      data: { ratingAvg: agg._avg.rating ?? 0, ratingCount: agg._count },
    });

    return NextResponse.json({ ok: true }, { status: 201 });
  },
);
