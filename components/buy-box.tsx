"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Check, Minus, Plus, ShoppingBag, TriangleAlert } from "lucide-react";
import { formatPrice } from "@/lib/format";
import { buttonClass } from "./ui";
import { useCart } from "./cart-provider";

type Variant = { id: string; label: string; stock: number; priceDelta: number };

/**
 * Variant choice drives the price and the stock shown, so a shopper sees
 * "Épuisé" before adding rather than after.
 */
export function BuyBox({
  productId,
  slug,
  basePrice,
  baseStock,
  compareAtPrice,
  variants,
}: {
  productId: string;
  slug: string;
  basePrice: number;
  baseStock: number;
  compareAtPrice: number | null;
  variants: Variant[];
}) {
  const [variantId, setVariantId] = useState<string | null>(variants[0]?.id ?? null);
  const [quantity, setQuantity] = useState(1);
  const [state, setState] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [message, setMessage] = useState<string | null>(null);
  const { refresh } = useCart();

  const variant = variants.find((v) => v.id === variantId) ?? null;
  const price = useMemo(
    () => basePrice + (variant ? variant.priceDelta : 0),
    [basePrice, variant],
  );
  const stock = variant ? variant.stock : baseStock;
  const soldOut = stock <= 0;

  async function addToCart() {
    setState("loading");
    setMessage(null);
    try {
      const res = await fetch("/api/cart/items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId, variantId, quantity }),
      });
      const data = (await res.json()) as { error?: string; message?: string; count?: number };
      if (!res.ok) {
        setState("error");
        setMessage(data.error ?? "L'article n'a pas pu être ajouté.");
        return;
      }
      setState("done");
      setMessage(data.message ?? "Article ajouté au panier.");
      await refresh();
      setTimeout(() => setState("idle"), 2600);
    } catch {
      setState("error");
      setMessage("Connexion perdue. Réessayez.");
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-baseline gap-3">
        <span className="text-h1 tabular">{formatPrice(price)}</span>
        {compareAtPrice && compareAtPrice > price && (
          <>
            <span className="text-lead text-faint line-through tabular">
              {formatPrice(compareAtPrice)}
            </span>
            <span className="rounded bg-signal/10 px-2 py-0.5 text-label font-medium text-signal">
              −{Math.round((1 - price / compareAtPrice) * 100)} %
            </span>
          </>
        )}
      </div>

      {variants.length > 0 && (
        <fieldset>
          <legend className="text-label font-medium">
            Déclinaison
            {variant && <span className="ml-2 font-normal text-muted">{variant.label}</span>}
          </legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {variants.map((v) => {
              const disabled = v.stock <= 0;
              const selected = v.id === variantId;
              return (
                <button
                  key={v.id}
                  type="button"
                  disabled={disabled}
                  aria-pressed={selected}
                  onClick={() => {
                    setVariantId(v.id);
                    setQuantity(1);
                    setState("idle");
                    setMessage(null);
                  }}
                  className={`relative rounded border px-3 py-2 text-label transition-colors ${
                    selected
                      ? "border-brand bg-brand-soft text-brand"
                      : "border-line text-ink hover:border-ink/40"
                  } ${disabled ? "cursor-not-allowed opacity-45" : ""}`}
                >
                  {v.label}
                  {disabled && <span className="ml-1.5 text-[0.6875rem]">épuisé</span>}
                </button>
              );
            })}
          </div>
        </fieldset>
      )}

      <div className="flex items-center gap-3">
        <div className="inline-flex h-12 items-stretch overflow-hidden rounded border border-line bg-surface">
          <button
            type="button"
            aria-label="Diminuer la quantité"
            className="w-10 text-muted hover:bg-sunk disabled:opacity-40"
            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
            disabled={quantity <= 1 || soldOut}
          >
            <Minus size={15} className="mx-auto" />
          </button>
          <span className="grid w-12 place-items-center border-x border-line text-body tabular" aria-live="polite">
            {quantity}
          </span>
          <button
            type="button"
            aria-label="Augmenter la quantité"
            className="w-10 text-muted hover:bg-sunk disabled:opacity-40"
            onClick={() => setQuantity((q) => Math.min(stock, q + 1))}
            disabled={quantity >= stock || soldOut}
          >
            <Plus size={15} className="mx-auto" />
          </button>
        </div>

        <button
          type="button"
          onClick={addToCart}
          disabled={soldOut || state === "loading"}
          className={buttonClass("primary", "lg", "flex-1")}
        >
          {state === "loading" ? (
            "Ajout…"
          ) : soldOut ? (
            "Épuisé"
          ) : (
            <>
              <ShoppingBag size={17} aria-hidden="true" /> Ajouter au panier
            </>
          )}
        </button>
      </div>

      {message && (
        <p
          role="status"
          className={`flex items-start gap-2 rounded border px-3 py-2 text-label ${
            state === "error"
              ? "border-signal/30 bg-signal/5 text-signal"
              : "border-success/30 bg-success/5 text-success"
          }`}
        >
          {state === "error" ? <TriangleAlert size={15} /> : <Check size={15} />}
          {message}{" "}
          {state === "done" && (
            <Link href="/cart" className="underline underline-offset-2">
              Voir le panier
            </Link>
          )}
        </p>
      )}

      <p className="text-label text-muted">
        {soldOut
          ? "Cet article est momentanément épuisé."
          : stock <= 5
            ? `Plus que ${stock} en stock, expédié en 48 h.`
            : "En stock, expédié en 48 h depuis Paris."}
      </p>

      <p className="text-[0.75rem] text-faint">
        Référence : {slug.toUpperCase()} · Livraison offerte dès 80 € · Retours sous 30 jours
      </p>
    </div>
  );
}
