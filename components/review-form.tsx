"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Star } from "lucide-react";
import { buttonClass, inputClass } from "./ui";

/**
 * Posting a review. One per shopper per product, enforced by a unique key in
 * the database — this form only reports it.
 */
export function ReviewForm({
  slug,
  signedIn,
  alreadyReviewed,
}: {
  slug: string;
  signedIn: boolean;
  alreadyReviewed: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  if (!signedIn) {
    return (
      <a href={`/login?next=/products/${slug}`} className={buttonClass("secondary", "md")}>
        Connectez-vous pour laisser un avis
      </a>
    );
  }

  if (alreadyReviewed) {
    return <p className="text-label text-muted">Vous avez déjà laissé un avis sur cet article.</p>;
  }

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className={buttonClass("secondary", "md")}>
        Écrire un avis
      </button>
    );
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      const res = await fetch(`/api/products/${slug}/reviews`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rating, title: title || undefined, body }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "L'avis n'a pas pu être enregistré.");
        return;
      }
      setOpen(false);
      setTitle("");
      setBody("");
      router.refresh();
    } finally {
      setPending(false);
    }
  }

  return (
    <form
      onSubmit={submit}
      className="w-full max-w-md rounded-lg border border-line bg-surface p-4"
    >
      <fieldset>
        <legend className="text-label font-medium">Votre note</legend>
        <div className="mt-1 flex gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setRating(n)}
              aria-label={`${n} sur 5`}
              aria-pressed={rating === n}
              className="p-0.5"
            >
              <Star
                size={22}
                fill={n <= rating ? "var(--brand)" : "var(--line)"}
                color={n <= rating ? "var(--brand)" : "var(--line)"}
              />
            </button>
          ))}
        </div>
      </fieldset>

      <label htmlFor="review-title" className="mt-3 block text-label font-medium">
        Titre (facultatif)
      </label>
      <input
        id="review-title"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        className={`${inputClass} mt-1`}
        maxLength={80}
      />

      <label htmlFor="review-body" className="mt-3 block text-label font-medium">
        Votre avis
      </label>
      <textarea
        id="review-body"
        required
        minLength={10}
        value={body}
        onChange={(e) => setBody(e.target.value)}
        className="mt-1 min-h-[90px] w-full rounded border border-line bg-surface px-3 py-2 text-body outline-none focus:border-brand"
        placeholder="Ce que vous en pensez après l'avoir utilisé…"
      />

      {error && (
        <p role="alert" className="mt-2 text-label text-signal">
          {error}
        </p>
      )}

      <div className="mt-3 flex gap-2">
        <button type="submit" disabled={pending} className={buttonClass("primary", "sm")}>
          {pending ? "Envoi…" : "Publier l'avis"}
        </button>
        <button type="button" onClick={() => setOpen(false)} className={buttonClass("ghost", "sm")}>
          Annuler
        </button>
      </div>
    </form>
  );
}
