import Link from "next/link";
import { SITE, COMMERCE } from "@/lib/settings";
import { formatPrice } from "@/lib/format";

/**
 * Store details come from lib/settings.ts — never retyped here, so the footer
 * can not drift from the contact page or the emails.
 */
export function SiteFooter({ categories }: { categories: { name: string; slug: string }[] }) {
  return (
    <footer className="mt-20 bg-brand text-brand-on">
      <div className="mx-auto grid max-w-shell gap-10 px-4 py-14 sm:px-6 md:grid-cols-4">
        <div className="md:col-span-2">
          <p className="text-[1.5rem] font-semibold tracking-tight">{SITE.name}</p>
          <p className="mt-2 max-w-sm text-body text-brand-on/80">
            {SITE.tagline}. Livraison offerte dès {formatPrice(COMMERCE.freeShippingThreshold)} d&apos;achat,
            expédition en 48 h depuis Paris.
          </p>
          <div className="mt-5 space-y-1 text-label text-brand-on/80">
            <p>{SITE.address.line1}</p>
            <p>
              {SITE.address.postalCode} {SITE.address.city}, {SITE.address.country}
            </p>
            <p>{SITE.hours}</p>
          </div>
        </div>

        <nav aria-label="Boutique">
          <p className="text-label font-medium">Boutique</p>
          <ul className="mt-3 space-y-2 text-label text-brand-on/80">
            <li>
              <Link href="/products" className="inline-flex min-h-[44px] items-center hover:text-brand-on">
                Tous les produits
              </Link>
            </li>
            {categories.slice(0, 5).map((c) => (
              <li key={c.slug}>
                <Link href={`/products?category=${c.slug}`} className="inline-flex min-h-[44px] items-center hover:text-brand-on">
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label="Compte">
          <p className="text-label font-medium">Votre compte</p>
          <ul className="mt-3 space-y-2 text-label text-brand-on/80">
            <li>
              <Link href="/account" className="inline-flex min-h-[44px] items-center hover:text-brand-on">
                Mon compte
              </Link>
            </li>
            <li>
              <Link href="/account/orders" className="inline-flex min-h-[44px] items-center hover:text-brand-on">
                Mes commandes
              </Link>
            </li>
            <li>
              <Link href="/wishlist" className="inline-flex min-h-[44px] items-center hover:text-brand-on">
                Mes favoris
              </Link>
            </li>
            <li>
              <Link href="/cart" className="inline-flex min-h-[44px] items-center hover:text-brand-on">
                Mon panier
              </Link>
            </li>
            <li className="pt-2 text-brand-on/60">{SITE.email}</li>
          </ul>
        </nav>
      </div>

      <div className="border-t border-brand-on/15">
        <div className="mx-auto flex max-w-shell flex-col gap-1 px-4 py-5 text-[0.75rem] text-brand-on/60 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>
            © {new Date().getFullYear()} {SITE.name}. Illustrations des produits composées pour ce catalogue.
          </p>
          <p>Prix TTC, TVA {Math.round(COMMERCE.taxRate * 100)} % incluse. Paiement de démonstration.</p>
        </div>
      </div>
    </footer>
  );
}
