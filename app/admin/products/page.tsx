import { AdminProductsTable } from "@/components/admin/products-table";

export const dynamic = "force-dynamic";
export const metadata = { title: "Produits · Administration" };

export default function AdminProductsPage() {
  return <AdminProductsTable />;
}
