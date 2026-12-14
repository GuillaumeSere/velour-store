import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin, readJson, withAuth } from "@/lib/session";

export const dynamic = "force-dynamic";

const schema = z.object({
  name: z.string().trim().min(2, "Nom trop court.").max(60),
  description: z.string().trim().max(200).optional().nullable(),
  sortOrder: z.number().int().optional().default(0),
});

function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export const GET = withAuth(async () => {
  await requireAdmin();
  const categories = await prisma.category.findMany({
    orderBy: { sortOrder: "asc" },
    include: { _count: { select: { products: true } } },
  });
  return NextResponse.json({ categories });
});

export const POST = withAuth(async (req: Request) => {
  await requireAdmin();
  const parsed = schema.safeParse(await readJson(req));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Rayon invalide." },
      { status: 400 },
    );
  }

  const base = slugify(parsed.data.name);
  let slug = base;
  let attempt = 0;
  while (await prisma.category.findUnique({ where: { slug } })) {
    attempt += 1;
    slug = `${base}-${attempt + 1}`;
  }

  const category = await prisma.category.create({
    data: {
      name: parsed.data.name,
      slug,
      description: parsed.data.description || null,
      sortOrder: parsed.data.sortOrder ?? 0,
    },
  });
  return NextResponse.json({ category }, { status: 201 });
});

const patchSchema = schema.partial().extend({ id: z.string().min(1) });

export const PATCH = withAuth(async (req: Request) => {
  await requireAdmin();
  const parsed = patchSchema.safeParse(await readJson(req));
  if (!parsed.success) {
    return NextResponse.json({ error: "Rayon invalide." }, { status: 400 });
  }
  const { id, ...fields } = parsed.data;
  const updated = await prisma.category.update({ where: { id }, data: fields });
  return NextResponse.json({ category: updated });
});

export const DELETE = withAuth(async (req: Request) => {
  await requireAdmin();
  const url = new URL(req.url);
  const id = url.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Identifiant manquant." }, { status: 400 });

  const products = await prisma.product.count({ where: { categoryId: id } });
  if (products > 0) {
    return NextResponse.json(
      {
        error: `Ce rayon contient encore ${products} produit${products > 1 ? "s" : ""}. Déplacez-les avant de le supprimer.`,
      },
      { status: 409 },
    );
  }

  await prisma.category.delete({ where: { id } });
  return NextResponse.json({ ok: true });
});
