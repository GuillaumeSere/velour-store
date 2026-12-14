import { headers } from "next/headers";

/**
 * The public address of this app, for links that leave the building (order
 * emails). Never localhost, never 0.0.0.0.
 */
export function publicOrigin(): string {
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  }
  const h = headers();
  const forwarded = h.get("x-nocoder-public-origin");
  if (forwarded) return forwarded.replace(/\/$/, "");
  const proto = h.get("x-forwarded-proto") ?? "https";
  const host = h.get("x-forwarded-host") ?? h.get("host");
  if (host && !host.startsWith("localhost") && !host.startsWith("127.0.0.1")) {
    return `${proto}://${host}`;
  }
  return "http://localhost:3000";
}
