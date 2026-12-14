"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  Heart,
  Menu,
  Search,
  ShoppingBag,
  User,
  X,
  ChevronDown,
  LayoutDashboard,
  LogOut,
  Package,
} from "lucide-react";
import { useCart } from "./cart-provider";
import { NotificationBell } from "./notification-bell";

export type HeaderUser = {
  id: string;
  name: string | null;
  email: string;
  role: "CUSTOMER" | "ADMIN";
} | null;

export type HeaderCategory = { name: string; slug: string };

export function SiteHeader({
  user,
  categories,
}: {
  user: HeaderUser;
  categories: HeaderCategory[];
}) {
  const { count } = useCart();
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMobileOpen(false);
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    function onClick(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  function submitSearch(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = query.trim();
    router.push(trimmed ? `/products?q=${encodeURIComponent(trimmed)}` : "/products");
    setMobileOpen(false);
  }

  async function signOut() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-surface/95 backdrop-blur supports-[backdrop-filter]:bg-surface/80">
      <div className="mx-auto flex h-16 max-w-shell items-center gap-3 px-4 sm:px-6">
        <button
          type="button"
          className="grid h-11 w-11 place-items-center rounded text-ink lg:hidden"
          aria-label="Ouvrir le menu"
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen((v) => !v)}
        >
          {mobileOpen ? <X size={20} /> : <Menu size={20} />}
        </button>

        <Link href="/" className="shrink-0 text-[1.35rem] font-semibold tracking-tight">
          Vélour
        </Link>

        <nav className="ml-4 hidden items-center gap-1 lg:flex" aria-label="Catégories">
          <Link
            href="/products"
            className="rounded px-3 py-3 text-label text-muted transition-colors hover:bg-sunk hover:text-ink"
          >
            Tous les produits
          </Link>
          {categories.slice(0, 4).map((c) => (
            <Link
              key={c.slug}
              href={`/products?category=${c.slug}`}
              className="rounded px-3 py-3 text-label text-muted transition-colors hover:bg-sunk hover:text-ink"
            >
              {c.name}
            </Link>
          ))}
        </nav>

        <form
          onSubmit={submitSearch}
          className="ml-auto hidden max-w-xs flex-1 items-center gap-2 rounded border border-line bg-canvas px-3 lg:flex"
          role="search"
        >
          <Search size={16} className="text-faint" aria-hidden="true" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Rechercher…"
            aria-label="Rechercher un produit"
            className="h-9 w-full min-w-0 bg-transparent text-label outline-none placeholder:text-faint"
          />
        </form>

        <div className="ml-auto flex items-center gap-1 sm:ml-0">
          <NotificationBell signedIn={Boolean(user)} />
          <Link
            href="/wishlist"
            className="hidden h-10 w-10 place-items-center rounded text-ink transition-colors hover:bg-sunk sm:grid"
            aria-label="Mes favoris"
          >
            <Heart size={19} />
          </Link>

          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              className="flex h-10 items-center gap-1.5 rounded px-2 text-ink transition-colors hover:bg-sunk"
              aria-expanded={menuOpen}
              aria-label={user ? `Compte de ${user.name ?? user.email}` : "Se connecter"}
            >
              <User size={19} />
              <ChevronDown size={14} className="hidden text-faint sm:block" />
            </button>
            {menuOpen && (
              <div className="fade-in absolute right-0 top-12 w-56 rounded-lg border border-line bg-surface p-1.5 shadow-[0_8px_30px_oklch(0.22_0.01_210/0.10)]">
                {user ? (
                  <>
                    <div className="px-3 pb-2 pt-1">
                      <p className="truncate text-label font-medium">{user.name ?? "Mon compte"}</p>
                      <p className="truncate text-[0.75rem] text-muted">{user.email}</p>
                    </div>
                    <MenuLink href="/account" icon={<User size={16} />} onClick={() => setMenuOpen(false)}>
                      Mon compte
                    </MenuLink>
                    <MenuLink href="/account/orders" icon={<Package size={16} />} onClick={() => setMenuOpen(false)}>
                      Mes commandes
                    </MenuLink>
                    <MenuLink href="/wishlist" icon={<Heart size={16} />} onClick={() => setMenuOpen(false)}>
                      Mes favoris
                    </MenuLink>
                    {user.role === "ADMIN" && (
                      <MenuLink href="/admin" icon={<LayoutDashboard size={16} />} onClick={() => setMenuOpen(false)}>
                        Administration
                      </MenuLink>
                    )}
                    <button
                      type="button"
                      onClick={signOut}
                      className="flex w-full items-center gap-2 rounded px-3 py-2 text-left text-label text-muted transition-colors hover:bg-sunk hover:text-ink"
                    >
                      <LogOut size={16} /> Se déconnecter
                    </button>
                  </>
                ) : (
                  <>
                    <p className="px-3 pb-2 pt-1 text-label text-muted">
                      Connectez-vous pour suivre vos commandes.
                    </p>
                    <MenuLink href="/login" icon={<User size={16} />} onClick={() => setMenuOpen(false)}>
                      Se connecter
                    </MenuLink>
                    <MenuLink href="/register" icon={<User size={16} />} onClick={() => setMenuOpen(false)}>
                      Créer un compte
                    </MenuLink>
                  </>
                )}
              </div>
            )}
          </div>

          <Link
            href="/cart"
            className="relative grid h-10 w-10 place-items-center rounded text-ink transition-colors hover:bg-sunk"
            aria-label={`Panier, ${count} article${count > 1 ? "s" : ""}`}
          >
            <ShoppingBag size={19} />
            {count > 0 && (
              <span className="absolute right-0.5 top-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-brand px-1 text-[0.6875rem] font-semibold tabular text-brand-on">
                {count > 99 ? "99+" : count}
              </span>
            )}
          </Link>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-line bg-surface px-4 pb-4 pt-3 lg:hidden">
          <form onSubmit={submitSearch} className="mb-3 flex items-center gap-2 rounded border border-line bg-canvas px-3">
            <Search size={16} className="text-faint" aria-hidden="true" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Rechercher un produit"
              aria-label="Rechercher un produit"
              className="h-10 w-full bg-transparent text-body outline-none placeholder:text-faint"
            />
          </form>
          <nav className="grid gap-0.5" aria-label="Catégories">
            <Link href="/products" className="rounded px-2 py-2.5 text-body hover:bg-sunk">
              Tous les produits
            </Link>
            {categories.map((c) => (
              <Link key={c.slug} href={`/products?category=${c.slug}`} className="rounded px-2 py-2.5 text-body hover:bg-sunk">
                {c.name}
              </Link>
            ))}
            <Link href="/wishlist" className="rounded px-2 py-2.5 text-body hover:bg-sunk">
              Mes favoris
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}

function MenuLink({
  href,
  icon,
  children,
  onClick,
}: {
  href: string;
  icon: React.ReactNode;
  children: React.ReactNode;
  onClick?: () => void;
}) {
  return (
    <Link
      href={href}
      onClick={onClick}
      className="flex items-center gap-2 rounded px-3 py-3 text-label text-muted transition-colors hover:bg-sunk hover:text-ink"
    >
      {icon}
      {children}
    </Link>
  );
}
