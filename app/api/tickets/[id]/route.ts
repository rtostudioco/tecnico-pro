import { NextRequest, NextResponse } from "next/server";
import { TicketPriority, TicketStatus } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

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
  if (process.env.NODE_ENV === "production") {
    return NextResponse.json(
      { error: "AUTHENTICATION_REQUIRED", message: "La API requiere autenticación antes de habilitarse en producción." },
      { status: 503 },
    );
  }

  const { id } = await context.params;
  const parsed = updateTicketSchema.safeParse(await request.json().catch(() => null));

  if (!parsed.success) {
    return NextResponse.json(
      { error: "VALIDATION_ERROR", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const existing = await prisma.ticket.findUnique({ where: { id }, select: { id: true } });
  if (!existing) {
    return NextResponse.json({ error: "NOT_FOUND", message: "No encontramos ese ticket." }, { status: 404 });
  }

  const { assigneeId, ...fields } = parsed.data;
  const ticket = await prisma.ticket.update({
    where: { id },
    data: {
      ...fields,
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

  return NextResponse.json({ ticket });
}
