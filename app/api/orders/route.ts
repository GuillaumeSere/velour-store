import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser, withAuth } from "@/lib/session";
import { toNumber } from "@/lib/format";

export const dynamic = "force-dynamic";

/** The signed-in shopper's own orders. Scoped by userId, always. */
export const GET = withAuth(async () => {
  const user = await requireUser();
  const orders = await prisma.order.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    include: { items: { select: { title: true, quantity: true, imageUrl: true } } },
  });

  return NextResponse.json({
    orders: orders.map((order) => ({
      id: order.id,
      orderNumber: order.orderNumber,
      status: order.status,
      total: toNumber(order.total),
      createdAt: order.createdAt.toISOString(),
      itemCount: order.items.reduce((sum, i) => sum + i.quantity, 0),
      preview: order.items.slice(0, 3).map((i) => ({ title: i.title, imageUrl: i.imageUrl })),
    })),
  });
});
