"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Heart, Loader2 } from "lucide-react";

/**
 * The heart used on cards and the product page. Unsigned visitors are sent to
 * sign in rather than given a silent failure.
 */
export function WishlistButton({
  productId,
  initialFavourited,
  signedIn,
  variant = "icon",
}: {
  productId: string;
  initialFavourited: boolean;
  signedIn: boolean;
  variant?: "icon" | "full";
}) {
  const router = useRouter();
  const [favourited, setFavourited] = useState(initialFavourited);
  const [pending, setPending] = useState(false);

  async function toggle(event: React.MouseEvent) {
    event.preventDefault();
    event.stopPropagation();
    if (!signedIn) {
      router.push("/login?next=/wishlist");
      return;
    }
    setPending(true);
    try {
      const res = await fetch("/api/wishlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId }),
      });
      if (res.ok) {
        const data = (await res.json()) as { favourited: boolean };
        setFavourited(data.favourited);
        router.refresh();
      }
    } finally {
      setPending(false);
    }
  }

  if (variant === "full") {
    return (
      <button
        type="button"
        onClick={toggle}
        disabled={pending}
        aria-pressed={favourited}
        className="inline-flex h-11 items-center justify-center gap-2 rounded border border-line bg-surface px-4 text-label transition-colors hover:border-ink/40"
      >
        {pending ? (
          <Loader2 size={16} className="animate-spin" />
        ) : (
          <Heart size={16} fill={favourited ? "var(--signal)" : "none"} color={favourited ? "var(--signal)" : "currentColor"} />
        )}
        {favourited ? "Dans mes favoris" : "Ajouter aux favoris"}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={pending}
      aria-label={favourited ? "Retirer des favoris" : "Ajouter aux favoris"}
      aria-pressed={favourited}
      className="grid h-9 w-9 place-items-center rounded-full bg-surface/90 text-ink backdrop-blur transition-transform hover:scale-105"
    >
      {pending ? (
        <Loader2 size={15} className="animate-spin" />
      ) : (
        <Heart
          size={15}
          fill={favourited ? "var(--signal)" : "none"}
          color={favourited ? "var(--signal)" : "currentColor"}
        />
      )}
    </button>
  );
}
