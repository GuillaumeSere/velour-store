import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser, withAuth } from "@/lib/session";
import { toNumber } from "@/lib/format";

export const dynamic = "force-dynamic";

export const GET = withAuth(
  async (_req: Request, { params }: { params: { orderNumber: string } }) => {
    const user = await requireUser();
    const order = await prisma.order.findUnique({
      where: { orderNumber: params.orderNumber },
      include: { items: true, events: { orderBy: { createdAt: "asc" } } },
    });

    // Another shopper's order answers exactly like a missing one.
    if (!order || order.userId !== user.id) {
      return NextResponse.json({ error: "Commande introuvable." }, { status: 404 });
    }

    return NextResponse.json({
      order: {
        orderNumber: order.orderNumber,
        status: order.status,
        email: order.email,
        createdAt: order.createdAt.toISOString(),
        subtotal: toNumber(order.subtotal),
        discountTotal: toNumber(order.discountTotal),
        shippingTotal: toNumber(order.shippingTotal),
        total: toNumber(order.total),
        shippingAddress: order.shippingAddress,
        items: order.items.map((i) => ({
          title: i.title,
          variantLabel: i.variantLabel,
          unitPrice: toNumber(i.unitPrice),
          quantity: i.quantity,
          imageUrl: i.imageUrl,
        })),
        events: order.events.map((e) => ({
          status: e.status,
          message: e.message,
          createdAt: e.createdAt.toISOString(),
        })),
      },
    });
  },
);
