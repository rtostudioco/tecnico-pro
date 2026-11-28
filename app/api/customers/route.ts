import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";
const schema = z.object({
  name: z.string().trim().min(2).max(120),
  company: z.string().trim().max(160).optional().nullable(),
  email: z.string().trim().email().max(160).optional().or(z.literal("")),
  phone: z.string().trim().max(40).optional().or(z.literal("")),
  active: z.boolean().optional(),
});
const blocked = () => process.env.NODE_ENV === "production"
  ? NextResponse.json({ error: "AUTHENTICATION_REQUIRED", message: "La API requiere autenticación antes de habilitarse en producción." }, { status: 503 })
  : null;

export async function GET() {
  const guard = blocked(); if (guard) return guard;
  const customers = await prisma.customer.findMany({
    include: { _count: { select: { tickets: true, assets: true } } },
    orderBy: [{ active: "desc" }, { name: "asc" }],
  });
  return NextResponse.json({ customers });
}

export async function POST(request: NextRequest) {
  const guard = blocked(); if (guard) return guard;
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "VALIDATION_ERROR", details: parsed.error.flatten() }, { status: 400 });
  const customer = await prisma.customer.create({ data: {
    name: parsed.data.name,
    company: parsed.data.company || null,
    email: parsed.data.email || null,
    phone: parsed.data.phone || null,
  }});
  return NextResponse.json({ customer }, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  const guard = blocked(); if (guard) return guard;
  const body = await request.json().catch(() => null);
  const parsed = z.object({ id: z.string().min(1), ...schema.shape }).safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "VALIDATION_ERROR", details: parsed.error.flatten() }, { status: 400 });
  const { id, ...data } = parsed.data;
  const exists = await prisma.customer.findUnique({ where: { id }, select: { id: true } });
  if (!exists) return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  const customer = await prisma.customer.update({ where: { id }, data: {
    ...(data.name !== undefined ? { name: data.name } : {}),
    ...(data.company !== undefined ? { company: data.company || null } : {}),
    ...(data.email !== undefined ? { email: data.email || null } : {}),
    ...(data.phone !== undefined ? { phone: data.phone || null } : {}),
    ...(data.active !== undefined ? { active: data.active } : {}),
  }});
  return NextResponse.json({ customer });
}
