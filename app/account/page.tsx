import { redirect } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { StoreShell } from "@/components/store-shell";
import { AccountPanel } from "@/components/account-panel";
import { Badge, buttonClass } from "@/components/ui";
import { formatPrice, formatDate } from "@/lib/format";
import { toNumber } from "@/lib/format";
import { ORDER_STATUS } from "@/lib/orders";

export const dynamic = "force-dynamic";
export const metadata = { title: "Mon compte" };

export default async function AccountPage() {
  const auth = await getCurrentUser();
  if (!auth) redirect("/login?next=/account");

  const [user, addresses, recentOrders] = await Promise.all([
    prisma.user.findUnique({
      where: { id: auth.id },
      select: { id: true, email: true, name: true, phone: true, createdAt: true },
    }),
    prisma.address.findMany({
      where: { userId: auth.id },
      orderBy: [{ isDefault: "desc" }, { id: "asc" }],
    }),
    prisma.order.findMany({
      where: { userId: auth.id },
      orderBy: { createdAt: "desc" },
      take: 3,
      include: { items: { select: { quantity: true } } },
    }),
  ]);

  if (!user) redirect("/login");

  return (
    <StoreShell>
      <div className="mx-auto max-w-shell px-4 py-10 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-h1">Bonjour{user.name ? `, ${user.name.split(" ")[0]}` : ""}.</h1>
            <p className="mt-2 text-body text-muted">
              Client depuis {formatDate(user.createdAt)} · {user.email}
            </p>
          </div>
          {auth.role === "ADMIN" && (
            <Link href="/admin" className={buttonClass("secondary", "sm")}>
              Ouvrir l&apos;administration
            </Link>
          )}
        </div>

        <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_340px]">
          <AccountPanel
            profile={{
              id: user.id,
              email: user.email,
              name: user.name,
              phone: user.phone,
            }}
            addresses={addresses.map((a) => ({
              id: a.id,
              fullName: a.fullName,
              line1: a.line1,
              line2: a.line2,
              city: a.city,
              postalCode: a.postalCode,
              country: a.country,
              phone: a.phone,
              isDefault: a.isDefault,
            }))}
          />

          <aside className="space-y-4">
            <div className="rounded-lg border border-line bg-surface p-5">
              <div className="flex items-center justify-between">
                <h2 className="text-h3">Commandes récentes</h2>
                <Link href="/account/orders" className="text-label text-brand hover:underline">
                  Tout voir
                </Link>
              </div>
              {recentOrders.length === 0 ? (
                <p className="mt-3 text-label text-muted">
                  Aucune commande pour l&apos;instant.{" "}
                  <Link href="/products" className="text-brand hover:underline">
                    Découvrir le catalogue
                  </Link>
                </p>
              ) : (
                <ul className="mt-3 divide-y divide-line">
                  {recentOrders.map((order) => {
                    const status = ORDER_STATUS[order.status];
                    return (
                      <li key={order.id} className="py-3 first:pt-0 last:pb-0">
                        <Link
                          href={`/account/orders/${order.orderNumber}`}
                          className="flex items-center justify-between gap-2"
                        >
                          <div>
                            <p className="text-label font-medium tabular">{order.orderNumber}</p>
                            <p className="text-[0.75rem] text-muted">
                              {formatDate(order.createdAt)} ·{" "}
                              {order.items.reduce((s, i) => s + i.quantity, 0)} article(s)
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="text-label tabular">{formatPrice(toNumber(order.total))}</p>
                            <Badge tone={status.tone}>{status.label}</Badge>
                          </div>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            <div className="rounded-lg border border-line bg-surface p-5">
              <h2 className="text-h3">Raccourcis</h2>
              <ul className="mt-3 space-y-2 text-label">
                <li>
                  <Link href="/wishlist" className="text-brand hover:underline">
                    Mes favoris
                  </Link>
                </li>
                <li>
                  <Link href="/cart" className="text-brand hover:underline">
                    Mon panier
                  </Link>
                </li>
                <li>
                  <Link href="/account/orders" className="text-brand hover:underline">
                    Historique et suivi
                  </Link>
                </li>
              </ul>
            </div>
          </aside>
        </div>
      </div>
    </StoreShell>
  );
}
