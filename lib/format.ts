/**
 * Money and date formatting.
 *
 * The business sits in Paris: every date renders in Europe/Paris and every
 * amount in EUR, whether the code runs on the server (UTC) or in the browser.
 * One place for it, so a printed total can never disagree with a cart total.
 */
export const CURRENCY = "EUR";
export const LOCALE = "fr-FR";
export const TIME_ZONE = "Europe/Paris";

const money = new Intl.NumberFormat(LOCALE, {
  style: "currency",
  currency: CURRENCY,
});

const moneyNoDecimals = new Intl.NumberFormat(LOCALE, {
  style: "currency",
  currency: CURRENCY,
  maximumFractionDigits: 0,
});

export function formatPrice(value: number | string | null | undefined): string {
  const n = typeof value === "string" ? Number(value) : value ?? 0;
  return money.format(Number.isFinite(n) ? (n as number) : 0);
}

export function formatPriceShort(value: number | string): string {
  return moneyNoDecimals.format(Number(value));
}

export function formatDate(value: Date | string): string {
  const d = typeof value === "string" ? new Date(value) : value;
  return d.toLocaleDateString(LOCALE, { timeZone: TIME_ZONE });
}

export function formatDateTime(value: Date | string): string {
  const d = typeof value === "string" ? new Date(value) : value;
  return d.toLocaleString(LOCALE, {
    timeZone: TIME_ZONE,
    day: "2-digit",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatRelative(value: Date | string): string {
  const d = typeof value === "string" ? new Date(value) : value;
  const diff = Date.now() - d.getTime();
  const mins = Math.round(diff / 60000);
  if (mins < 1) return "à l'instant";
  if (mins < 60) return `il y a ${mins} min`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `il y a ${hours} h`;
  const days = Math.round(hours / 24);
  if (days < 7) return `il y a ${days} j`;
  return formatDate(d);
}

/** Number of a stored Decimal, safe for arithmetic and JSON. */
export function toNumber(value: unknown): number {
  if (value === null || value === undefined) return 0;
  const n = typeof value === "number" ? value : Number(value.toString());
  return Number.isFinite(n) ? n : 0;
}
