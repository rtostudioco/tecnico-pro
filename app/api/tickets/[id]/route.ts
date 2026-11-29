import { NextRequest, NextResponse } from "next/server";
import { TicketPriority, TicketStatus } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { calculateSlaDeadlines } from "@/lib/sla";
import { requireApiUser, writeAuditEvent } from "@/lib/auth";
import { createNotification } from "@/lib/notifications";

export const dynamic = "force-dynamic";

const updateTicketSchema = z.object({
  status: z.nativeEnum(TicketStatus).optional(),
  priority: z.nativeEnum(TicketPriority).optional(),
  assigneeId: z.string().nullable().optional(),
}).refine((value) => Object.keys(value).length > 0, {
  message: "Debes indicar al menos un campo para actualizar.",
});

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireApiUser(request, undefined, true);
  if (auth.response) return auth.response;
  const actor = auth.user!;
  const { id } = await context.params;
  const parsed = updateTicketSchema.safeParse(await request.json().catch(() => null));

  if (!parsed.success) {
    return NextResponse.json(
      { error: "VALIDATION_ERROR", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const existing = await prisma.ticket.findUnique({ where: { id }, select: { id: true, code: true, subject: true, status: true, priority: true, assigneeId: true, createdAt: true, firstResponseAt: true, resolvedAt: true } });
  if (!existing) {
    return NextResponse.json({ error: "NOT_FOUND", message: "No encontramos ese ticket." }, { status: 404 });
  }

  const { assigneeId, ...fields } = parsed.data;
  if (assigneeId) {
    const validAssignee = await prisma.user.findFirst({
      where: { id: assigneeId, active: true, role: { in: ["ADMIN", "TECHNICIAN"] } },
      select: { id: true },
    });
    if (!validAssignee) {
      return NextResponse.json({ error: "INVALID_ASSIGNEE", message: "El técnico seleccionado no está activo." }, { status: 400 });
    }
  }

  const activity: string[] = [];
  const now = new Date();
  const nextStatus = fields.status ?? existing.status;
  const nextPriority = fields.priority ?? existing.priority;
  const slaDeadlines = fields.priority && fields.priority !== existing.priority
    ? calculateSlaDeadlines(nextPriority, existing.createdAt)
    : {};
  const slaLifecycle = {
    ...((nextStatus === "IN_PROGRESS" || nextStatus === "WAITING" || nextStatus === "RESOLVED" || nextStatus === "CLOSED") && !existing.firstResponseAt
      ? { firstResponseAt: now }
      : {}),
    ...(nextStatus === "RESOLVED" || nextStatus === "CLOSED"
      ? { resolvedAt: existing.resolvedAt ?? now }
      : nextStatus === "OPEN" || nextStatus === "IN_PROGRESS" || nextStatus === "WAITING"
        ? { resolvedAt: null }
        : {}),
  };
  if (fields.status && fields.status !== existing.status) activity.push("Estado actualizado: " + existing.status + " → " + fields.status + ".");
  if (fields.priority && fields.priority !== existing.priority) activity.push("Prioridad actualizada: " + existing.priority + " → " + fields.priority + ".");
  if (assigneeId !== undefined && assigneeId !== existing.assigneeId) activity.push("Asignación de técnico actualizada.");

  const ticket = await prisma.$transaction(async (tx) => {
    const updated = await tx.ticket.update({
      where: { id },
      data: {
        ...fields,
        ...slaDeadlines,
        ...slaLifecycle,
        ...(assigneeId !== undefined
          ? { assignee: assigneeId ? { connect: { id: assigneeId } } : { disconnect: true } }
          : {}),
      },
      include: {
        customer: { select: { id: true, name: true, company: true } },
        assignee: { select: { id: true, name: true, email: true } },
        _count: { select: { observations: true } },
      },
    });

    if (activity.length > 0) {
      await tx.observation.create({
        data: {
          content: activity.join(" "),
          visibility: "INTERNAL",
          ticketId: id,
          authorId: actor.id,
        },
      });
    }
    return updated;
  });

  if (activity.length > 0) await writeAuditEvent({ actorId: actor.id, action: "TICKET_UPDATED", targetType: "Ticket", targetId: id, metadata: { changes: activity } });

  if (assigneeId && assigneeId !== existing.assigneeId) {
    await createNotification({
      userId: assigneeId,
      type: "SYSTEM",
      title: "Ticket assigned to you",
      message: `${existing.code} · ${existing.subject}`,
      link: "/tickets",
      dedupeKey: `ticket:${id}:assigned:${assigneeId}:${ticket.updatedAt.toISOString()}`,
    }).catch(() => null);
  }

  return NextResponse.json({ ticket });
}
