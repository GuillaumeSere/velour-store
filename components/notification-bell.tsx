"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, Check } from "lucide-react";
import { formatRelative } from "@/lib/format";

type Notification = {
  id: string;
  type: string;
  title: string;
  body: string;
  read: boolean;
  createdAt: string;
};

/**
 * The header bell. Polls every 60 s so a shipping update reaches an open tab
 * without a reload, and re-polls whenever the route changes.
 */
export function NotificationBell({ signedIn }: { signedIn: boolean }) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Notification[]>([]);
  const [unread, setUnread] = useState(0);
  const pathname = usePathname();

  async function load() {
    if (!signedIn) return;
    try {
      const res = await fetch("/api/notifications", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as { notifications: Notification[]; unread: number };
      setItems(data.notifications);
      setUnread(data.unread);
    } catch {
      /* the bell is not worth an error toast */
    }
  }

  useEffect(() => {
    void load();
    if (!signedIn) return;
    const timer = setInterval(() => void load(), 60_000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signedIn, pathname]);

  async function markAllRead() {
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ all: true }),
    });
    await load();
  }

  if (!signedIn) return null;

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={`Notifications${unread > 0 ? `, ${unread} non lues` : ""}`}
        aria-expanded={open}
        className="relative grid h-10 w-10 place-items-center rounded text-ink transition-colors hover:bg-sunk"
      >
        <Bell size={19} />
        {unread > 0 && (
          <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-signal" />
        )}
      </button>

      {open && (
        <div className="fade-in absolute right-0 top-12 z-50 w-80 rounded-lg border border-line bg-surface shadow-[0_8px_30px_oklch(0.22_0.01_210/0.10)]">
          <div className="flex items-center justify-between border-b border-line px-4 py-2.5">
            <p className="text-label font-medium">Notifications</p>
            {unread > 0 && (
              <button
                type="button"
                onClick={markAllRead}
                className="inline-flex items-center gap-1 text-[0.75rem] text-brand hover:underline"
              >
                <Check size={12} /> Tout marquer lu
              </button>
            )}
          </div>
          <ul className="max-h-80 overflow-y-auto">
            {items.length === 0 && (
              <li className="px-4 py-8 text-center text-label text-muted">
                Aucune notification pour le moment.
              </li>
            )}
            {items.map((n) => (
              <li
                key={n.id}
                className={`border-b border-line px-4 py-3 last:border-0 ${
                  n.read ? "" : "bg-brand-soft/40"
                }`}
              >
                <p className="text-label font-medium">{n.title}</p>
                <p className="mt-0.5 text-[0.75rem] text-muted">{n.body}</p>
                <p className="mt-1 text-[0.6875rem] text-faint">{formatRelative(n.createdAt)}</p>
              </li>
            ))}
          </ul>
          <div className="border-t border-line px-4 py-2">
            <Link
              href="/account/orders"
              onClick={() => setOpen(false)}
              className="text-[0.75rem] text-brand hover:underline"
            >
              Voir mes commandes
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
