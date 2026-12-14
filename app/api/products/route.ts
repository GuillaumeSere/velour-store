import { NextResponse } from "next/server";
import { listProducts, type SortKey } from "@/lib/catalog";

export const dynamic = "force-dynamic";

/**
 * Catalog JSON for client-side refetches (admin pickers, filters typed fast).
 * The catalogue page itself queries lib/catalog on the server.
 */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const num = (key: string) => {
    const raw = url.searchParams.get(key);
    if (raw === null || raw === "") return undefined;
    const n = Number(raw);
    return Number.isFinite(n) ? n : undefined;
  };

  const result = await listProducts({
    q: url.searchParams.get("q") ?? undefined,
    category: url.searchParams.get("category") ?? undefined,
    sort: (url.searchParams.get("sort") as SortKey) ?? "relevance",
    page: num("page") ?? 1,
    perPage: num("perPage") ?? 12,
    minPrice: num("minPrice"),
    maxPrice: num("maxPrice"),
    minRating: num("minRating"),
    featured: url.searchParams.get("featured") === "1" || undefined,
    onSale: url.searchParams.get("sale") === "1" || undefined,
  });

  return NextResponse.json(result);
}
