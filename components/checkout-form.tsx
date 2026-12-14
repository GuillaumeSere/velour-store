"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CreditCard, Loader2, Lock, MapPin, ShieldCheck } from "lucide-react";
import { formatPrice } from "@/lib/format";
import { buttonClass, inputClass } from "./ui";

type SavedAddress = {
  id: string;
  fullName: string;
  line1: string;
  line2: string | null;
  city: string;
  postalCode: string;
  country: string;
  phone: string;
  isDefault: boolean;
};

type Totals = {
  subtotal: number;
  discountTotal: number;
  shippingTotal: number;
  total: number;
  taxTotal: number;
  freeShippingRemaining: number;
};

export function CheckoutForm({
  email,
  addresses,
}: {
  email: string;
  addresses: SavedAddress[];
}) {
  const router = useRouter();

  const defaultAddress = addresses.find((a) => a.isDefault) ?? addresses[0];
  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(
    defaultAddress?.id ?? null,
  );
  const [newAddress, setNewAddress] = useState({
    fullName: defaultAddress?.fullName ?? "",
    line1: "",
    line2: "",
    city: defaultAddress?.city ?? "",
    postalCode: defaultAddress?.postalCode ?? "",
    country: defaultAddress?.country ?? "France",
    phone: defaultAddress?.phone ?? "",
  });
  const [saveAddress, setSaveAddress] = useState(addresses.length === 0);
  const [card, setCard] = useState({ number: "", expiry: "", cvc: "", name: "" });
  const [emailValue, setEmailValue] = useState(email);
  const [totals, setTotals] = useState<Totals | null>(null);
  const [itemCount, setItemCount] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    fetch("/api/cart", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { totals?: Totals; count?: number } | null) => {
        if (data?.totals) setTotals(data.totals);
        if (typeof data?.count === "number") setItemCount(data.count);
      })
      .catch(() => undefined);
  }, []);

  const usingSaved = selectedAddressId !== null;
  const chosen = addresses.find((a) => a.id === selectedAddressId);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);

    const address = usingSaved && chosen
      ? {
          fullName: chosen.fullName,
          line1: chosen.line1,
          line2: chosen.line2,
          city: chosen.city,
          postalCode: chosen.postalCode,
          country: chosen.country,
          phone: chosen.phone,
        }
      : { ...newAddress, line2: newAddress.line2 || null };

    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: emailValue,
          saveAddress: !usingSaved && saveAddress,
          address,
          card,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        orderNumber?: string;
      };
      if (!res.ok || !data.orderNumber) {
        setError(data.error ?? "La commande n'a pas pu être finalisée.");
        setPending(false);
        return;
      }
      router.push(`/checkout/success/${data.orderNumber}`);
    } catch {
      setError("Connexion perdue. Aucun montant n'a été débité.");
      setPending(false);
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-10 lg:grid-cols-[1fr_360px]">
      <div className="space-y-8">
        {/* contact */}
        <section>
          <h2 className="flex items-center gap-2 text-h3">
            <span className="grid h-6 w-6 place-items-center rounded-full bg-brand text-[0.75rem] text-brand-on">
              1
            </span>
            Contact
          </h2>
          <div className="mt-3 max-w-md">
            <label htmlFor="checkout-email" className="text-label font-medium">
              E-mail pour la confirmation
            </label>
            <input
              id="checkout-email"
              type="email"
              required
              value={emailValue}
              onChange={(e) => setEmailValue(e.target.value)}
              className={`${inputClass} mt-1`}
            />
          </div>
        </section>

        {/* shipping */}
        <section>
          <h2 className="flex items-center gap-2 text-h3">
            <span className="grid h-6 w-6 place-items-center rounded-full bg-brand text-[0.75rem] text-brand-on">
              2
            </span>
            Livraison
          </h2>

          {addresses.length > 0 && (
            <div className="mt-3 grid gap-2">
              {addresses.map((address) => (
                <label
                  key={address.id}
                  className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors ${
                    selectedAddressId === address.id
                      ? "border-brand bg-brand-soft"
                      : "border-line bg-surface hover:border-ink/30"
                  }`}
                >
                  <input
                    type="radio"
                    name="address"
                    checked={selectedAddressId === address.id}
                    onChange={() => setSelectedAddressId(address.id)}
                    className="mt-1 accent-[var(--brand)]"
                  />
                  <span className="text-label">
                    <span className="font-medium">{address.fullName}</span>
                    {address.isDefault && (
                      <span className="ml-2 text-[0.6875rem] uppercase tracking-wide text-brand">
                        par défaut
                      </span>
                    )}
                    <span className="block text-muted">
                      {address.line1}
                      {address.line2 ? `, ${address.line2}` : ""}, {address.postalCode}{" "}
                      {address.city}, {address.country}
                    </span>
                    <span className="block text-muted">{address.phone}</span>
                  </span>
                </label>
              ))}
              <label
                className={`flex cursor-pointer items-center gap-2 rounded-lg border p-3 text-label transition-colors ${
                  selectedAddressId === null
                    ? "border-brand bg-brand-soft"
                    : "border-line bg-surface hover:border-ink/30"
                }`}
              >
                <input
                  type="radio"
                  name="address"
                  checked={selectedAddressId === null}
                  onChange={() => setSelectedAddressId(null)}
                  className="accent-[var(--brand)]"
                />
                <MapPin size={15} className="text-brand" /> Livrer à une autre adresse
              </label>
            </div>
          )}

          {!usingSaved && (
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <Field
                id="fullName"
                label="Nom du destinataire"
                value={newAddress.fullName}
                onChange={(v) => setNewAddress((a) => ({ ...a, fullName: v }))}
                required
              />
              <Field
                id="phone"
                label="Téléphone"
                value={newAddress.phone}
                onChange={(v) => setNewAddress((a) => ({ ...a, phone: v }))}
                required
                placeholder="+33 6 00 00 00 00"
              />
              <Field
                id="line1"
                label="Adresse"
                value={newAddress.line1}
                onChange={(v) => setNewAddress((a) => ({ ...a, line1: v }))}
                required
                className="sm:col-span-2"
                placeholder="24 rue de Charonne"
              />
              <Field
                id="line2"
                label="Complément (facultatif)"
                value={newAddress.line2}
                onChange={(v) => setNewAddress((a) => ({ ...a, line2: v }))}
                className="sm:col-span-2"
              />
              <Field
                id="postalCode"
                label="Code postal"
                value={newAddress.postalCode}
                onChange={(v) => setNewAddress((a) => ({ ...a, postalCode: v }))}
                required
                inputMode="numeric"
                placeholder="75011"
              />
              <Field
                id="city"
                label="Ville"
                value={newAddress.city}
                onChange={(v) => setNewAddress((a) => ({ ...a, city: v }))}
                required
              />
              <Field
                id="country"
                label="Pays"
                value={newAddress.country}
                onChange={(v) => setNewAddress((a) => ({ ...a, country: v }))}
                required
                className="sm:col-span-2"
              />
              <label className="flex items-center gap-2 text-label sm:col-span-2">
                <input
                  type="checkbox"
                  checked={saveAddress}
                  onChange={(e) => setSaveAddress(e.target.checked)}
                  className="h-4 w-4 accent-[var(--brand)]"
                />
                Enregistrer cette adresse dans mon compte
              </label>
            </div>
          )}
        </section>

        {/* payment */}
        <section>
          <h2 className="flex items-center gap-2 text-h3">
            <span className="grid h-6 w-6 place-items-center rounded-full bg-brand text-[0.75rem] text-brand-on">
              3
            </span>
            Paiement
          </h2>
          <p className="mt-1 flex items-center gap-1.5 text-label text-muted">
            <ShieldCheck size={14} /> Paiement de démonstration : aucune carte n&apos;est débitée.
            Utilisez 4242 4242 4242 4242, ou une carte finissant par 0000 pour tester un refus.
          </p>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <Field
              id="cardName"
              label="Nom sur la carte"
              value={card.name}
              onChange={(v) => setCard((c) => ({ ...c, name: v }))}
              required
              className="sm:col-span-2"
            />
            <Field
              id="cardNumber"
              label="Numéro de carte"
              value={card.number}
              onChange={(v) =>
                setCard((c) => ({
                  ...c,
                  number: v
                    .replace(/[^\d]/g, "")
                    .slice(0, 19)
                    .replace(/(.{4})/g, "$1 ")
                    .trim(),
                }))
              }
              required
              inputMode="numeric"
              placeholder="4242 4242 4242 4242"
              className="sm:col-span-2"
            />
            <Field
              id="expiry"
              label="Expiration (MM/AA)"
              value={card.expiry}
              onChange={(v) =>
                setCard((c) => ({
                  ...c,
                  expiry: v
                    .replace(/[^\d]/g, "")
                    .slice(0, 4)
                    .replace(/(\d{2})(\d{1,2})/, "$1/$2"),
                }))
              }
              required
              inputMode="numeric"
              placeholder="12/28"
            />
            <Field
              id="cvc"
              label="Code de sécurité"
              value={card.cvc}
              onChange={(v) => setCard((c) => ({ ...c, cvc: v.replace(/[^\d]/g, "").slice(0, 4) }))}
              required
              inputMode="numeric"
              placeholder="123"
            />
          </div>
        </section>
      </div>

      {/* summary */}
      <aside className="lg:sticky lg:top-24 lg:self-start">
        <div className="rounded-lg border border-line bg-surface p-5">
          <h2 className="text-h3">Votre commande</h2>
          <p className="mt-1 text-label text-muted">
            {itemCount} article{itemCount > 1 ? "s" : ""}
          </p>

          <dl className="mt-4 space-y-2 border-t border-line pt-4 text-body">
            <div className="flex justify-between">
              <dt className="text-muted">Sous-total</dt>
              <dd className="tabular">{formatPrice(totals?.subtotal ?? 0)}</dd>
            </div>
            {totals && totals.discountTotal > 0 && (
              <div className="flex justify-between text-success">
                <dt>Remise</dt>
                <dd className="tabular">− {formatPrice(totals.discountTotal)}</dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt className="text-muted">Livraison</dt>
              <dd className="tabular">
                {totals?.shippingTotal === 0 ? "Offerte" : formatPrice(totals?.shippingTotal ?? 0)}
              </dd>
            </div>
            <div className="flex items-baseline justify-between border-t border-line pt-3">
              <dt className="text-lead font-medium">Total</dt>
              <dd className="text-h3 tabular">{formatPrice(totals?.total ?? 0)}</dd>
            </div>
          </dl>

          {error && (
            <p role="alert" className="mt-4 rounded bg-signal/10 px-3 py-2 text-label text-signal">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={pending || itemCount === 0}
            className={`${buttonClass("primary", "lg")} mt-5 w-full`}
          >
            {pending ? (
              <>
                <Loader2 size={16} className="animate-spin" /> Paiement en cours…
              </>
            ) : (
              <>
                <Lock size={15} /> Payer {formatPrice(totals?.total ?? 0)}
              </>
            )}
          </button>
          <p className="mt-2 flex items-center justify-center gap-1 text-[0.75rem] text-faint">
            <CreditCard size={13} /> Visa, Mastercard, CB — via notre prestataire
          </p>
        </div>
      </aside>
    </form>
  );
}

function Field({
  id,
  label,
  value,
  onChange,
  required,
  placeholder,
  inputMode,
  className = "",
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  placeholder?: string;
  inputMode?: "text" | "numeric";
  className?: string;
}) {
  return (
    <div className={className}>
      <label htmlFor={id} className="text-label font-medium">
        {label}
      </label>
      <input
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required={required}
        placeholder={placeholder}
        inputMode={inputMode}
        className={`${inputClass} mt-1`}
      />
    </div>
  );
}
