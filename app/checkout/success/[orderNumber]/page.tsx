import { notFound } from "next/navigation";
import Link from "next/link";
import { CheckCircle2, Mail, Package } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { StoreShell } from "@/components/store-shell";
import { buttonClass } from "@/components/ui";
import { formatPrice, formatDateTime } from "@/lib/format";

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

export default async function OrderSuccessPage({
  params,
}: {
  params: { orderNumber: string };
}) {
  const user = await getCurrentUser();
  const order = await prisma.order.findUnique({
    where: { orderNumber: params.orderNumber },
    include: { items: true, events: { orderBy: { createdAt: "asc" } } },
  });

  // The owner sees it; anyone else gets the same "not found" as a missing order.
  if (!order || !user || order.userId !== user.id) notFound();

  const address = order.shippingAddress as Address;

  return (
    <StoreShell>
      <div className="mx-auto max-w-2xl px-4 py-14 sm:px-6">
        <div className="flex items-center gap-3">
          <CheckCircle2 size={30} className="text-success" aria-hidden="true" />
          <div>
            <h1 className="text-h2">Commande confirmée</h1>
            <p className="text-label text-muted">
              {order.orderNumber} · {formatDateTime(order.createdAt)}
            </p>
          </div>
        </div>

        <p className="mt-5 text-body text-muted">
          Merci. Votre paiement est confirmé et nous préparons votre colis — départ de Paris
          sous 48 h. Une confirmation part vers <strong>{order.email}</strong>.
        </p>

        <div className="mt-8 rounded-lg border border-line bg-surface">
          <div className="border-b border-line px-5 py-3">
            <h2 className="text-label font-medium uppercase tracking-wide text-muted">Articles</h2>
          </div>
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
                <p className="tabular">{formatPrice(Number(item.unitPrice) * item.quantity)}</p>
              </li>
            ))}
          </ul>
          <dl className="space-y-1.5 border-t border-line px-5 py-4 text-body">
            <Row label="Sous-total" value={formatPrice(Number(order.subtotal))} />
            {Number(order.discountTotal) > 0 && (
              <Row label="Remise" value={`− ${formatPrice(Number(order.discountTotal))}`} />
            )}
            <Row
              label="Livraison"
              value={
                Number(order.shippingTotal) === 0
                  ? "Offerte"
                  : formatPrice(Number(order.shippingTotal))
              }
            />
            <div className="flex items-baseline justify-between border-t border-line pt-2">
              <dt className="font-medium">Total réglé</dt>
              <dd className="text-h3 tabular">{formatPrice(Number(order.total))}</dd>
            </div>
          </dl>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div className="rounded-lg border border-line bg-surface p-4">
            <p className="flex items-center gap-1.5 text-label font-medium">
              <Package size={15} /> Livraison
            </p>
            <p className="mt-1 text-label text-muted">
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
          <div className="rounded-lg border border-line bg-surface p-4">
            <p className="flex items-center gap-1.5 text-label font-medium">
              <Mail size={15} /> Suivi
            </p>
            <p className="mt-1 text-label text-muted">
              L&apos;avancement de votre commande est visible à tout moment depuis votre compte.
            </p>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href={`/account/orders/${order.orderNumber}`}
            className={buttonClass("primary", "md")}
          >
            Suivre ma commande
          </Link>
          <Link href="/products" className={buttonClass("secondary", "md")}>
            Continuer mes achats
          </Link>
        </div>
      </div>
    </StoreShell>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between">
      <dt className="text-muted">{label}</dt>
      <dd className="tabular">{value}</dd>
    </div>
  );
}
