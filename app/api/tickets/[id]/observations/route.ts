import { NextRequest, NextResponse } from "next/server";
import { ObservationVisibility } from "@prisma/client";
import { z } from "zod";
import { requireApiUser, writeAuditEvent } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const observationSchema = z.object({
  content: z.string().trim().min(2).max(3000),
  visibility: z.nativeEnum(ObservationVisibility).default(ObservationVisibility.INTERNAL),
});

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireApiUser(request);
  if (auth.response) return auth.response;
  const { id } = await context.params;
  const observations = await prisma.observation.findMany({
    where: { ticketId: id },
    include: { author: { select: { id: true, name: true } } },
    orderBy: { createdAt: "asc" },
  });
  return NextResponse.json({ observations });
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireApiUser(request, undefined, true);
  if (auth.response) return auth.response;
  const actor = auth.user!;
  const { id } = await context.params;
  const parsed = observationSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "VALIDATION_ERROR", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const ticket = await prisma.ticket.findUnique({ where: { id }, select: { id: true } });
  if (!ticket) {
    return NextResponse.json({ error: "NOT_FOUND", message: "No encontramos ese ticket." }, { status: 404 });
  }

  const observation = await prisma.observation.create({
    data: {
      content: parsed.data.content,
      visibility: parsed.data.visibility,
      ticketId: id,
      authorId: actor.id,
    },
    include: { author: { select: { id: true, name: true } } },
  });

  await writeAuditEvent({ actorId: actor.id, action: "TICKET_OBSERVATION_ADDED", targetType: "Ticket", targetId: id, metadata: { visibility: observation.visibility } });
  return NextResponse.json({ observation }, { status: 201 });
}
