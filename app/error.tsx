"use client";

import Link from "next/link";
import { buttonClass } from "@/components/ui";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto flex min-h-screen max-w-xl flex-col justify-center px-6">
      <p className="text-label uppercase tracking-[0.14em] text-muted">Une erreur est survenue</p>
      <h1 className="mt-3 text-h1">Quelque chose n&apos;a pas fonctionné.</h1>
      <p className="mt-3 text-body text-muted">
        Le panier et vos commandes sont intacts. Réessayez : si cela persiste, écrivez-nous à
        bonjour@example.com.
      </p>
      {error.digest && (
        <p className="mt-2 text-[0.75rem] text-faint">Référence technique : {error.digest}</p>
      )}
      <div className="mt-7 flex flex-wrap gap-3">
        <button type="button" onClick={reset} className={buttonClass("primary", "md")}>
          Réessayer
        </button>
        <Link href="/" className={buttonClass("secondary", "md")}>
          Retour à l&apos;accueil
        </Link>
      </div>
    </div>
  );
}
