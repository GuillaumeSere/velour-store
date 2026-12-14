import { StoreShell } from "@/components/store-shell";
import { CartView } from "@/components/cart-view";
import { getCurrentUser } from "@/lib/session";

export const dynamic = "force-dynamic";
export const metadata = { title: "Panier" };

export default async function CartPage() {
  const user = await getCurrentUser();
  return (
    <StoreShell>
      <div className="mx-auto max-w-shell px-4 py-10 sm:px-6">
        <h1 className="text-h1">Panier</h1>
        <p className="mt-2 text-body text-muted">
          Les articles restent dans votre panier 30 jours, même sans compte.
        </p>
        <div className="mt-8">
          <CartView signedIn={Boolean(user)} />
        </div>
      </div>
    </StoreShell>
  );
}
