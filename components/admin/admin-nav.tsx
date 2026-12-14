"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  Boxes,
  LayoutGrid,
  Package,
  Percent,
  ShoppingCart,
  Users,
  LogOut,
  Store,
} from "lucide-react";

const LINKS = [
  { href: "/admin", label: "Tableau de bord", icon: BarChart3 },
  { href: "/admin/products", label: "Produits", icon: Package },
  { href: "/admin/categories", label: "Rayons", icon: LayoutGrid },
  { href: "/admin/orders", label: "Commandes", icon: ShoppingCart },
  { href: "/admin/discounts", label: "Codes promo", icon: Percent },
  { href: "/admin/customers", label: "Clients", icon: Users },
];

export function AdminNav({ name }: { name: string }) {
  const pathname = usePathname();
  const router = useRouter();

  async function signOut() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  return (
    <aside className="hidden w-60 shrink-0 border-r border-line bg-surface md:flex md:flex-col">
      <div className="flex h-14 items-center gap-2 border-b border-line px-4">
        <Boxes size={18} className="text-brand" />
        <span className="text-body font-semibold">Vélour</span>
        <span className="rounded bg-brand-soft px-1.5 py-0.5 text-[0.625rem] font-medium uppercase text-brand">
          admin
        </span>
      </div>

      <nav className="flex-1 space-y-0.5 p-2" aria-label="Administration">
        {LINKS.map(({ href, label, icon: Icon }) => {
          const active = href === "/admin" ? pathname === href : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-2.5 rounded px-2.5 py-2 text-label transition-colors ${
                active ? "bg-brand-soft font-medium text-brand" : "text-muted hover:bg-sunk hover:text-ink"
              }`}
            >
              <Icon size={16} />
              {label}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-line p-2">
        <p className="truncate px-2.5 py-1 text-[0.75rem] text-faint">{name}</p>
        <Link
          href="/"
          className="flex items-center gap-2.5 rounded px-2.5 py-2 text-label text-muted hover:bg-sunk hover:text-ink"
        >
          <Store size={16} /> Boutique
        </Link>
        <button
          type="button"
          onClick={signOut}
          className="flex w-full items-center gap-2.5 rounded px-2.5 py-2 text-left text-label text-muted hover:bg-sunk hover:text-ink"
        >
          <LogOut size={16} /> Se déconnecter
        </button>
      </div>
    </aside>
  );
}
