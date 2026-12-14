import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser, readJson, withAuth } from "@/lib/session";
import { hashPassword } from "@/lib/auth";

export const dynamic = "force-dynamic";

const schema = z.object({
  name: z.string().trim().min(2, "Indiquez votre nom.").max(80).optional(),
  phone: z.string().trim().max(30).optional().nullable(),
  newPassword: z
    .string()
    .min(8, "Le nouveau mot de passe doit faire au moins 8 caractères.")
    .optional(),
  currentPassword: z.string().optional(),
});

export const GET = withAuth(async () => {
  const user = await requireUser();
  const profile = await prisma.user.findUnique({
    where: { id: user.id },
    select: {
      id: true,
      email: true,
      name: true,
      phone: true,
      createdAt: true,
      _count: { select: { orders: true, wishlist: true, addresses: true } },
    },
  });
  return NextResponse.json({ user: profile });
});

export const PATCH = withAuth(async (req: Request) => {
  const user = await requireUser();
  const parsed = schema.safeParse(await readJson(req));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Informations invalides." },
      { status: 400 },
    );
  }

  const data: { name?: string; phone?: string | null; passwordHash?: string } = {};
  if (parsed.data.name !== undefined) data.name = parsed.data.name;
  if (parsed.data.phone !== undefined) data.phone = parsed.data.phone || null;

  if (parsed.data.newPassword) {
    if (!parsed.data.currentPassword) {
      return NextResponse.json(
        { error: "Saisissez votre mot de passe actuel pour le changer." },
        { status: 400 },
      );
    }
    const current = await prisma.user.findUnique({
      where: { id: user.id },
      select: { passwordHash: true },
    });
    const { verifyPassword } = await import("@/lib/auth");
    if (!current || !(await verifyPassword(parsed.data.currentPassword, current.passwordHash))) {
      return NextResponse.json({ error: "Mot de passe actuel incorrect." }, { status: 401 });
    }
    data.passwordHash = await hashPassword(parsed.data.newPassword);
  }

  const updated = await prisma.user.update({
    where: { id: user.id },
    data,
    select: { id: true, email: true, name: true, phone: true },
  });

  return NextResponse.json({ ok: true, user: updated });
});
