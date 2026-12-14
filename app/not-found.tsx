import Link from "next/link";
import { StoreShell } from "@/components/store-shell";
import { buttonClass } from "@/components/ui";

export default function NotFound() {
  return (
    <StoreShell>
      <div className="mx-auto flex max-w-xl flex-col items-start px-4 py-24 sm:px-6">
        <p className="text-label uppercase tracking-[0.14em] text-muted">Erreur 404</p>
        <h1 className="mt-3 text-h1">Cette page n&apos;existe pas.</h1>
        <p className="mt-3 text-body text-muted">
          Le lien est peut-être ancien, ou la pièce n&apos;est plus au catalogue. Le reste de la
          maison vous attend.
        </p>
        <div className="mt-7 flex flex-wrap gap-3">
          <Link href="/products" className={buttonClass("primary", "md")}>
            Voir le catalogue
          </Link>
          <Link href="/" className={buttonClass("secondary", "md")}>
            Retour à l&apos;accueil
          </Link>
        </div>
      </div>
    </StoreShell>
  );
}
