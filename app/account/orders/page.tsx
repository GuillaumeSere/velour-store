import { redirect } from "next/navigation";
import Link from "next/link";
import { Package } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { StoreShell } from "@/components/store-shell";
import { Badge, EmptyState, buttonClass } from "@/components/ui";
import { ORDER_STATUS } from "@/lib/orders";
import { formatPrice, formatDate, toNumber } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata = { title: "Mes commandes" };

export default async function OrdersPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/account/orders");

  const orders = await prisma.order.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    include: { items: true },
  });

  return (
    <StoreShell>
      <div className="mx-auto max-w-shell px-4 py-10 sm:px-6">
        <nav className="text-label text-muted" aria-label="Fil d'Ariane">
          <Link href="/account" className="hover:text-ink">
            Mon compte
          </Link>
          <span className="px-1.5">/</span>
          <span className="text-ink">Commandes</span>
        </nav>

        <h1 className="mt-3 text-h1">Mes commandes</h1>
        <p className="mt-2 text-body text-muted">
          Chaque commande garde son suivi : préparation, expédition, livraison.
        </p>

        <div className="mt-8">
          {orders.length === 0 ? (
            <EmptyState
              icon={<Package size={28} />}
              title="Aucune commande pour l'instant"
              description="Vos commandes et leur suivi apparaîtront ici dès la première."
              action={
                <Link href="/products" className={buttonClass("primary", "md")}>
                  Découvrir le catalogue
                </Link>
              }
            />
          ) : (
            <ul className="space-y-3">
              {orders.map((order) => {
                const status = ORDER_STATUS[order.status];
                return (
                  <li key={order.id}>
                    <Link
                      href={`/account/orders/${order.orderNumber}`}
                      className="lift flex flex-wrap items-center gap-4 rounded-lg border border-line bg-surface p-4"
                    >
                      <div className="flex -space-x-2">
                        {order.items.slice(0, 3).map((item) => (
                          <div
                            key={item.id}
                            className="h-14 w-12 overflow-hidden rounded border-2 border-surface bg-sunk"
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={item.imageUrl ?? `/api/product-image/${item.slug ?? ""}`}
                              alt=""
                              className="h-full w-full object-cover"
                            />
                          </div>
                        ))}
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="font-medium tabular">{order.orderNumber}</p>
                        <p className="text-label text-muted">
                          {formatDate(order.createdAt)} ·{" "}
                          {order.items.reduce((s, i) => s + i.quantity, 0)} article(s)
                        </p>
                      </div>

                      <div className="flex items-center gap-4">
                        <Badge tone={status.tone}>{status.label}</Badge>
                        <span className="font-medium tabular">{formatPrice(toNumber(order.total))}</span>
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </StoreShell>
  );
}
