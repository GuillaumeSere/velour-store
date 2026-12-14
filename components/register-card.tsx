"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { Loader2 } from "lucide-react";
import { buttonClass, inputClass } from "./ui";

function RegisterForm() {
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next") ?? "/account";
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Inscription impossible.");
        setPending(false);
        return;
      }
      router.push(next);
      router.refresh();
    } catch {
      setError("Connexion perdue. Réessayez.");
      setPending(false);
    }
  }

  return (
    <form onSubmit={submit} className="mt-6 space-y-4">
      <div>
        <label htmlFor="name" className="text-label font-medium">
          Votre nom
        </label>
        <input
          id="name"
          autoComplete="name"
          required
          minLength={2}
          value={form.name}
          onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
          className={`${inputClass} mt-1`}
          placeholder="Camille Roussel"
        />
      </div>
      <div>
        <label htmlFor="email" className="text-label font-medium">
          Adresse e-mail
        </label>
        <input
          id="email"
          type="email"
          autoComplete="email"
          required
          value={form.email}
          onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
          className={`${inputClass} mt-1`}
          placeholder="vous@exemple.fr"
        />
      </div>
      <div>
        <label htmlFor="password" className="text-label font-medium">
          Mot de passe
        </label>
        <input
          id="password"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          value={form.password}
          onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
          className={`${inputClass} mt-1`}
        />
        <p className="mt-1 text-[0.75rem] text-faint">Huit caractères minimum.</p>
      </div>

      {error && (
        <p role="alert" className="rounded bg-signal/10 px-3 py-2 text-label text-signal">
          {error}
        </p>
      )}

      <button type="submit" disabled={pending} className={`${buttonClass("primary", "lg")} w-full`}>
        {pending ? <Loader2 size={16} className="animate-spin" /> : "Créer mon compte"}
      </button>
    </form>
  );
}

export function RegisterCard() {
  return (
    <div className="w-full max-w-sm">
      <h1 className="text-h2">Créer un compte</h1>
      <p className="mt-2 text-body text-muted">
        Suivez vos commandes, gardez vos favoris d&apos;une visite à l&apos;autre.
      </p>
      <Suspense fallback={<div className="mt-6 h-56 animate-pulse rounded bg-sunk" />}>
        <RegisterForm />
      </Suspense>
      <p className="mt-5 text-label text-muted">
        Vous avez déjà un compte ?{" "}
        <Link href="/login" className="font-medium text-brand hover:underline">
          Se connecter
        </Link>
      </p>
    </div>
  );
}
