"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, Trash2 } from "lucide-react";
import { formatPrice } from "@/lib/format";
import { buttonClass, QuantityStepper, EmptyState } from "./ui";
import { useCart } from "./cart-provider";
import { ShoppingBag } from "lucide-react";

type Line = {
  id: string;
  slug: string;
  title: string;
  image: string;
  variantLabel: string | null;
  unitPrice: number;
  quantity: number;
  maxQuantity: number;
};

type Totals = {
  subtotal: number;
  discountTotal: number;
  shippingTotal: number;
  total: number;
  taxTotal: number;
  freeShippingRemaining: number;
};

type CartResponse = {
  items: Line[];
  discountCode: { code: string; value: number; type: string } | null;
  totals: Totals;
  count: number;
};

/**
 * The cart.
 *
 * Every number comes from the server's money module. This component changes
 * quantities and asks again — it never computes a total itself.
 */
export function CartView({ signedIn }: { signedIn: boolean }) {
  const router = useRouter();
  const { setCount } = useCart();
  const [cart, setCart] = useState<CartResponse | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [codeError, setCodeError] = useState<string | null>(null);
  const [codePending, setCodePending] = useState(false);

  async function load() {
    const res = await fetch("/api/cart", { cache: "no-store" });
    if (!res.ok) return;
    const data = (await res.json()) as CartResponse;
    setCart(data);
    setCount(data.count ?? 0);
  }

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function updateQuantity(lineId: string, quantity: number) {
    setBusy(lineId);
    const res = await fetch(`/api/cart/items/${lineId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ quantity }),
    });
    if (!res.ok) {
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      alert(data.error ?? "La quantité n'a pas pu être mise à jour.");
    }
    await load();
    setBusy(null);
  }

  async function remove(lineId: string) {
    setBusy(lineId);
    await fetch(`/api/cart/items/${lineId}`, { method: "DELETE" });
    await load();
    setBusy(null);
    router.refresh();
  }

  async function applyCode(event: React.FormEvent) {
    event.preventDefault();
    setCodePending(true);
    setCodeError(null);
    const res = await fetch("/api/discounts/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: code.trim() || null }),
    });
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) {
      setCodeError(data.error ?? "Ce code n'est pas valable.");
      setCodePending(false);
      return;
    }
    setCode("");
    await load();
    setCodePending(false);
  }

  async function removeCode() {
    setCodePending(true);
    await fetch("/api/discounts/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: null }),
    });
    await load();
    setCodePending(false);
  }

  if (!cart) {
    return (
      <div className="grid gap-4">
        <div className="h-24 animate-pulse rounded-lg bg-sunk" />
        <div className="h-24 animate-pulse rounded-lg bg-sunk" />
      </div>
    );
  }

  if (cart.items.length === 0) {
    return (
      <EmptyState
        icon={<ShoppingBag size={28} />}
        title="Votre panier est vide"
        description="Parcourez le catalogue et ajoutez une pièce : elle reste ici, même si vous fermez l'onglet."
        action={
          <Link href="/products" className={buttonClass("primary", "md")}>
            Voir le catalogue
          </Link>
        }
      />
    );
  }

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_360px]">
      <div>
        <ul className="divide-y divide-line border-y border-line">
          {cart.items.map((line) => (
            <li key={line.id} className="flex gap-4 py-4">
              <Link
                href={`/products/${line.slug}`}
                className="h-24 w-20 shrink-0 overflow-hidden rounded bg-sunk"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={line.image} alt={line.title} className="h-full w-full object-cover" />
              </Link>

              <div className="flex min-w-0 flex-1 flex-col">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <Link href={`/products/${line.slug}`} className="font-medium hover:text-brand">
                      {line.title}
                    </Link>
                    {line.variantLabel && (
                      <p className="mt-0.5 text-label text-muted">{line.variantLabel}</p>
                    )}
                    <p className="mt-1 text-label tabular text-muted">
                      {formatPrice(line.unitPrice)} l&apos;unité
                    </p>
                  </div>
                  <p className="shrink-0 text-body font-medium tabular">
                    {formatPrice(line.unitPrice * line.quantity)}
                  </p>
                </div>

                <div className="mt-auto flex items-center justify-between pt-3">
                  <QuantityStepper
                    value={line.quantity}
                    max={line.maxQuantity}
                    disabled={busy === line.id}
                    onChange={(next) => updateQuantity(line.id, next)}
                    label={`Quantité de ${line.title}`}
                  />
                  <button
                    type="button"
                    onClick={() => remove(line.id)}
                    disabled={busy === line.id}
                    className="inline-flex items-center gap-1.5 text-label text-muted transition-colors hover:text-signal"
                  >
                    {busy === line.id ? (
                      <Loader2 size={14} className="animate-spin" />
                    ) : (
                      <Trash2 size={14} />
                    )}
                    Retirer
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>

        <Link href="/products" className="mt-5 inline-block text-label text-brand hover:underline">
          ← Continuer mes achats
        </Link>
      </div>

      <aside className="lg:sticky lg:top-24 lg:self-start">
        <div className="rounded-lg border border-line bg-surface p-5">
          <h2 className="text-h3">Récapitulatif</h2>

          <form onSubmit={applyCode} className="mt-4">
            <label htmlFor="discount" className="text-label font-medium">
              Code de réduction
            </label>
            <div className="mt-1 flex gap-2">
              <input
                id="discount"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="BIENVENUE10"
                className="h-10 min-w-0 flex-1 rounded border border-line bg-canvas px-3 text-label uppercase outline-none focus:border-brand"
              />
              <button type="submit" disabled={codePending} className={buttonClass("secondary", "sm")}>
                {codePending ? <Loader2 size={14} className="animate-spin" /> : "Appliquer"}
              </button>
            </div>
            {codeError && (
              <p role="alert" className="mt-1.5 text-label text-signal">
                {codeError}
              </p>
            )}
            {cart.discountCode && (
              <p className="mt-2 flex items-center justify-between rounded bg-success/10 px-2 py-1.5 text-label text-success">
                <span>
                  {cart.discountCode.code} appliqué
                  {cart.discountCode.type === "PERCENT"
                    ? ` (−${cart.discountCode.value} %)`
                    : ""}
                </span>
                <button
                  type="button"
                  onClick={removeCode}
                  className="underline underline-offset-2"
                >
                  Retirer
                </button>
              </p>
            )}
          </form>

          <dl className="mt-5 space-y-2 border-t border-line pt-4 text-body">
            <Line2 label="Sous-total" value={formatPrice(cart.totals.subtotal)} />
            {cart.totals.discountTotal > 0 && (
              <Line2
                label="Remise"
                value={`− ${formatPrice(cart.totals.discountTotal)}`}
                tone="success"
              />
            )}
            <Line2
              label="Livraison"
              value={
                cart.totals.shippingTotal === 0
                  ? "Offerte"
                  : formatPrice(cart.totals.shippingTotal)
              }
              tone={cart.totals.shippingTotal === 0 ? "success" : undefined}
            />
            <div className="flex items-baseline justify-between border-t border-line pt-3">
              <dt className="text-lead font-medium">Total</dt>
              <dd className="text-h3 tabular">{formatPrice(cart.totals.total)}</dd>
            </div>
            <p className="text-[0.75rem] text-faint">
              TVA {Math.round((cart.totals.taxTotal / cart.totals.total) * 100)} % incluse
              ({formatPrice(cart.totals.taxTotal)}).
            </p>
          </dl>

          {cart.totals.freeShippingRemaining > 0 && (
            <p className="mt-3 rounded bg-brand-soft px-3 py-2 text-label text-brand">
              Encore {formatPrice(cart.totals.freeShippingRemaining)} pour la livraison offerte.
            </p>
          )}

          <Link
            href={signedIn ? "/checkout" : "/login?next=/checkout"}
            className={`${buttonClass("primary", "lg")} mt-5 w-full`}
          >
            {signedIn ? "Passer commande" : "Se connecter pour commander"}
          </Link>
          <p className="mt-2 text-center text-[0.75rem] text-faint">
            Paiement sécurisé · démonstration, aucune carte réelle débitée
          </p>
        </div>
      </aside>
    </div>
  );
}

function Line2({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone?: "success";
}) {
  return (
    <div className="flex items-baseline justify-between">
      <dt className="text-muted">{label}</dt>
      <dd className={`tabular ${tone === "success" ? "text-success" : ""}`}>{value}</dd>
    </div>
  );
}
