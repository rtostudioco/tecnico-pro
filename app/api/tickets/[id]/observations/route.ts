import { NextRequest, NextResponse } from "next/server";
import { ObservationVisibility } from "@prisma/client";
import { z } from "zod";
import { getLocalOperator } from "@/lib/local-operator";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const observationSchema = z.object({
  content: z.string().trim().min(2).max(3000),
  visibility: z.nativeEnum(ObservationVisibility).default(ObservationVisibility.INTERNAL),
});

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  if (process.env.NODE_ENV === "production") {
    return NextResponse.json({ error: "AUTHENTICATION_REQUIRED" }, { status: 503 });
  }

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
  if (process.env.NODE_ENV === "production") {
    return NextResponse.json({ error: "AUTHENTICATION_REQUIRED" }, { status: 503 });
  }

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

  const author = await getLocalOperator();
  const observation = await prisma.observation.create({
    data: {
      content: parsed.data.content,
      visibility: parsed.data.visibility,
      ticketId: id,
      authorId: author.id,
    },
    include: { author: { select: { id: true, name: true } } },
  });

  return NextResponse.json({ observation }, { status: 201 });
}
