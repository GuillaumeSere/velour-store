import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin, readJson, withAuth } from "@/lib/session";
import { ORDER_STATUS, ORDER_STATUS_LIST } from "@/lib/orders";
import { sendMail, orderStatusMail } from "@/lib/mail";
import { publicOrigin } from "@/lib/origin";

export const dynamic = "force-dynamic";

export const GET = withAuth(async (req: Request) => {
  await requireAdmin();
  const url = new URL(req.url);
  const status = url.searchParams.get("status");
  const q = url.searchParams.get("q");

  const where = {
    ...(status && ORDER_STATUS_LIST.includes(status as never)
      ? { status: status as never }
      : {}),
    ...(q
      ? {
          OR: [
            { orderNumber: { contains: q, mode: "insensitive" as const } },
            { email: { contains: q, mode: "insensitive" as const } },
          ],
        }
      : {}),
  };

  const orders = await prisma.order.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: 50,
    include: {
      user: { select: { name: true, email: true } },
      items: { select: { quantity: true } },
      _count: { select: { items: true } },
    },
  });

  return NextResponse.json({
    orders: orders.map((o) => ({
      id: o.id,
      orderNumber: o.orderNumber,
      status: o.status,
      total: Number(o.total),
      email: o.email,
      customer: o.user?.name ?? null,
      createdAt: o.createdAt.toISOString(),
      itemCount: o.items.reduce((s, i) => s + i.quantity, 0),
    })),
  });
});

const schema = z.object({
  id: z.string().min(1),
  status: z.enum(ORDER_STATUS_LIST as [string, ...string[]]),
  message: z.string().trim().max(200).optional(),
});

/**
 * Moves an order to a new status. The timeline event and the customer
 * notification are written with the status change, and the mail goes out after
 * the database commit.
 */
export const PATCH = withAuth(async (req: Request) => {
  await requireAdmin();
  const parsed = schema.safeParse(await readJson(req));
  if (!parsed.success) {
    return NextResponse.json({ error: "Statut invalide." }, { status: 400 });
  }

  const order = await prisma.order.findUnique({ where: { id: parsed.data.id } });
  if (!order) {
    return NextResponse.json({ error: "Commande introuvable." }, { status: 404 });
  }
  if (order.status === parsed.data.status) {
    return NextResponse.json({ ok: true, unchanged: true });
  }

  const status = parsed.data.status as keyof typeof ORDER_STATUS;
  const meta = ORDER_STATUS[status];
  const message = parsed.data.message?.trim() || meta.description;

  await prisma.$transaction(async (tx) => {
    await tx.order.update({
      where: { id: order.id },
      data: { status },
    });
    await tx.orderEvent.create({
      data: { orderId: order.id, status, message },
    });
    if (order.userId) {
      await tx.notification.create({
        data: {
          userId: order.userId,
          type: "order",
          title: `Commande ${order.orderNumber} — ${meta.label}`,
          body: message,
          orderId: order.id,
        },
      });
    }
  });

  if (order.userId) {
    await sendMail(
      orderStatusMail({
        to: order.email,
        orderNumber: order.orderNumber,
        statusLabel: meta.label,
        message,
        trackUrl: `${publicOrigin()}/account/orders/${order.orderNumber}`,
      }),
    );
  }

  return NextResponse.json({ ok: true });
});
