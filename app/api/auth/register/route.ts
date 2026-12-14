import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { hashPassword, signToken, AUTH_COOKIE } from "@/lib/auth";
import { cookies } from "next/headers";
import { CART_COOKIE, mergeCarts } from "@/lib/cart";
import { cookieOptions } from "@/lib/cookies";

const schema = z.object({
  email: z.string().email("Adresse e-mail invalide."),
  password: z.string().min(8, "Le mot de passe doit faire au moins 8 caractères."),
  name: z.string().min(2, "Indiquez votre nom.").max(80).optional(),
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

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return NextResponse.json(
      { error: "Un compte existe déjà avec cette adresse." },
      { status: 409 },
    );
  }

  const user = await prisma.user.create({
    data: {
      email,
      name: parsed.data.name?.trim() || null,
      passwordHash: await hashPassword(parsed.data.password),
    },
    select: { id: true, email: true, name: true, role: true },
  });

  const anonId = cookies().get(CART_COOKIE)?.value;
  await mergeCarts(user.id, anonId);

  const res = NextResponse.json({ user }, { status: 201 });
  res.cookies.set(AUTH_COOKIE, signToken(user.id), cookieOptions(60 * 60 * 24 * 7));
  res.cookies.set(CART_COOKIE, "", { path: "/", maxAge: 0 });
  return res;
}
