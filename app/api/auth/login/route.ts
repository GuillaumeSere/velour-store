import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { verifyPassword, signToken, AUTH_COOKIE } from "@/lib/auth";
import { cookies } from "next/headers";
import { CART_COOKIE, mergeCarts } from "@/lib/cart";
import { cookieOptions } from "@/lib/cookies";

const schema = z.object({
  email: z.string().email("Adresse e-mail invalide."),
  password: z.string().min(1, "Le mot de passe est requis."),
});

export async function POST(req: Request) {
  const parsed = schema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Informations invalides." },
      { status: 400 },
    );
  }
  const email = parsed.data.email.trim().toLowerCase();

  const user = await prisma.user.findUnique({ where: { email } });
  // One message for both failures: telling them apart lets anyone discover
  // which emails have an account.
  if (!user || !(await verifyPassword(parsed.data.password, user.passwordHash))) {
    return NextResponse.json(
      { error: "E-mail ou mot de passe incorrect." },
      { status: 401 },
    );
  }

  // Anything in the guest basket follows the shopper into their account.
  const anonId = cookies().get(CART_COOKIE)?.value;
  await mergeCarts(user.id, anonId);

  const res = NextResponse.json({
    user: { id: user.id, email: user.email, name: user.name, role: user.role },
  });
  res.cookies.set(AUTH_COOKIE, signToken(user.id), cookieOptions(60 * 60 * 24 * 7));
  res.cookies.set(CART_COOKIE, "", { path: "/", maxAge: 0 });
  return res;
}
