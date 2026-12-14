import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin, withAuth } from "@/lib/session";
import { toNumber } from "@/lib/format";

export const dynamic = "force-dynamic";

/** Customers with their order count and lifetime spend, derived from orders. */
export const GET = withAuth(async (req: Request) => {
  await requireAdmin();
  const q = new URL(req.url).searchParams.get("q") ?? undefined;

  const users = await prisma.user.findMany({
    where: {
      role: "CUSTOMER",
      ...(q
        ? {
            OR: [
              { email: { contains: q, mode: "insensitive" as const } },
              { name: { contains: q, mode: "insensitive" as const } },
            ],
          }
        : {}),
    },
    orderBy: { createdAt: "desc" },
    take: 100,
    select: {
      id: true,
      email: true,
      name: true,
      phone: true,
      createdAt: true,
      orders: {
        where: { status: { in: ["PAID", "PROCESSING", "SHIPPED", "DELIVERED"] } },
        select: { total: true },
      },
      _count: { select: { orders: true } },
    },
  });

  return NextResponse.json({
    customers: users.map((u) => ({
      id: u.id,
      email: u.email,
      name: u.name,
      phone: u.phone,
      createdAt: u.createdAt.toISOString(),
      orderCount: u._count.orders,
      lifetimeSpend: u.orders.reduce((sum, o) => sum + toNumber(o.total), 0),
    })),
  });
});
