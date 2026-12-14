"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

/**
 * The cart count in the header.
 *
 * The server is the source of truth; this only mirrors it so the badge can
 * update the instant something is added instead of waiting for a reload.
 */
type CartContextValue = {
  count: number;
  refresh: () => Promise<void>;
  setCount: (n: number) => void;
};

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({
  initialCount = 0,
  children,
}: {
  initialCount?: number;
  children: React.ReactNode;
}) {
  const [count, setCount] = useState(initialCount);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/cart", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as { count?: number };
      if (typeof data.count === "number") setCount(data.count);
    } catch {
      /* a stale badge is not worth an error screen */
    }
  }, []);

  useEffect(() => {
    if (initialCount === 0) void refresh();
  }, [initialCount, refresh]);

  const value = useMemo(() => ({ count, refresh, setCount }), [count, refresh]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside CartProvider");
  return ctx;
}
