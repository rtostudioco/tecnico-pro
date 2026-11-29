import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApiUser, writeAuditEvent } from "@/lib/auth";

export const dynamic = "force-dynamic";
const schema = z.object({
  name: z.string().trim().min(2).max(120),
  assetTag: z.string().trim().min(2).max(60),
  category: z.string().trim().min(2).max(80),
  manufacturer: z.string().trim().max(100).optional().or(z.literal("")),
  model: z.string().trim().max(100).optional().or(z.literal("")),
  serialNumber: z.string().trim().max(120).optional().or(z.literal("")),
  customerId: z.string().nullable().optional(),
  status: z.enum(["ACTIVE", "IN_REPAIR", "RETIRED"]).optional(),
});
export async function GET(request: NextRequest) {
  const auth = await requireApiUser(request);
  if (auth.response) return auth.response;
  const assets = await prisma.asset.findMany({
    include: { customer: { select: { id: true, name: true, company: true } }, _count: { select: { tickets: true } } },
    orderBy: [{ status: "asc" }, { name: "asc" }],
  });
  return NextResponse.json({ assets });
}

export async function POST(request: NextRequest) {
  const auth = await requireApiUser(request, ["ADMIN"], true);
  if (auth.response) return auth.response;
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "VALIDATION_ERROR", details: parsed.error.flatten() }, { status: 400 });
  const data = parsed.data;
  if (data.customerId && !(await prisma.customer.findUnique({ where: { id: data.customerId }, select: { id: true } }))) {
    return NextResponse.json({ error: "INVALID_CUSTOMER", message: "El cliente seleccionado no existe." }, { status: 400 });
  }
  const asset = await prisma.asset.create({ data: {
    name: data.name, assetTag: data.assetTag, category: data.category,
    manufacturer: data.manufacturer || null, model: data.model || null,
    serialNumber: data.serialNumber || null, status: data.status ?? "ACTIVE",
    ...(data.customerId ? { customer: { connect: { id: data.customerId } } } : {}),
  }, include: { customer: { select: { id: true, name: true, company: true } } } });
  await writeAuditEvent({ actorId: auth.user!.id, action: "ASSET_CREATED", targetType: "Asset", targetId: asset.id });
  return NextResponse.json({ asset }, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  const auth = await requireApiUser(request, ["ADMIN"], true);
  if (auth.response) return auth.response;
  const parsed = z.object({ id: z.string().min(1), ...schema.shape }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "VALIDATION_ERROR", details: parsed.error.flatten() }, { status: 400 });
  const { id, ...data } = parsed.data;
  const exists = await prisma.asset.findUnique({ where: { id }, select: { id: true } });
  if (!exists) return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  if (data.customerId && !(await prisma.customer.findUnique({ where: { id: data.customerId }, select: { id: true } }))) {
    return NextResponse.json({ error: "INVALID_CUSTOMER", message: "El cliente seleccionado no existe." }, { status: 400 });
  }
  const asset = await prisma.asset.update({ where: { id }, data: {
    ...(data.name !== undefined ? { name: data.name } : {}),
    ...(data.assetTag !== undefined ? { assetTag: data.assetTag } : {}),
    ...(data.category !== undefined ? { category: data.category } : {}),
    ...(data.manufacturer !== undefined ? { manufacturer: data.manufacturer || null } : {}),
    ...(data.model !== undefined ? { model: data.model || null } : {}),
    ...(data.serialNumber !== undefined ? { serialNumber: data.serialNumber || null } : {}),
    ...(data.status !== undefined ? { status: data.status } : {}),
    ...(data.customerId !== undefined ? (data.customerId ? { customer: { connect: { id: data.customerId } } } : { customer: { disconnect: true } }) : {}),
  }, include: { customer: { select: { id: true, name: true, company: true } } } });
  await writeAuditEvent({ actorId: auth.user!.id, action: "ASSET_UPDATED", targetType: "Asset", targetId: id });
  return NextResponse.json({ asset });
}
