import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { StoreShell } from "@/components/store-shell";
import { Badge } from "@/components/ui";
import { OrderTimeline } from "@/components/order-timeline";
import { ORDER_STATUS } from "@/lib/orders";
import { formatPrice, formatDateTime, toNumber } from "@/lib/format";

export const dynamic = "force-dynamic";

type Address = {
  fullName?: string;
  line1?: string;
  line2?: string | null;
  postalCode?: string;
  city?: string;
  country?: string;
  phone?: string;
};

export default async function OrderDetailPage({
  params,
}: {
  params: { orderNumber: string };
}) {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=/account/orders/${params.orderNumber}`);

  const order = await prisma.order.findUnique({
    where: { orderNumber: params.orderNumber },
    include: { items: true, events: { orderBy: { createdAt: "asc" } } },
  });

  // Someone else's order is indistinguishable from a missing one.
  if (!order || order.userId !== user.id) notFound();

  const status = ORDER_STATUS[order.status];
  const address = order.shippingAddress as Address;

  return (
    <StoreShell>
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <nav className="text-label text-muted" aria-label="Fil d'Ariane">
          <Link href="/account" className="hover:text-ink">
            Mon compte
          </Link>
          <span className="px-1.5">/</span>
          <Link href="/account/orders" className="hover:text-ink">
            Commandes
          </Link>
          <span className="px-1.5">/</span>
          <span className="text-ink tabular">{order.orderNumber}</span>
        </nav>

        <div className="mt-3 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-h2 tabular">{order.orderNumber}</h1>
            <p className="mt-1 text-label text-muted">
              Passée le {formatDateTime(order.createdAt)}
            </p>
          </div>
          <Badge tone={status.tone}>{status.label}</Badge>
        </div>
        <p className="mt-2 text-body text-muted">{status.description}</p>

        <div className="mt-8 grid gap-6 sm:grid-cols-[1fr_260px]">
          <div className="space-y-6">
            <section className="rounded-lg border border-line bg-surface">
              <h2 className="border-b border-line px-5 py-3 text-label font-medium uppercase tracking-wide text-muted">
                Suivi
              </h2>
              <div className="px-5 py-4">
                <OrderTimeline
                  events={order.events.map((e) => ({
                    status: e.status,
                    message: e.message,
                    createdAt: e.createdAt.toISOString(),
                  }))}
                />
              </div>
            </section>

            <section className="rounded-lg border border-line bg-surface">
              <h2 className="border-b border-line px-5 py-3 text-label font-medium uppercase tracking-wide text-muted">
                Articles
              </h2>
              <ul className="divide-y divide-line">
                {order.items.map((item) => (
                  <li key={item.id} className="flex items-center gap-4 px-5 py-3">
                    <div className="h-16 w-14 shrink-0 overflow-hidden rounded bg-sunk">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.imageUrl ?? `/api/product-image/${item.slug ?? ""}`}
                        alt={item.title}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">{item.title}</p>
                      <p className="text-label text-muted">
                        {item.variantLabel ? `${item.variantLabel} · ` : ""}Quantité {item.quantity}
                      </p>
                    </div>
                    <p className="tabular">{formatPrice(toNumber(item.unitPrice) * item.quantity)}</p>
                  </li>
                ))}
              </ul>
            </section>
          </div>

          <aside className="space-y-4">
            <div className="rounded-lg border border-line bg-surface p-4">
              <h2 className="text-label font-medium uppercase tracking-wide text-muted">Totaux</h2>
              <dl className="mt-2 space-y-1.5 text-body">
                <div className="flex justify-between">
                  <dt className="text-muted">Sous-total</dt>
                  <dd className="tabular">{formatPrice(toNumber(order.subtotal))}</dd>
                </div>
                {toNumber(order.discountTotal) > 0 && (
                  <div className="flex justify-between text-success">
                    <dt>Remise</dt>
                    <dd className="tabular">− {formatPrice(toNumber(order.discountTotal))}</dd>
                  </div>
                )}
                <div className="flex justify-between">
                  <dt className="text-muted">Livraison</dt>
                  <dd className="tabular">
                    {toNumber(order.shippingTotal) === 0
                      ? "Offerte"
                      : formatPrice(toNumber(order.shippingTotal))}
                  </dd>
                </div>
                <div className="flex justify-between border-t border-line pt-2 font-medium">
                  <dt>Total</dt>
                  <dd className="tabular">{formatPrice(toNumber(order.total))}</dd>
                </div>
              </dl>
            </div>

            <div className="rounded-lg border border-line bg-surface p-4">
              <h2 className="text-label font-medium uppercase tracking-wide text-muted">Livraison</h2>
              <p className="mt-2 text-label text-muted">
                {address.fullName}
                <br />
                {address.line1}
                {address.line2 ? `, ${address.line2}` : ""}
                <br />
                {address.postalCode} {address.city}, {address.country}
                <br />
                {address.phone}
              </p>
            </div>
          </aside>
        </div>
      </div>
    </StoreShell>
  );
}
