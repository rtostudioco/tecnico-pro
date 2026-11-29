import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApiUser, writeAuditEvent } from "@/lib/auth";

export const dynamic = "force-dynamic";

const schema = z.object({
  assetId: z.string().min(1),
  title: z.string().trim().min(3).max(140),
  description: z.string().trim().min(5).max(3000),
  performedAt: z.string().datetime().optional(),
  nextDueAt: z.string().datetime().optional().nullable(),
  performedBy: z.string().trim().max(120).optional().or(z.literal("")),
  cost: z.number().finite().min(0).optional().nullable(),
});

export async function GET(request: NextRequest) {
  const auth = await requireApiUser(request);
  if (auth.response) return auth.response;
  const assetId = new URL(request.url).searchParams.get("assetId");
  const records = await prisma.maintenanceRecord.findMany({
    where: assetId ? { assetId } : {},
    include: { asset: { select: { id: true, name: true, assetTag: true, category: true, customer: { select: { name: true } } } } },
    orderBy: [{ performedAt: "desc" }, { createdAt: "desc" }],
    take: 250,
  });
  return NextResponse.json({ records });
}

export async function POST(request: NextRequest) {
  const auth = await requireApiUser(request, undefined, true);
  if (auth.response) return auth.response;
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "VALIDATION_ERROR", details: parsed.error.flatten() }, { status: 400 });
  const data = parsed.data;
  const asset = await prisma.asset.findUnique({ where: { id: data.assetId }, select: { id: true } });
  if (!asset) return NextResponse.json({ error: "INVALID_ASSET", message: "El activo seleccionado no existe." }, { status: 400 });
  const record = await prisma.maintenanceRecord.create({
    data: {
      assetId: data.assetId,
      title: data.title,
      description: data.description,
      ...(data.performedAt ? { performedAt: new Date(data.performedAt) } : {}),
      ...(data.nextDueAt ? { nextDueAt: new Date(data.nextDueAt) } : {}),
      performedBy: data.performedBy || null,
      cost: data.cost ?? null,
    },
    include: { asset: { select: { id: true, name: true, assetTag: true, category: true, customer: { select: { name: true } } } } },
  });
  await writeAuditEvent({ actorId: auth.user!.id, action: "MAINTENANCE_RECORDED", targetType: "MaintenanceRecord", targetId: record.id, metadata: { assetId: data.assetId } });
  return NextResponse.json({ record }, { status: 201 });
}
