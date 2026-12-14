/**
 * Simulated payment provider.
 *
 * Kept behind this interface so swapping in a real PSP is one file's work. It
 * validates the card shape, refuses obviously invalid numbers, and returns a
 * reference. No card data is stored or logged — only the last four digits and
 * the reference.
 */
export type CardInput = {
  number: string;
  expiry: string;
  cvc: string;
  name: string;
};

export type PaymentResult =
  | { ok: true; reference: string; last4: string }
  | { ok: false; error: string };

export function validateCard(card: CardInput): string | null {
  const digits = card.number.replace(/\s+/g, "");
  if (!/^\d{13,19}$/.test(digits)) return "Le numéro de carte est invalide.";
  if (!luhn(digits)) return "Ce numéro de carte n'est pas valide.";
  if (!/^\d{2}\s?\/\s?\d{2}$/.test(card.expiry.trim()))
    return "La date d'expiration doit être au format MM/AA.";
  const [mm, yy] = card.expiry.split("/").map((p) => Number(p.trim()));
  if (mm < 1 || mm > 12) return "Le mois d'expiration est invalide.";
  const now = new Date();
  const exp = new Date(2000 + yy, mm, 1);
  if (exp <= now) return "Cette carte est expirée.";
  if (!/^\d{3,4}$/.test(card.cvc.trim())) return "Le code de sécurité est invalide.";
  if (card.name.trim().length < 2) return "Le nom du porteur est requis.";
  return null;
}

/** A card ending 0000 is declined, so the failure path is testable. */
export async function chargeCard(
  card: CardInput,
  amount: number,
): Promise<PaymentResult> {
  const problem = validateCard(card);
  if (problem) return { ok: false, error: problem };

  const digits = card.number.replace(/\s+/g, "");
  if (digits.endsWith("0000")) {
    return { ok: false, error: "Paiement refusé par la banque. Essayez une autre carte." };
  }
  if (amount <= 0) {
    return { ok: false, error: "Le montant à régler est invalide." };
  }

  return {
    ok: true,
    reference: `sim_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`,
    last4: digits.slice(-4),
  };
}

function luhn(value: string): boolean {
  let sum = 0;
  let alternate = false;
  for (let i = value.length - 1; i >= 0; i--) {
    let n = Number(value[i]);
    if (alternate) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
    alternate = !alternate;
  }
  return sum % 10 === 0;
}
