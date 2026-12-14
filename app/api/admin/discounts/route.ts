import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin, readJson, withAuth } from "@/lib/session";

export const dynamic = "force-dynamic";

const schema = z.object({
  code: z.string().trim().min(3, "Code trop court.").max(30),
  type: z.enum(["PERCENT", "FIXED"]),
  value: z.number().min(0.01, "Valeur invalide."),
  minSubtotal: z.number().min(0).optional().default(0),
  maxUses: z.number().int().min(1).nullable().optional(),
  expiresAt: z.string().nullable().optional(),
  isActive: z.boolean().optional().default(true),
});

export const GET = withAuth(async () => {
  await requireAdmin();
  const codes = await prisma.discountCode.findMany({
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { orders: true } } },
  });
  return NextResponse.json({
    codes: codes.map((c) => ({
      ...c,
      value: Number(c.value),
      minSubtotal: Number(c.minSubtotal),
      expiresAt: c.expiresAt?.toISOString() ?? null,
      createdAt: c.createdAt.toISOString(),
    })),
  });
});

export const POST = withAuth(async (req: Request) => {
  await requireAdmin();
  const parsed = schema.safeParse(await readJson(req));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Code invalide." },
      { status: 400 },
    );
  }
  if (parsed.data.type === "PERCENT" && parsed.data.value > 90) {
    return NextResponse.json({ error: "Une remise en pourcentage ne peut pas dépasser 90 %." }, { status: 400 });
  }

  const code = parsed.data.code.toUpperCase();
  const existing = await prisma.discountCode.findUnique({ where: { code } });
  if (existing) {
    return NextResponse.json({ error: "Ce code existe déjà." }, { status: 409 });
  }

  const created = await prisma.discountCode.create({
    data: {
      code,
      type: parsed.data.type,
      value: parsed.data.value,
      minSubtotal: parsed.data.minSubtotal ?? 0,
      maxUses: parsed.data.maxUses ?? null,
      expiresAt: parsed.data.expiresAt ? new Date(parsed.data.expiresAt) : null,
      isActive: parsed.data.isActive ?? true,
    },
  });
  return NextResponse.json({ code: created }, { status: 201 });
});

const patchSchema = z.object({
  id: z.string().min(1),
  isActive: z.boolean().optional(),
  maxUses: z.number().int().min(1).nullable().optional(),
  expiresAt: z.string().nullable().optional(),
  minSubtotal: z.number().min(0).optional(),
});

export const PATCH = withAuth(async (req: Request) => {
  await requireAdmin();
  const parsed = patchSchema.safeParse(await readJson(req));
  if (!parsed.success) {
    return NextResponse.json({ error: "Code invalide." }, { status: 400 });
  }
  const { id, expiresAt, ...fields } = parsed.data;
  const updated = await prisma.discountCode.update({
    where: { id },
    data: {
      ...fields,
      ...(expiresAt !== undefined
        ? { expiresAt: expiresAt ? new Date(expiresAt) : null }
        : {}),
    },
  });
  return NextResponse.json({ ok: true, code: { id: updated.id, isActive: updated.isActive } });
});

export const DELETE = withAuth(async (req: Request) => {
  await requireAdmin();
  const id = new URL(req.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Identifiant manquant." }, { status: 400 });

  const used = await prisma.order.count({ where: { discountCodeId: id } });
  if (used > 0) {
    await prisma.discountCode.update({ where: { id }, data: { isActive: false } });
    return NextResponse.json({ ok: true, deactivated: true });
  }
  await prisma.discountCode.delete({ where: { id } });
  return NextResponse.json({ ok: true, deactivated: false });
});
