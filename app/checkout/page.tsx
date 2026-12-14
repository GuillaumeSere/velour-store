import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { resolveCart } from "@/lib/cart";
import { StoreShell } from "@/components/store-shell";
import { CheckoutForm } from "@/components/checkout-form";
import Link from "next/link";
import { buttonClass } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Commande" };

export default async function CheckoutPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/checkout");

  const [cart, addresses] = await Promise.all([
    resolveCart({ userId: user.id, create: false }),
    prisma.address.findMany({
      where: { userId: user.id },
      orderBy: [{ isDefault: "desc" }, { id: "asc" }],
    }),
  ]);

  const items = cart
    ? await prisma.cartItem.count({ where: { cartId: cart.id } })
    : 0;

  if (!cart || items === 0) {
    return (
      <StoreShell>
        <div className="mx-auto max-w-shell px-4 py-20 text-center sm:px-6">
          <h1 className="text-h2">Votre panier est vide</h1>
          <p className="mt-2 text-body text-muted">
            Ajoutez une pièce au panier avant de passer commande.
          </p>
          <Link href="/products" className={`${buttonClass("primary", "md")} mt-6`}>
            Voir le catalogue
          </Link>
        </div>
      </StoreShell>
    );
  }

  return (
    <StoreShell>
      <div className="mx-auto max-w-shell px-4 py-10 sm:px-6">
        <h1 className="text-h1">Commande</h1>
        <p className="mt-2 text-body text-muted">
          Trois étapes, et c&apos;est parti. Vous recevrez la confirmation par e-mail.
        </p>
        <div className="mt-8">
          <CheckoutForm
            email={user.email}
            addresses={addresses.map((a) => ({
              id: a.id,
              fullName: a.fullName,
              line1: a.line1,
              line2: a.line2,
              city: a.city,
              postalCode: a.postalCode,
              country: a.country,
              phone: a.phone,
              isDefault: a.isDefault,
            }))}
          />
        </div>
      </div>
    </StoreShell>
  );
}
