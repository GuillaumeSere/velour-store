import { redirect } from "next/navigation";
import { RegisterCard } from "@/components/register-card";
import { StoreShell } from "@/components/store-shell";
import { getCurrentUser } from "@/lib/session";
import { BrandPanel } from "@/components/auth-panel";

export const dynamic = "force-dynamic";
export const metadata = { title: "Créer un compte" };

export default async function RegisterPage() {
  const user = await getCurrentUser();
  if (user) redirect("/account");

  return (
    <StoreShell>
      <div className="mx-auto grid max-w-shell gap-10 px-4 py-14 sm:px-6 md:grid-cols-2 md:items-center">
        <div className="flex justify-center md:justify-start">
          <RegisterCard />
        </div>
        <BrandPanel
          title="Un compte, et vos favoris vous suivent."
          body="Créez votre compte en une minute : vos favoris, votre adresse et l'historique de vos commandes restent à portée."
        />
      </div>
    </StoreShell>
  );
}
