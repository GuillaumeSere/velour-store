import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { Badge, StatTile } from "@/components/ui";
import { ORDER_STATUS } from "@/lib/orders";
import { formatPrice, formatDate, toNumber } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata = { title: "Tableau de bord" };

/**
 * Every figure here is derived at request time from the order rows — there is
 * no cached total that could drift from what the customer was charged.
 */
export default async function AdminDashboard() {
  const paidStatuses = ["PAID", "PROCESSING", "SHIPPED", "DELIVERED"] as const;

  const [paidAgg, orderCount, recentOrders, lowStock, customers, paidOrders] =
    await Promise.all([
      prisma.order.aggregate({
        where: { status: { in: [...paidStatuses] } },
        _sum: { total: true },
        _avg: { total: true },
        _count: true,
      }),
      prisma.order.count(),
      prisma.order.findMany({
        orderBy: { createdAt: "desc" },
        take: 6,
        include: { user: { select: { name: true, email: true } } },
      }),
      prisma.product.findMany({
        where: { isActive: true, stock: { lte: 8 } },
        orderBy: { stock: "asc" },
        take: 6,
      }),
      prisma.user.count({ where: { role: "CUSTOMER" } }),
      prisma.order.findMany({
        where: { status: { in: [...paidStatuses] } },
        select: { total: true, createdAt: true },
        orderBy: { createdAt: "desc" },
        take: 500,
      }),
    ]);

  const revenue = toNumber(paidAgg._sum.total);
  const aov = paidAgg._count > 0 ? revenue / paidAgg._count : 0;

  // Revenue for the last 14 days, bucketed by day in the business time zone.
  const days = lastNDays(14);
  const byDay = new Map<string, number>();
  for (const order of paidOrders) {
    const key = dayKey(order.createdAt);
    byDay.set(key, (byDay.get(key) ?? 0) + toNumber(order.total));
  }
  const series = days.map((d) => ({ day: d.label, value: byDay.get(d.key) ?? 0 }));
  const peak = Math.max(1, ...series.map((s) => s.value));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-h2">Tableau de bord</h1>
          <p className="mt-1 text-label text-muted">
            Chiffre d&apos;affaires sur les commandes payées, depuis l&apos;ouverture.
          </p>
        </div>
        <Link
          href="/admin/orders"
          className="rounded border border-line bg-surface px-3 py-2 text-label hover:border-ink/40"
        >
          Voir les commandes
        </Link>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatTile label="Chiffre d'affaires" value={formatPrice(revenue)} hint={`${paidAgg._count} commandes payées`} />
        <StatTile label="Panier moyen" value={formatPrice(aov)} hint="sur les commandes payées" />
        <StatTile label="Commandes" value={String(orderCount)} hint="toutes statuts confondus" />
        <StatTile label="Clients" value={String(customers)} hint="comptes enregistrés" />
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        {/* revenue chart: bars, because the question is "how much each day" */}
        <section className="rounded-lg border border-line bg-surface p-5">
          <h2 className="text-label font-medium uppercase tracking-wide text-muted">
            Chiffre d&apos;affaires, 14 derniers jours
          </h2>
          <div className="mt-5 flex h-40 items-end gap-1.5" role="img" aria-label="Chiffre d'affaires par jour">
            {series.map((point) => (
              <div key={point.day} className="group flex h-full flex-1 flex-col justify-end gap-1">
                <span className="text-center text-[0.625rem] tabular text-faint opacity-0 transition-opacity group-hover:opacity-100">
                  {point.value > 0 ? Math.round(point.value) : ""}
                </span>
                <div
                  className="w-full rounded-sm bg-brand/85 transition-colors group-hover:bg-brand"
                  style={{ height: `${Math.max(2, (point.value / peak) * 100)}%` }}
                  title={`${point.day} : ${formatPrice(point.value)}`}
                />
                <span className="text-center text-[0.625rem] text-faint">{point.day.slice(0, 5)}</span>
              </div>
            ))}
          </div>
        </section>

        {/* low stock */}
        <section className="rounded-lg border border-line bg-surface p-5">
          <h2 className="text-label font-medium uppercase tracking-wide text-muted">Stock à surveiller</h2>
          {lowStock.length === 0 ? (
            <p className="mt-3 text-label text-muted">Tout le catalogue est au-dessus de 8 unités.</p>
          ) : (
            <ul className="mt-3 divide-y divide-line">
              {lowStock.map((product) => (
                <li key={product.id} className="flex items-center justify-between gap-2 py-2">
                  <Link
                    href={`/admin/products/${product.id}`}
                    className="min-w-0 truncate text-label hover:text-brand"
                  >
                    {product.title}
                  </Link>
                  <Badge tone={product.stock === 0 ? "signal" : "warning"}>
                    {product.stock === 0 ? "épuisé" : `${product.stock} restants`}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="rounded-lg border border-line bg-surface">
        <div className="flex items-center justify-between border-b border-line px-5 py-3">
          <h2 className="text-label font-medium uppercase tracking-wide text-muted">
            Dernières commandes
          </h2>
          <Link href="/admin/orders" className="text-label text-brand hover:underline">
            Toutes
          </Link>
        </div>
        <table className="w-full text-left text-label">
          <thead className="bg-sunk text-muted">
            <tr>
              <th className="py-2 pl-5 pr-3 font-medium">Commande</th>
              <th className="py-2 pr-3 font-medium">Client</th>
              <th className="hidden py-2 pr-3 font-medium sm:table-cell">Date</th>
              <th className="py-2 pr-3 font-medium">Statut</th>
              <th className="py-2 pr-5 text-right font-medium">Total</th>
            </tr>
          </thead>
          <tbody>
            {recentOrders.map((order) => {
              const status = ORDER_STATUS[order.status];
              return (
                <tr key={order.id} className="border-t border-line">
                  <td className="py-2.5 pl-5 pr-3 tabular">
                    <Link href="/admin/orders" className="hover:text-brand">
                      {order.orderNumber}
                    </Link>
                  </td>
                  <td className="py-2.5 pr-3">{order.user?.name ?? order.email}</td>
                  <td className="hidden py-2.5 pr-3 text-muted sm:table-cell">
                    {formatDate(order.createdAt)}
                  </td>
                  <td className="py-2.5 pr-3">
                    <Badge tone={status.tone}>{status.label}</Badge>
                  </td>
                  <td className="py-2.5 pr-5 text-right tabular">{formatPrice(toNumber(order.total))}</td>
                </tr>
              );
            })}
            {recentOrders.length === 0 && (
              <tr>
                <td colSpan={5} className="px-5 py-8 text-center text-muted">
                  Aucune commande enregistrée.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </section>
    </div>
  );
}

function dayKey(date: Date): string {
  return new Intl.DateTimeFormat("fr-CA", { timeZone: "Europe/Paris" }).format(date);
}

function lastNDays(n: number) {
  const out: { key: string; label: string }[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400000);
    out.push({ key: dayKey(d), label: dayKey(d) });
  }
  return out;
}
