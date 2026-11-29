import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { TicketPriority, TicketStatus } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { calculateSlaDeadlines } from "@/lib/sla";
import { requireApiUser, writeAuditEvent } from "@/lib/auth";

export const dynamic = "force-dynamic";

const createTicketSchema = z.object({
  subject: z.string().trim().min(4).max(160),
  description: z.string().trim().min(8).max(5000),
  priority: z.nativeEnum(TicketPriority).default(TicketPriority.MEDIUM),
  customerName: z.string().trim().max(120).optional().or(z.literal("")),
  customerId: z.string().min(1).optional(),
  assetId: z.string().min(1).optional(),
});

export async function GET(request: NextRequest) {
  const auth = await requireApiUser(request);
  if (auth.response) return auth.response;

  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q")?.trim();
  const rawStatus = searchParams.get("status");
  const rawPriority = searchParams.get("priority");
  const status = Object.values(TicketStatus).includes(rawStatus as TicketStatus)
    ? (rawStatus as TicketStatus)
    : undefined;
  const priority = Object.values(TicketPriority).includes(rawPriority as TicketPriority)
    ? (rawPriority as TicketPriority)
    : undefined;

  const tickets = await prisma.ticket.findMany({
    where: {
      ...(status ? { status } : {}),
      ...(priority ? { priority } : {}),
      ...(q
        ? {
            OR: [
              { code: { contains: q } },
              { subject: { contains: q } },
              { description: { contains: q } },
              { customer: { is: { name: { contains: q } } } },
            ],
          }
        : {}),
    },
    include: {
      customer: { select: { id: true, name: true, company: true } },
      asset: { select: { id: true, name: true, assetTag: true, category: true } },
      assignee: { select: { id: true, name: true, email: true } },
      _count: { select: { observations: true } },
    },
    orderBy: { updatedAt: "desc" },
    take: 100,
  });

  return NextResponse.json({ tickets });
}

export async function POST(request: NextRequest) {
  const auth = await requireApiUser(request, undefined, true);
  if (auth.response) return auth.response;

  const parsed = createTicketSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "VALIDATION_ERROR", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const { subject, description, priority, customerName, customerId, assetId } = parsed.data;
  if (customerId && !(await prisma.customer.findUnique({ where: { id: customerId }, select: { id: true } }))) {
    return NextResponse.json({ error: "INVALID_CUSTOMER", message: "El cliente seleccionado no existe." }, { status: 400 });
  }
  let linkedCustomerId = customerId;
  if (assetId) {
    const asset = await prisma.asset.findUnique({ where: { id: assetId }, select: { id: true, customerId: true } });
    if (!asset) return NextResponse.json({ error: "INVALID_ASSET", message: "El activo seleccionado no existe." }, { status: 400 });
    if (customerId && asset.customerId && asset.customerId !== customerId) return NextResponse.json({ error: "ASSET_CUSTOMER_MISMATCH", message: "El activo pertenece a otro cliente." }, { status: 400 });
    if (!linkedCustomerId && asset.customerId) linkedCustomerId = asset.customerId;
  }
  const code = `TP-${Date.now().toString().slice(-8)}-${randomUUID().slice(0, 4).toUpperCase()}`;
  const createdAt = new Date();
  const slaDeadlines = calculateSlaDeadlines(priority, createdAt);

  const ticket = await prisma.ticket.create({
    data: {
      code,
      subject,
      description,
      priority,
      createdAt,
      ...slaDeadlines,
      ...(linkedCustomerId ? { customer: { connect: { id: linkedCustomerId } } } : customerName ? { customer: { create: { name: customerName, company: customerName } } } : {}),
      ...(assetId ? { asset: { connect: { id: assetId } } } : {}),
    },
    include: {
      customer: { select: { id: true, name: true, company: true } },
      asset: { select: { id: true, name: true, assetTag: true, category: true } },
      assignee: { select: { id: true, name: true, email: true } },
      _count: { select: { observations: true } },
    },
  });

  await writeAuditEvent({ actorId: auth.user!.id, action: "TICKET_CREATED", targetType: "Ticket", targetId: ticket.id, metadata: { code: ticket.code, priority: ticket.priority } });
  return NextResponse.json({ ticket }, { status: 201 });
}
