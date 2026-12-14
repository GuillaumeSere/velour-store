import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser, readJson, withAuth } from "@/lib/session";

export const dynamic = "force-dynamic";

const schema = z.object({
  fullName: z.string().trim().min(2).optional(),
  line1: z.string().trim().min(4).optional(),
  line2: z.string().trim().optional().nullable(),
  city: z.string().trim().min(2).optional(),
  postalCode: z.string().trim().regex(/^\d{4,6}$/, "Code postal invalide.").optional(),
  country: z.string().trim().optional(),
  phone: z.string().trim().min(6).optional(),
  isDefault: z.boolean().optional(),
});

async function owned(id: string, userId: string) {
  const address = await prisma.address.findUnique({ where: { id } });
  // Someone else's address answers exactly like a missing one.
  if (!address || address.userId !== userId) return null;
  return address;
}

export const PATCH = withAuth(
  async (req: Request, { params }: { params: { id: string } }) => {
    const user = await requireUser();
    const parsed = schema.safeParse(await readJson(req));
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Adresse invalide." },
        { status: 400 },
      );
    }
    const address = await owned(params.id, user.id);
    if (!address) {
      return NextResponse.json({ error: "Adresse introuvable." }, { status: 404 });
    }

    if (parsed.data.isDefault) {
      await prisma.address.updateMany({
        where: { userId: user.id },
        data: { isDefault: false },
      });
    }

    const updated = await prisma.address.update({
      where: { id: address.id },
      data: { ...parsed.data, line2: parsed.data.line2 ?? address.line2 },
    });
    return NextResponse.json({ address: updated });
  },
);

export const DELETE = withAuth(
  async (_req: Request, { params }: { params: { id: string } }) => {
    const user = await requireUser();
    const address = await owned(params.id, user.id);
    if (!address) {
      return NextResponse.json({ error: "Adresse introuvable." }, { status: 404 });
    }
    await prisma.address.delete({ where: { id: address.id } });
    return NextResponse.json({ ok: true });
  },
);
