import { cookies } from "next/headers";
import { AUTH_COOKIE, verifyToken } from "./auth";
import { prisma } from "./db";
import { NextResponse } from "next/server";

/**
 * Who is calling, from the cookie only.
 *
 * NEVER derive the user from a request body or query parameter. An id the
 * caller supplies is an id the caller can change, which is how one account
 * ends up reading another's rows.
 */
export async function getCurrentUser() {
  const token = cookies().get(AUTH_COOKIE)?.value;
  return userFromToken(token);
}

/** Same check, for places that already hold a token. */
export async function userFromToken(token: string | undefined) {
  const userId = verifyToken(token);
  if (!userId) return null;
  return prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, email: true, name: true, phone: true, role: true },
  });
}

export type SessionUser = NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>;

export function unauthorized() {
  return NextResponse.json({ error: "Authentification requise." }, { status: 401 });
}

export function forbidden(message = "Accès réservé à l'administration.") {
  return NextResponse.json({ error: message }, { status: 403 });
}

/**
 * The guard for any route that reads or changes someone's data.
 *
 * Throws a Response, so a handler can call it as its first line:
 *
 *   const user = await requireUser();
 *
 * and then scope every query with `where: { userId: user.id }`.
 */
export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) {
    throw new Response(JSON.stringify({ error: "Authentification requise." }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }
  return user;
}

/** Same, but the caller must hold the ADMIN role. 403 otherwise. */
export async function requireAdmin() {
  const user = await requireUser();
  if (user.role !== "ADMIN") {
    throw new Response(
      JSON.stringify({ error: "Accès réservé à l'administration." }),
      { status: 403, headers: { "Content-Type": "application/json" } },
    );
  }
  return user;
}

/** Wraps a handler so a thrown 401/403 Response is returned rather than crashing. */
export function withAuth<T extends unknown[]>(
  handler: (...args: T) => Promise<Response>,
) {
  return async (...args: T): Promise<Response> => {
    try {
      return await handler(...args);
    } catch (e) {
      if (e instanceof Response) return e;
      throw e;
    }
  };
}

/** Parses a JSON body, answering 400 instead of throwing on malformed input. */
export async function readJson(req: Request): Promise<unknown> {
  try {
    return await req.json();
  } catch {
    throw new Response(JSON.stringify({ error: "Corps de requête invalide." }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }
}
