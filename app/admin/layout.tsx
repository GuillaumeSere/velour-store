import { redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentUser } from "@/lib/session";
import { AdminNav } from "@/components/admin/admin-nav";

export const dynamic = "force-dynamic";

/**
 * Role gate for the whole admin area. Checked on the server for every request,
 * not just at the middleware cookie level — a signed-in customer must be
 * refused here even though their cookie is perfectly valid.
 */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/admin");
  if (user.role !== "ADMIN") redirect("/account");

  return (
    <div className="flex min-h-screen bg-canvas">
      <AdminNav name={user.name ?? user.email} />
      <div className="min-w-0 flex-1">
        <header className="flex h-14 items-center justify-between border-b border-line bg-surface px-5">
          <Link href="/admin" className="text-body font-medium">
            Administration
          </Link>
          <Link href="/" className="text-label text-muted hover:text-ink">
            ← Retour à la boutique
          </Link>
        </header>
        <main className="px-5 py-6">{children}</main>
      </div>
    </div>
  );
}
