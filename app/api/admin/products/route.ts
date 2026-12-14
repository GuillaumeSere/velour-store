import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin, readJson, withAuth } from "@/lib/session";

export const dynamic = "force-dynamic";

const productSchema = z.object({
  title: z.string().trim().min(3, "Titre trop court.").max(120),
  description: z.string().trim().min(20, "La description doit faire au moins 20 caractères."),
  brand: z.string().trim().max(60).optional().nullable(),
  price: z.number().min(0.5, "Le prix doit être positif."),
  compareAtPrice: z.number().min(0).optional().nullable(),
  stock: z.number().int().min(0),
  categoryId: z.string().min(1, "Choisissez un rayon."),
  materials: z.string().trim().max(120).optional().nullable(),
  isFeatured: z.boolean().optional().default(false),
  isActive: z.boolean().optional().default(true),
  variants: z
    .array(
      z.object({
        label: z.string().trim().min(1),
        stock: z.number().int().min(0),
        priceDelta: z.number().optional().default(0),
      }),
    )
    .optional(),
});

function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

/** Paginated product list for the admin table. */
export const GET = withAuth(async (req: Request) => {
  await requireAdmin();
  const url = new URL(req.url);
  const q = url.searchParams.get("q") ?? undefined;
  const page = Math.max(1, Number(url.searchParams.get("page") ?? 1));

  const where = q
    ? {
        OR: [
          { title: { contains: q, mode: "insensitive" as const } },
          { brand: { contains: q, mode: "insensitive" as const } },
        ],
      }
    : {};

  const [items, total] = await Promise.all([
    prisma.product.findMany({
      where,
      include: { category: { select: { name: true } }, _count: { select: { variants: true } } },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * 20,
      take: 20,
    }),
    prisma.product.count({ where }),
  ]);

  return NextResponse.json({
    items: items.map((p) => ({ ...p, price: Number(p.price), compareAtPrice: p.compareAtPrice ? Number(p.compareAtPrice) : null })),
    total,
    page,
  });
});

export const POST = withAuth(async (req: Request) => {
  await requireAdmin();
  const parsed = productSchema.safeParse(await readJson(req));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Produit invalide." },
      { status: 400 },
    );
  }

  const category = await prisma.category.findUnique({
    where: { id: parsed.data.categoryId },
  });
  if (!category) {
    return NextResponse.json({ error: "Rayon introuvable." }, { status: 400 });
  }

  const base = slugify(parsed.data.title);
  let slug = base;
  let attempt = 0;
  while (await prisma.product.findUnique({ where: { slug } })) {
    attempt += 1;
    slug = `${base}-${attempt + 1}`;
  }

  const stock = parsed.data.variants
    ? parsed.data.variants.reduce((sum, v) => sum + v.stock, 0)
    : parsed.data.stock;

  const product = await prisma.product.create({
    data: {
      title: parsed.data.title,
      slug,
      description: parsed.data.description,
      brand: parsed.data.brand || null,
      price: parsed.data.price,
      compareAtPrice: parsed.data.compareAtPrice ?? null,
      stock,
      categoryId: parsed.data.categoryId,
      materials: parsed.data.materials || null,
      isFeatured: parsed.data.isFeatured ?? false,
      isActive: parsed.data.isActive ?? true,
      variants: parsed.data.variants?.length
        ? {
            create: parsed.data.variants.map((v, i) => ({
              label: v.label,
              stock: v.stock,
              priceDelta: v.priceDelta ?? 0,
              sku: `${slug.slice(0, 10).toUpperCase()}-V${i + 1}`,
            })),
          }
        : undefined,
    },
  });

  return NextResponse.json({ product: { id: product.id, slug: product.slug } }, { status: 201 });
});
