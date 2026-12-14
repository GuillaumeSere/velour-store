"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, Suspense } from "react";
import { Loader2 } from "lucide-react";
import { buttonClass, inputClass } from "./ui";

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next") ?? "/account";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Connexion impossible.");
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
        <label htmlFor="email" className="text-label font-medium">
          Adresse e-mail
        </label>
        <input
          id="email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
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
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className={`${inputClass} mt-1`}
        />
      </div>

      {error && (
        <p role="alert" className="rounded bg-signal/10 px-3 py-2 text-label text-signal">
          {error}
        </p>
      )}

      <button type="submit" disabled={pending} className={`${buttonClass("primary", "lg")} w-full`}>
        {pending ? <Loader2 size={16} className="animate-spin" /> : "Se connecter"}
      </button>
    </form>
  );
}

export function LoginCard() {
  return (
    <div className="w-full max-w-sm">
      <h1 className="text-h2">Connexion</h1>
      <p className="mt-2 text-body text-muted">
        Accédez à vos commandes, votre liste de favoris et votre adresse enregistrée.
      </p>
      <Suspense fallback={<div className="mt-6 h-40 animate-pulse rounded bg-sunk" />}>
        <LoginForm />
      </Suspense>
      <p className="mt-5 text-label text-muted">
        Pas encore de compte ?{" "}
        <Link href="/register" className="font-medium text-brand hover:underline">
          Créer un compte
        </Link>
      </p>
    </div>
  );
}
