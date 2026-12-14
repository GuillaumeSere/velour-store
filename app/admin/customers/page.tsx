import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { buttonClass } from "@/components/ui";
import { formatPrice, formatDate, toNumber } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata = { title: "Clients · Administration" };

export default async function AdminCustomersPage() {
  const customers = await prisma.user.findMany({
    where: { role: "CUSTOMER" },
    orderBy: { createdAt: "desc" },
    take: 100,
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      createdAt: true,
      _count: { select: { orders: true } },
      orders: {
        where: { status: { in: ["PAID", "PROCESSING", "SHIPPED", "DELIVERED"] } },
        select: { total: true },
      },
    },
  });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-h2">Clients</h1>
        <p className="mt-1 text-label text-muted">
          {customers.length} compte(s) client · dépense cumulée sur les commandes payées.
        </p>
      </div>

      <div className="overflow-x-auto rounded-lg border border-line bg-surface">
        <table className="w-full min-w-[620px] text-left text-label">
          <thead className="bg-sunk text-muted">
            <tr>
              <th className="py-2.5 pl-4 pr-3 font-medium">Client</th>
              <th className="py-2.5 pr-3 font-medium">Contact</th>
              <th className="py-2.5 pr-3 font-medium">Inscrit le</th>
              <th className="py-2.5 pr-3 text-right font-medium">Commandes</th>
              <th className="py-2.5 pr-4 text-right font-medium">Dépense totale</th>
            </tr>
          </thead>
          <tbody>
            {customers.map((customer) => (
              <tr key={customer.id} className="border-t border-line">
                <td className="py-2.5 pl-4 pr-3 font-medium">{customer.name ?? "—"}</td>
                <td className="py-2.5 pr-3 text-muted">
                  {customer.email}
                  {customer.phone && <span className="block">{customer.phone}</span>}
                </td>
                <td className="py-2.5 pr-3 text-muted">{formatDate(customer.createdAt)}</td>
                <td className="py-2.5 pr-3 text-right tabular">{customer._count.orders}</td>
                <td className="py-2.5 pr-4 text-right tabular">
                  {formatPrice(customer.orders.reduce((sum, o) => sum + toNumber(o.total), 0))}
                </td>
              </tr>
            ))}
            {customers.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-muted">
                  Aucun client enregistré pour l&apos;instant.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <Link href="/admin/orders" className={buttonClass("secondary", "sm")}>
        Voir les commandes
      </Link>
    </div>
  );
}
