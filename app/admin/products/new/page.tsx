import { prisma } from "@/lib/prisma";
import { ProductForm } from "@/components/admin/product-form";

export const dynamic = "force-dynamic";
export const metadata = { title: "Nouveau produit · Administration" };

export default async function NewAdminProductPage() {
  const categories = await prisma.category.findMany({
    orderBy: { sortOrder: "asc" },
    select: { id: true, name: true },
  });

  if (categories.length === 0) {
    return (
      <div className="max-w-md">
        <h1 className="text-h2">Aucun rayon</h1>
        <p className="mt-2 text-body text-muted">
          Créez d&apos;abord un rayon : un produit doit y être rattaché.
        </p>
      </div>
    );
  }

  return (
    <ProductForm
      categories={categories}
      initial={{
        title: "",
        description: "",
        brand: "",
        price: 0,
        compareAtPrice: null,
        stock: 0,
        categoryId: categories[0].id,
        materials: "",
        isFeatured: false,
        isActive: true,
        variants: [],
      }}
    />
  );
}
