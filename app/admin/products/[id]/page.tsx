import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { ProductForm } from "@/components/admin/product-form";
import { toNumber } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function EditAdminProductPage({
  params,
}: {
  params: { id: string };
}) {
  const [product, categories] = await Promise.all([
    prisma.product.findUnique({
      where: { id: params.id },
      include: { variants: { orderBy: { label: "asc" } } },
    }),
    prisma.category.findMany({ orderBy: { sortOrder: "asc" }, select: { id: true, name: true } }),
  ]);

  if (!product) notFound();

  return (
    <ProductForm
      categories={categories}
      initial={{
        id: product.id,
        title: product.title,
        description: product.description,
        brand: product.brand ?? "",
        price: toNumber(product.price),
        compareAtPrice:
          product.compareAtPrice === null ? null : toNumber(product.compareAtPrice),
        stock: product.stock,
        categoryId: product.categoryId,
        materials: product.materials ?? "",
        isFeatured: product.isFeatured,
        isActive: product.isActive,
        variants: product.variants.map((v) => ({
          id: v.id,
          label: v.label,
          stock: v.stock,
          priceDelta: toNumber(v.priceDelta),
        })),
      }}
    />
  );
}
