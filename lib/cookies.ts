import { headers } from "next/headers";

/**
 * Whether the current request arrived over HTTPS.
 *
 * Session cookies are marked Secure only when they really are on HTTPS: this
 * app is served over http inside the workspace and over https through the
 * preview/deploy proxy, and a Secure cookie on http is silently dropped by the
 * browser (and by curl), which looks exactly like a broken login.
 */
export function isSecureRequest(): boolean {
  if (process.env.VERCEL_ENV) return true;
  const h = headers();
  const origin = h.get("x-nocoder-public-origin");
  if (origin) return origin.startsWith("https://");
  const proto =
    h.get("x-forwarded-proto")?.split(",")[0]?.trim() ?? h.get("x-forwarded-protocol");
  if (proto) return proto === "https";
  return false;
}

/** The shared cookie options for session and cart cookies. */
export function cookieOptions(maxAgeSeconds: number) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: isSecureRequest(),
    path: "/",
    maxAge: maxAgeSeconds,
  };
}
