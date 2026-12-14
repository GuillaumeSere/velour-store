import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin, readJson, withAuth } from "@/lib/session";

export const dynamic = "force-dynamic";

const patchSchema = z.object({
  title: z.string().trim().min(3).max(120).optional(),
  description: z.string().trim().min(20).optional(),
  brand: z.string().trim().max(60).nullable().optional(),
  price: z.number().min(0.5).optional(),
  compareAtPrice: z.number().min(0).nullable().optional(),
  stock: z.number().int().min(0).optional(),
  categoryId: z.string().min(1).optional(),
  materials: z.string().trim().max(120).nullable().optional(),
  isFeatured: z.boolean().optional(),
  isActive: z.boolean().optional(),
  variants: z
    .array(
      z.object({
        id: z.string().optional(),
        label: z.string().trim().min(1),
        stock: z.number().int().min(0),
        priceDelta: z.number().optional().default(0),
      }),
    )
    .optional(),
});

export const PATCH = withAuth(
  async (req: Request, { params }: { params: { id: string } }) => {
    await requireAdmin();
    const parsed = patchSchema.safeParse(await readJson(req));
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Produit invalide." },
        { status: 400 },
      );
    }

    const existing = await prisma.product.findUnique({ where: { id: params.id } });
    if (!existing) {
      return NextResponse.json({ error: "Produit introuvable." }, { status: 404 });
    }

    const { variants, ...fields } = parsed.data;

    // When variants are supplied they carry the stock; the product total follows.
    const stock = variants
      ? variants.reduce((sum, v) => sum + v.stock, 0)
      : fields.stock;

    await prisma.$transaction(async (tx) => {
      await tx.product.update({
        where: { id: params.id },
        data: { ...fields, ...(stock !== undefined ? { stock } : {}) },
      });

      if (variants) {
        const keepIds = variants.map((v) => v.id).filter(Boolean) as string[];
        await tx.productVariant.deleteMany({
          where: { productId: params.id, id: { notIn: keepIds.length ? keepIds : ["__none__"] } },
        });
        for (const v of variants) {
          if (v.id) {
            await tx.productVariant.update({
              where: { id: v.id },
              data: { label: v.label, stock: v.stock, priceDelta: v.priceDelta ?? 0 },
            });
          } else {
            await tx.productVariant.create({
              data: {
                productId: params.id,
                label: v.label,
                stock: v.stock,
                priceDelta: v.priceDelta ?? 0,
              },
            });
          }
        }
      }
    });

    return NextResponse.json({ ok: true });
  },
);

export const DELETE = withAuth(
  async (_req: Request, { params }: { params: { id: string } }) => {
    await requireAdmin();
    const product = await prisma.product.findUnique({ where: { id: params.id } });
    if (!product) {
      return NextResponse.json({ error: "Produit introuvable." }, { status: 404 });
    }

    // An ordered product is kept (its order items reference it); it is hidden
    // from the storefront instead of being deleted out from under history.
    const ordered = await prisma.orderItem.count({ where: { productId: params.id } });
    if (ordered > 0) {
      await prisma.product.update({
        where: { id: params.id },
        data: { isActive: false },
      });
      return NextResponse.json({
        ok: true,
        archived: true,
        message: "Ce produit figure dans des commandes : il a été retiré de la vente.",
      });
    }

    await prisma.product.delete({ where: { id: params.id } });
    return NextResponse.json({ ok: true, archived: false });
  },
);
