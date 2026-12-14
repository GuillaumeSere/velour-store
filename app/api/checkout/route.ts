import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser, readJson, withAuth } from "@/lib/session";
import { resolveCart } from "@/lib/cart";
import { placeOrder } from "@/lib/checkout";
import { sendMail, orderConfirmationMail } from "@/lib/mail";
import { publicOrigin } from "@/lib/origin";
import { formatPrice } from "@/lib/format";

export const dynamic = "force-dynamic";

const schema = z.object({
  email: z.string().email("Adresse e-mail invalide."),
  saveAddress: z.boolean().optional().default(false),
  address: z.object({
    fullName: z.string().trim().min(2, "Indiquez le nom du destinataire."),
    line1: z.string().trim().min(4, "Indiquez l'adresse."),
    line2: z.string().trim().optional().nullable(),
    city: z.string().trim().min(2, "Indiquez la ville."),
    postalCode: z.string().trim().regex(/^\d{4,6}$/, "Code postal invalide."),
    country: z.string().trim().default("France"),
    phone: z.string().trim().min(6, "Numéro de téléphone requis pour la livraison."),
  }),
  card: z.object({
    number: z.string().trim().min(12),
    expiry: z.string().trim().min(4),
    cvc: z.string().trim().min(3),
    name: z.string().trim().min(2),
  }),
});

/**
 * Places the order, then sends the confirmation.
 *
 * The order is committed before any mail is attempted, and a mail failure is
 * never allowed to turn a paid order into an error for the customer.
 */
export const POST = withAuth(async (req: Request) => {
  const user = await requireUser();
  const parsed = schema.safeParse(await readJson(req));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Informations incomplètes." },
      { status: 400 },
    );
  }

  const cart = await resolveCart({ userId: user.id, create: false });
  if (!cart) {
    return NextResponse.json({ error: "Votre panier est vide." }, { status: 409 });
  }

  const result = await placeOrder({
    userId: user.id,
    cartId: cart.id,
    email: parsed.data.email.trim().toLowerCase(),
    address: parsed.data.address,
    card: parsed.data.card,
  });

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  // Saving the address is best-effort; a failure here must not undo the order.
  if (parsed.data.saveAddress) {
    await prisma.address
      .create({
        data: {
          userId: user.id,
          fullName: parsed.data.address.fullName,
          line1: parsed.data.address.line1,
          line2: parsed.data.address.line2 || null,
          city: parsed.data.address.city,
          postalCode: parsed.data.address.postalCode,
          country: parsed.data.address.country,
          phone: parsed.data.address.phone,
        },
      })
      .catch(() => undefined);
  }

  // Confirmation mail, outside the transaction and never awaited into failure.
  const order = await prisma.order.findUnique({
    where: { id: result.orderId },
    include: { items: true },
  });

  if (order) {
    const address = parsed.data.address;
    await sendMail(
      orderConfirmationMail({
        to: order.email,
        orderNumber: order.orderNumber,
        total: formatPrice(Number(order.total)),
        lines: order.items.map((i) => ({
          title: i.title,
          quantity: i.quantity,
          price: formatPrice(Number(i.unitPrice) * i.quantity),
        })),
        shippingAddress: `${address.fullName}, ${address.line1}, ${address.postalCode} ${address.city}`,
        trackUrl: `${publicOrigin()}/account/orders/${order.orderNumber}`,
      }),
    );
  }

  return NextResponse.json({
    ok: true,
    orderNumber: result.orderNumber,
    total: result.total,
  });
});
