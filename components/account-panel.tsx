"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus, Trash2, Star } from "lucide-react";
import { buttonClass, inputClass, EmptyState } from "./ui";

type Address = {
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

type Profile = {
  id: string;
  email: string;
  name: string | null;
  phone: string | null;
};

const EMPTY_FORM = {
  fullName: "",
  line1: "",
  line2: "",
  city: "",
  postalCode: "",
  country: "France",
  phone: "",
};

/**
 * Profile and address book. Both write through the API and refresh the server
 * component afterwards, so the screen always shows stored state.
 */
export function AccountPanel({
  profile,
  addresses,
}: {
  profile: Profile;
  addresses: Address[];
}) {
  const router = useRouter();
  const [tab, setTab] = useState<"profile" | "addresses">("profile");

  return (
    <div>
      <div className="flex gap-1 border-b border-line" role="tablist">
        {(
          [
            ["profile", "Informations"],
            ["addresses", "Adresses"],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            role="tab"
            aria-selected={tab === key}
            onClick={() => setTab(key)}
            className={`-mb-px border-b-2 px-4 py-2.5 text-label transition-colors ${
              tab === key
                ? "border-brand font-medium text-ink"
                : "border-transparent text-muted hover:text-ink"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="mt-6">
        {tab === "profile" ? (
          <ProfileForm profile={profile} onSaved={() => router.refresh()} />
        ) : (
          <AddressBook addresses={addresses} onChange={() => router.refresh()} />
        )}
      </div>
    </div>
  );
}

function ProfileForm({ profile, onSaved }: { profile: Profile; onSaved: () => void }) {
  const [name, setName] = useState(profile.name ?? "");
  const [phone, setPhone] = useState(profile.phone ?? "");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setMessage(null);
    setError(null);
    const res = await fetch("/api/account", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        phone,
        ...(newPassword ? { newPassword, currentPassword } : {}),
      }),
    });
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) {
      setError(data.error ?? "La mise à jour a échoué.");
    } else {
      setMessage("Vos informations sont enregistrées.");
      setCurrentPassword("");
      setNewPassword("");
      onSaved();
    }
    setPending(false);
  }

  return (
    <form onSubmit={submit} className="max-w-md space-y-4">
      <div>
        <label htmlFor="account-name" className="text-label font-medium">
          Nom
        </label>
        <input
          id="account-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className={`${inputClass} mt-1`}
        />
      </div>
      <div>
        <label htmlFor="account-email" className="text-label font-medium">
          E-mail
        </label>
        <input id="account-email" value={profile.email} disabled className={`${inputClass} mt-1`} />
        <p className="mt-1 text-[0.75rem] text-faint">
          L&apos;adresse e-mail ne peut pas être modifiée pour le moment.
        </p>
      </div>
      <div>
        <label htmlFor="account-phone" className="text-label font-medium">
          Téléphone
        </label>
        <input
          id="account-phone"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          className={`${inputClass} mt-1`}
          placeholder="+33 6 00 00 00 00"
        />
      </div>

      <fieldset className="rounded-lg border border-line p-4">
        <legend className="px-1 text-label font-medium">Changer de mot de passe</legend>
        <div className="space-y-3">
          <div>
            <label htmlFor="current-password" className="text-label text-muted">
              Mot de passe actuel
            </label>
            <input
              id="current-password"
              type="password"
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className={`${inputClass} mt-1`}
            />
          </div>
          <div>
            <label htmlFor="new-password" className="text-label text-muted">
              Nouveau mot de passe
            </label>
            <input
              id="new-password"
              type="password"
              autoComplete="new-password"
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className={`${inputClass} mt-1`}
            />
          </div>
        </div>
      </fieldset>

      {error && <p role="alert" className="text-label text-signal">{error}</p>}
      {message && <p role="status" className="text-label text-success">{message}</p>}

      <button type="submit" disabled={pending} className={buttonClass("primary", "md")}>
        {pending ? <Loader2 size={16} className="animate-spin" /> : "Enregistrer"}
      </button>
    </form>
  );
}

function AddressBook({ addresses, onChange }: { addresses: Address[]; onChange: () => void }) {
  const [adding, setAdding] = useState(addresses.length === 0);
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function create(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    const res = await fetch("/api/account/addresses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, line2: form.line2 || null }),
    });
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) {
      setError(data.error ?? "L'adresse n'a pas pu être enregistrée.");
      setPending(false);
      return;
    }
    setForm(EMPTY_FORM);
    setAdding(false);
    setPending(false);
    onChange();
  }

  async function setDefault(id: string) {
    await fetch(`/api/account/addresses/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isDefault: true }),
    });
    onChange();
  }

  async function remove(id: string) {
    await fetch(`/api/account/addresses/${id}`, { method: "DELETE" });
    onChange();
  }

  return (
    <div className="space-y-4">
      {addresses.length === 0 && !adding && (
        <EmptyState
          title="Aucune adresse enregistrée"
          description="Ajoutez une adresse pour ne plus la ressaisir à chaque commande."
          action={
            <button type="button" onClick={() => setAdding(true)} className={buttonClass("primary", "md")}>
              Ajouter une adresse
            </button>
          }
        />
      )}

      <ul className="grid gap-3 sm:grid-cols-2">
        {addresses.map((address) => (
          <li key={address.id} className="rounded-lg border border-line bg-surface p-4">
            <div className="flex items-start justify-between gap-2">
              <p className="font-medium">{address.fullName}</p>
              {address.isDefault && (
                <span className="inline-flex items-center gap-1 rounded bg-brand-soft px-2 py-0.5 text-[0.6875rem] font-medium text-brand">
                  <Star size={10} fill="currentColor" /> Par défaut
                </span>
              )}
            </div>
            <p className="mt-1 text-label text-muted">
              {address.line1}
              {address.line2 ? `, ${address.line2}` : ""}
              <br />
              {address.postalCode} {address.city}, {address.country}
              <br />
              {address.phone}
            </p>
            <div className="mt-3 flex flex-wrap gap-3 text-label">
              {!address.isDefault && (
                <button
                  type="button"
                  onClick={() => setDefault(address.id)}
                  className="text-brand hover:underline"
                >
                  Définir par défaut
                </button>
              )}
              <button
                type="button"
                onClick={() => remove(address.id)}
                className="inline-flex items-center gap-1 text-muted hover:text-signal"
              >
                <Trash2 size={12} /> Supprimer
              </button>
            </div>
          </li>
        ))}
      </ul>

      {adding ? (
        <form onSubmit={create} className="rounded-lg border border-line bg-surface p-4">
          <p className="text-label font-medium">Nouvelle adresse</p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <LabeledInput id="addr-name" label="Nom du destinataire" value={form.fullName} onChange={(v) => setForm((f) => ({ ...f, fullName: v }))} required />
            <LabeledInput id="addr-phone" label="Téléphone" value={form.phone} onChange={(v) => setForm((f) => ({ ...f, phone: v }))} required />
            <LabeledInput id="addr-line1" label="Adresse" value={form.line1} onChange={(v) => setForm((f) => ({ ...f, line1: v }))} required className="sm:col-span-2" />
            <LabeledInput id="addr-line2" label="Complément (facultatif)" value={form.line2} onChange={(v) => setForm((f) => ({ ...f, line2: v }))} className="sm:col-span-2" />
            <LabeledInput id="addr-postal" label="Code postal" value={form.postalCode} onChange={(v) => setForm((f) => ({ ...f, postalCode: v }))} required inputMode="numeric" />
            <LabeledInput id="addr-city" label="Ville" value={form.city} onChange={(v) => setForm((f) => ({ ...f, city: v }))} required />
            <LabeledInput id="addr-country" label="Pays" value={form.country} onChange={(v) => setForm((f) => ({ ...f, country: v }))} required className="sm:col-span-2" />
          </div>
          {error && <p role="alert" className="mt-2 text-label text-signal">{error}</p>}
          <div className="mt-3 flex gap-2">
            <button type="submit" disabled={pending} className={buttonClass("primary", "sm")}>
              {pending ? <Loader2 size={14} className="animate-spin" /> : "Enregistrer l'adresse"}
            </button>
            <button type="button" onClick={() => setAdding(false)} className={buttonClass("ghost", "sm")}>
              Annuler
            </button>
          </div>
        </form>
      ) : (
        <button
          type="button"
          onClick={() => setAdding(true)}
          className={buttonClass("secondary", "sm")}
        >
          <Plus size={14} /> Ajouter une adresse
        </button>
      )}
    </div>
  );
}

function LabeledInput({
  id,
  label,
  value,
  onChange,
  required,
  inputMode,
  className = "",
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  required?: boolean;
  inputMode?: "text" | "numeric";
  className?: string;
}) {
  return (
    <div className={className}>
      <label htmlFor={id} className="text-label text-muted">
        {label}
      </label>
      <input
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required={required}
        inputMode={inputMode}
        className={`${inputClass} mt-1`}
      />
    </div>
  );
}
