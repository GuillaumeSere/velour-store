import { Prisma } from "@prisma/client";
import { prisma } from "./prisma";
import { toNumber } from "./format";

/**
 * Catalog reads for the storefront.
 *
 * Pages are server components and call these directly — no fetch round trip,
 * no second source of truth for a product's shape or price.
 */

export type SortKey = "relevance" | "price-asc" | "price-desc" | "newest" | "rating";

export type ProductQuery = {
  q?: string;
  category?: string;
  minPrice?: number;
  maxPrice?: number;
  minRating?: number;
  sort?: SortKey;
  page?: number;
  perPage?: number;
  featured?: boolean;
  onSale?: boolean;
};

export const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: "relevance", label: "Pertinence" },
  { value: "price-asc", label: "Prix croissant" },
  { value: "price-desc", label: "Prix décroissant" },
  { value: "newest", label: "Nouveautés" },
  { value: "rating", label: "Mieux notés" },
];

function orderFor(sort: SortKey = "relevance"): Prisma.ProductOrderByWithRelationInput[] {
  switch (sort) {
    case "price-asc":
      return [{ price: "asc" }];
    case "price-desc":
      return [{ price: "desc" }];
    case "newest":
      return [{ createdAt: "desc" }];
    case "rating":
      return [{ ratingAvg: "desc" }, { ratingCount: "desc" }];
    default:
      return [{ isFeatured: "desc" }, { ratingCount: "desc" }];
  }
}

export function buildWhere(query: ProductQuery): Prisma.ProductWhereInput {
  const where: Prisma.ProductWhereInput = { isActive: true };

  if (query.q) {
    where.OR = [
      { title: { contains: query.q, mode: "insensitive" } },
      { description: { contains: query.q, mode: "insensitive" } },
      { brand: { contains: query.q, mode: "insensitive" } },
    ];
  }
  if (query.category) where.category = { slug: query.category };
  if (query.featured) where.isFeatured = true;
  if (query.onSale) where.compareAtPrice = { not: null };
  if (query.minRating) where.ratingAvg = { gte: query.minRating };
  if (typeof query.minPrice === "number" || typeof query.maxPrice === "number") {
    where.price = {
      ...(typeof query.minPrice === "number" ? { gte: query.minPrice } : {}),
      ...(typeof query.maxPrice === "number" ? { lte: query.maxPrice } : {}),
    };
  }
  return where;
}

export async function listProducts(query: ProductQuery) {
  const page = Math.max(1, query.page ?? 1);
  const perPage = Math.min(48, Math.max(1, query.perPage ?? 12));
  const where = buildWhere(query);

  const [total, items] = await Promise.all([
    prisma.product.count({ where }),
    prisma.product.findMany({
      where,
      orderBy: orderFor(query.sort),
      skip: (page - 1) * perPage,
      take: perPage,
      include: { category: true },
    }),
  ]);

  return {
    items: items.map(serializeProduct),
    total,
    page,
    perPage,
    pageCount: Math.max(1, Math.ceil(total / perPage)),
  };
}

export async function getFeaturedProducts(take = 8) {
  const items = await prisma.product.findMany({
    where: { isActive: true, isFeatured: true },
    orderBy: [{ createdAt: "desc" }],
    take,
    include: { category: true },
  });
  return items.map(serializeProduct);
}

export async function getBestSellers(take = 6) {
  const items = await prisma.product.findMany({
    where: { isActive: true },
    orderBy: [{ ratingCount: "desc" }, { ratingAvg: "desc" }],
    take,
    include: { category: true },
  });
  return items.map(serializeProduct);
}

export async function getOnSaleProducts(take = 4) {
  const items = await prisma.product.findMany({
    where: { isActive: true, compareAtPrice: { not: null } },
    orderBy: [{ price: "asc" }],
    take,
    include: { category: true },
  });
  return items.map(serializeProduct);
}

export async function getCategories() {
  return prisma.category.findMany({
    orderBy: { sortOrder: "asc" },
    include: { _count: { select: { products: { where: { isActive: true } } } } },
  });
}

export async function getProductBySlug(slug: string) {
  const product = await prisma.product.findUnique({
    where: { slug },
    include: {
      category: true,
      variants: { orderBy: { label: "asc" } },
      reviews: {
        orderBy: { createdAt: "desc" },
        take: 20,
        include: { user: { select: { name: true } } },
      },
    },
  });
  if (!product) return null;
  return {
    ...serializeProduct(product),
    variants: product.variants.map((v) => ({
      id: v.id,
      label: v.label,
      sku: v.sku,
      stock: v.stock,
      priceDelta: toNumber(v.priceDelta),
    })),
    reviews: product.reviews.map((r) => ({
      id: r.id,
      rating: r.rating,
      title: r.title,
      body: r.body,
      createdAt: r.createdAt.toISOString(),
      author: r.user.name ?? "Client Vélour",
    })),
  };
}

export async function getRelatedProducts(categoryId: string, excludeId: string, take = 4) {
  const items = await prisma.product.findMany({
    where: { categoryId, isActive: true, id: { not: excludeId } },
    take,
    orderBy: { ratingCount: "desc" },
    include: { category: true },
  });
  return items.map(serializeProduct);
}

export async function getPriceBounds() {
  const agg = await prisma.product.aggregate({
    where: { isActive: true },
    _min: { price: true },
    _max: { price: true },
  });
  return {
    min: Math.floor(toNumber(agg._min.price)),
    max: Math.ceil(toNumber(agg._max.price)),
  };
}

/** Decimal and Date do not cross into client components, so flatten them here. */
export function serializeProduct<
  T extends {
    price: unknown;
    compareAtPrice: unknown;
    ratingAvg: number;
    createdAt?: Date;
    category?: { name: string; slug: string };
  },
>(product: T) {
  return {
    ...product,
    price: toNumber(product.price),
    compareAtPrice: product.compareAtPrice === null ? null : toNumber(product.compareAtPrice),
    createdAt: product.createdAt ? product.createdAt.toISOString() : undefined,
    category: product.category ?? undefined,
  };
}

export type SerializedProduct = Awaited<ReturnType<typeof listProducts>>["items"][number];
