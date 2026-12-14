import { SITE } from "./settings";

/**
 * Transactional mail through the app-mail relay.
 *
 * Never throws: an order must never be rolled back because a mail service was
 * slow or refused. Failures are logged and the caller carries on.
 */
type MailPayload = {
  to: string;
  subject: string;
  text: string;
  replyTo?: string;
};

export async function sendMail(payload: MailPayload): Promise<boolean> {
  const url = process.env.NOCODER_MAIL_URL;
  const token = process.env.NOCODER_MAIL_TOKEN;

  if (!url || !token) {
    console.warn("[mail] relay not configured — skipped:", payload.subject);
    return false;
  }

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        to: payload.to,
        subject: payload.subject,
        text: payload.text,
        fromName: SITE.name,
        replyTo: payload.replyTo ?? SITE.email,
      }),
      signal: AbortSignal.timeout(8000),
    });

    if (!response.ok) {
      console.warn("[mail] relay refused:", response.status, await safeText(response));
      return false;
    }
    return true;
  } catch (error) {
    console.warn("[mail] send failed:", (error as Error).message);
    return false;
  }
}

async function safeText(response: Response) {
  try {
    return (await response.text()).slice(0, 200);
  } catch {
    return "";
  }
}

/** The order confirmation a customer keeps. Plain text, one recipient. */
export function orderConfirmationMail(args: {
  to: string;
  orderNumber: string;
  total: string;
  lines: { title: string; quantity: number; price: string }[];
  shippingAddress: string;
  trackUrl: string;
}): MailPayload {
  const lines = args.lines
    .map((l) => `  ${l.quantity} × ${l.title} — ${l.price}`)
    .join("\n");

  return {
    to: args.to,
    subject: `Votre commande ${args.orderNumber} est confirmée`,
    text: [
      `Bonjour,`,
      ``,
      `Nous avons bien reçu votre paiement et votre commande ${args.orderNumber} est confirmée.`,
      ``,
      `Votre commande :`,
      lines,
      ``,
      `Total réglé : ${args.total}`,
      `Livraison : ${args.shippingAddress}`,
      ``,
      `Suivre votre commande : ${args.trackUrl}`,
      ``,
      `Merci de votre confiance,`,
      SITE.name,
      `${SITE.address.line1}, ${SITE.address.postalCode} ${SITE.address.city}`,
      SITE.hours,
    ].join("\n"),
  };
}

/** Shipping update, sent when an admin moves the order forward. */
export function orderStatusMail(args: {
  to: string;
  orderNumber: string;
  statusLabel: string;
  message: string;
  trackUrl: string;
}): MailPayload {
  return {
    to: args.to,
    subject: `Commande ${args.orderNumber} — ${args.statusLabel}`,
    text: [
      `Bonjour,`,
      ``,
      args.message,
      ``,
      `Suivre votre commande : ${args.trackUrl}`,
      ``,
      SITE.name,
    ].join("\n"),
  };
}
