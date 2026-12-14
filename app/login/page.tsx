import { redirect } from "next/navigation";
import { LoginCard } from "@/components/login-card";
import { StoreShell } from "@/components/store-shell";
import { getCurrentUser } from "@/lib/session";
import { BrandPanel } from "@/components/auth-panel";

export const dynamic = "force-dynamic";
export const metadata = { title: "Connexion" };

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) redirect("/account");

  return (
    <StoreShell>
      <div className="mx-auto grid max-w-shell gap-10 px-4 py-14 sm:px-6 md:grid-cols-2 md:items-center">
        <div className="flex justify-center md:justify-start">
          <LoginCard />
        </div>
        <BrandPanel
          title="Votre table, votre maison, vos commandes."
          body="Un compte Vélour conserve votre panier et vos favoris entre deux visites, et garde l'historique de chaque pièce livrée."
        />
      </div>
    </StoreShell>
  );
}
