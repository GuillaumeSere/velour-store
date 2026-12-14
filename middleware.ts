import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { verifyTokenEdge } from "@/lib/edge-auth";

/**
 * Route protection. Runs on the EDGE runtime, so it uses jose — see
 * lib/edge-auth.ts for why jsonwebtoken cannot be used here.
 *
 * This guards PAGES only. Each API route must still call requireUser() /
 * requireAdmin() itself, because middleware alone cannot scope a query to its
 * owner.
 */
const PROTECTED = ["/account", "/checkout", "/wishlist", "/admin"];

/**
 * Always reachable, whatever PROTECTED says. Checked FIRST, so a redirect loop
 * cannot happen if a protected prefix ever covers the sign-in pages.
 */
const ALWAYS_PUBLIC = [
  "/signin",
  "/signup",
  "/login",
  "/register",
  "/checkout/success",
];

const SIGN_IN_PATH = "/login";

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (ALWAYS_PUBLIC.some((p) => pathname === p || pathname.startsWith(p + "/"))) {
    return NextResponse.next();
  }
  if (!PROTECTED.some((p) => pathname === p || pathname.startsWith(p + "/"))) {
    return NextResponse.next();
  }

  const userId = await verifyTokenEdge(req.cookies.get("auth_token")?.value);
  if (userId) return NextResponse.next();

  if (pathname === SIGN_IN_PATH) return NextResponse.next();

  const url = req.nextUrl.clone();
  url.pathname = SIGN_IN_PATH;
  url.searchParams.set("next", pathname);
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
};
