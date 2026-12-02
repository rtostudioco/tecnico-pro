import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { WorkOrderStatus, WorkOrderType } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApiUser, writeAuditEvent } from "@/lib/auth";
import { createNotification } from "@/lib/notifications";

export const dynamic = "force-dynamic";

const createSchema = z.object({
  title: z.string().trim().min(4).max(160),
  description: z.string().trim().min(8).max(5000),
  type: z.nativeEnum(WorkOrderType).default(WorkOrderType.CORRECTIVE),
  ticketId: z.string().min(1).optional().or(z.literal("")),
  assetId: z.string().min(1).optional().or(z.literal("")),
  assigneeId: z.string().min(1).optional().or(z.literal("")),
  scheduledAt: z.string().datetime().optional().nullable(),
  dueAt: z.string().datetime().optional().nullable(),
}).superRefine((value, context) => {
  if (value.scheduledAt && value.dueAt && new Date(value.dueAt) < new Date(value.scheduledAt)) {
    context.addIssue({
      code: "custom",
      path: ["dueAt"],
      message: "The due date cannot be earlier than the scheduled date.",
    });
  }
});

const updateSchema = z.object({
  id: z.string().min(1),
  status: z.nativeEnum(WorkOrderStatus).optional(),
  assigneeId: z.string().min(1).nullable().optional(),
  scheduledAt: z.string().datetime().nullable().optional(),
  dueAt: z.string().datetime().nullable().optional(),
}).refine((value) => Object.keys(value).some((key) => key !== "id"), {
  message: "Specify at least one field to update.",
});

const includeDetails = {
  ticket: { select: { id: true, code: true, subject: true, status: true } },
  asset: { select: { id: true, assetTag: true, name: true, category: true } },
  assignee: { select: { id: true, name: true, email: true, role: true } },
  createdBy: { select: { id: true, name: true } },
} as const;

export async function GET(request: NextRequest) {
  const auth = await requireApiUser(request);
  if (auth.response) return auth.response;
  const params = new URL(request.url).searchParams;
  const rawStatus = params.get("status");
  const rawType = params.get("type");
  const status = Object.values(WorkOrderStatus).includes(rawStatus as WorkOrderStatus) ? rawStatus as WorkOrderStatus : undefined;
  const type = Object.values(WorkOrderType).includes(rawType as WorkOrderType) ? rawType as WorkOrderType : undefined;
  const q = params.get("q")?.trim();
  const workOrders = await prisma.workOrder.findMany({
    where: {
      ...(status ? { status } : {}),
      ...(type ? { type } : {}),
      ...(q ? { OR: [
        { code: { contains: q } },
        { title: { contains: q } },
        { description: { contains: q } },
        { asset: { is: { assetTag: { contains: q } } } },
        { ticket: { is: { code: { contains: q } } } },
      ] } : {}),
    },
    include: includeDetails,
    orderBy: [{ dueAt: "asc" }, { createdAt: "desc" }],
    take: 200,
  });
  return NextResponse.json({ workOrders });
}

export async function POST(request: NextRequest) {
  const auth = await requireApiUser(request, undefined, true);
  if (auth.response) return auth.response;
  const parsed = createSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "VALIDATION_ERROR", details: parsed.error.flatten() }, { status: 400 });
  const data = parsed.data;

  let linkedAssetId = data.assetId || undefined;
  if (data.ticketId) {
    const ticket = await prisma.ticket.findUnique({ where: { id: data.ticketId }, select: { id: true, assetId: true } });
    if (!ticket) return NextResponse.json({ error: "INVALID_TICKET", message: "El ticket seleccionado no existe." }, { status: 400 });
    if (data.assetId && ticket.assetId && ticket.assetId !== data.assetId) {
      return NextResponse.json({ error: "TICKET_ASSET_MISMATCH", message: "El activo no coincide con el activo vinculado al ticket." }, { status: 400 });
    }
    if (!linkedAssetId) linkedAssetId = ticket.assetId || undefined;
  }
  if (linkedAssetId && !(await prisma.asset.findUnique({ where: { id: linkedAssetId }, select: { id: true } }))) {
    return NextResponse.json({ error: "INVALID_ASSET", message: "El activo seleccionado no existe." }, { status: 400 });
  }
  if (data.assigneeId && !(await prisma.user.findFirst({ where: { id: data.assigneeId, active: true, role: { in: ["ADMIN", "TECHNICIAN"] } }, select: { id: true } }))) {
    return NextResponse.json({ error: "INVALID_ASSIGNEE", message: "El técnico seleccionado no está activo." }, { status: 400 });
  }

  const code = `WO-${Date.now().toString().slice(-8)}-${randomUUID().slice(0, 4).toUpperCase()}`;
  const workOrder = await prisma.workOrder.create({
    data: {
      code, title: data.title, description: data.description, type: data.type,
      createdById: auth.user!.id,
      ...(data.ticketId ? { ticketId: data.ticketId } : {}),
      ...(linkedAssetId ? { assetId: linkedAssetId } : {}),
      ...(data.assigneeId ? { assigneeId: data.assigneeId } : {}),
      ...(data.scheduledAt ? { scheduledAt: new Date(data.scheduledAt) } : {}),
      ...(data.dueAt ? { dueAt: new Date(data.dueAt) } : {}),
    },
    include: includeDetails,
  });
  await writeAuditEvent({ actorId: auth.user!.id, action: "WORK_ORDER_CREATED", targetType: "WorkOrder", targetId: workOrder.id, metadata: { code, type: workOrder.type } });
  if (workOrder.assigneeId) {
    await createNotification({
      userId: workOrder.assigneeId,
      type: "WORK_ORDER_ASSIGNED",
      title: "New work order assigned",
      message: `${workOrder.code} · ${workOrder.title}`,
      link: "/work-orders",
      dedupeKey: `work-order:${workOrder.id}:assigned:${workOrder.assigneeId}`,
    }).catch(() => null);
  }
  return NextResponse.json({ workOrder }, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  const auth = await requireApiUser(request, undefined, true);
  if (auth.response) return auth.response;
  const parsed = updateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "VALIDATION_ERROR", details: parsed.error.flatten() }, { status: 400 });
  const { id, ...changes } = parsed.data;
  const existing = await prisma.workOrder.findUnique({
    where: { id },
    select: { id: true, status: true, assigneeId: true, scheduledAt: true, dueAt: true },
  });
  if (!existing) return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });

  const nextScheduledAt = changes.scheduledAt === undefined
    ? existing.scheduledAt
    : changes.scheduledAt ? new Date(changes.scheduledAt) : null;
  const nextDueAt = changes.dueAt === undefined
    ? existing.dueAt
    : changes.dueAt ? new Date(changes.dueAt) : null;
  if (nextScheduledAt && nextDueAt && nextDueAt < nextScheduledAt) {
    return NextResponse.json({
      error: "INVALID_WORK_ORDER_DATES",
      message: "The due date cannot be earlier than the scheduled date.",
    }, { status: 400 });
  }

  if (changes.assigneeId) {
    const assignee = await prisma.user.findFirst({ where: { id: changes.assigneeId, active: true, role: { in: ["ADMIN", "TECHNICIAN"] } }, select: { id: true } });
    if (!assignee) return NextResponse.json({ error: "INVALID_ASSIGNEE", message: "El técnico seleccionado no está activo." }, { status: 400 });
  }
  const workOrder = await prisma.workOrder.update({
    where: { id },
    data: {
      ...(changes.status !== undefined ? { status: changes.status } : {}),
      ...(changes.assigneeId !== undefined ? { assigneeId: changes.assigneeId } : {}),
      ...(changes.scheduledAt !== undefined ? { scheduledAt: changes.scheduledAt ? new Date(changes.scheduledAt) : null } : {}),
      ...(changes.dueAt !== undefined ? { dueAt: changes.dueAt ? new Date(changes.dueAt) : null } : {}),
      ...(changes.status === "COMPLETED" ? { completedAt: new Date() } : changes.status && existing.status === "COMPLETED" ? { completedAt: null } : {}),
    },
    include: includeDetails,
  });
  await writeAuditEvent({ actorId: auth.user!.id, action: "WORK_ORDER_UPDATED", targetType: "WorkOrder", targetId: id, metadata: { status: workOrder.status } });
  if (changes.assigneeId && changes.assigneeId !== existing.assigneeId) {
    await createNotification({
      userId: changes.assigneeId,
      type: "WORK_ORDER_ASSIGNED",
      title: "Work order assigned to you",
      message: `${workOrder.code} · ${workOrder.title}`,
      link: "/work-orders",
      dedupeKey: `work-order:${workOrder.id}:assigned:${changes.assigneeId}:${workOrder.updatedAt.getTime()}`,
    }).catch(() => null);
  }
  return NextResponse.json({ workOrder });
}
