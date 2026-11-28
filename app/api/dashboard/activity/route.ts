import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  if (process.env.NODE_ENV === "production") {
    return NextResponse.json(
      { error: "AUTHENTICATION_REQUIRED", message: "La API requiere autenticación antes de habilitarse en producción." },
      { status: 503 },
    );
  }

  const now = new Date();
  const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const start = new Date(today);
  start.setUTCDate(start.getUTCDate() - 6);

  const tickets = await prisma.ticket.findMany({
    where: { createdAt: { gte: start, lt: new Date(today.getTime() + 24 * 60 * 60 * 1000) } },
    select: { createdAt: true },
  });

  const counts = new Map<string, number>();
  for (let offset = 0; offset < 7; offset += 1) {
    const day = new Date(start);
    day.setUTCDate(start.getUTCDate() + offset);
    counts.set(day.toISOString().slice(0, 10), 0);
  }
  for (const ticket of tickets) {
    const key = ticket.createdAt.toISOString().slice(0, 10);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  const days = Array.from(counts, ([date, count]) => ({
    date,
    count,
    label: new Date(`${date}T12:00:00.000Z`).toLocaleDateString("es-CO", { weekday: "short", timeZone: "UTC" }).replace(".", "").toUpperCase(),
  }));

  return NextResponse.json({
    days,
    total: tickets.length,
    generatedAt: now.toISOString(),
    metric: "tickets_created",
  });
}
