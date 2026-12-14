import { AdminOrdersTable } from "@/components/admin/orders-table";

export const dynamic = "force-dynamic";
export const metadata = { title: "Commandes · Administration" };

export default function AdminOrdersPage() {
  return <AdminOrdersTable />;
}
