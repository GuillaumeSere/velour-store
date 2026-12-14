import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser, readJson, withAuth } from "@/lib/session";

export const dynamic = "force-dynamic";

const schema = z.object({
  fullName: z.string().trim().min(2, "Indiquez le nom du destinataire."),
  line1: z.string().trim().min(4, "Indiquez l'adresse."),
  line2: z.string().trim().optional().nullable(),
  city: z.string().trim().min(2, "Indiquez la ville."),
  postalCode: z.string().trim().regex(/^\d{4,6}$/, "Code postal invalide."),
  country: z.string().trim().default("France"),
  phone: z.string().trim().min(6, "Numéro de téléphone requis."),
  isDefault: z.boolean().optional().default(false),
});

export const GET = withAuth(async () => {
  const user = await requireUser();
  const addresses = await prisma.address.findMany({
    where: { userId: user.id },
    orderBy: [{ isDefault: "desc" }, { id: "asc" }],
  });
  return NextResponse.json({ addresses });
});

export const POST = withAuth(async (req: Request) => {
  const user = await requireUser();
  const parsed = schema.safeParse(await readJson(req));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Adresse invalide." },
      { status: 400 },
    );
  }

  const existingCount = await prisma.address.count({ where: { userId: user.id } });
  const makeDefault = parsed.data.isDefault || existingCount === 0;

  if (makeDefault) {
    await prisma.address.updateMany({
      where: { userId: user.id },
      data: { isDefault: false },
    });
  }

  const address = await prisma.address.create({
    data: {
      userId: user.id,
      fullName: parsed.data.fullName,
      line1: parsed.data.line1,
      line2: parsed.data.line2 || null,
      city: parsed.data.city,
      postalCode: parsed.data.postalCode,
      country: parsed.data.country,
      phone: parsed.data.phone,
      isDefault: makeDefault,
    },
  });

  return NextResponse.json({ address }, { status: 201 });
});
