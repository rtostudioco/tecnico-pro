import { NextResponse } from "next/server";
import { TicketPriority, TicketStatus } from "@prisma/client";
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
  const activeStatuses = [TicketStatus.OPEN, TicketStatus.IN_PROGRESS, TicketStatus.WAITING];
  const [
    openTickets,
    inProgressTickets,
    criticalTickets,
    overdueRows,
    resolvedRows,
    activeAssets,
    totalTickets,
  ] = await Promise.all([
    prisma.ticket.count({ where: { status: TicketStatus.OPEN } }),
    prisma.ticket.count({ where: { status: TicketStatus.IN_PROGRESS } }),
    prisma.ticket.count({ where: { priority: TicketPriority.CRITICAL, status: { in: activeStatuses } } }),
    prisma.ticket.findMany({
      where: {
        status: { in: activeStatuses },
        OR: [
          { status: TicketStatus.OPEN, firstResponseAt: null, responseDueAt: { lt: now } },
          { resolutionDueAt: { lt: now } },
        ],
      },
      select: { id: true },
    }),
    prisma.ticket.findMany({
      where: { status: { in: [TicketStatus.RESOLVED, TicketStatus.CLOSED] }, resolvedAt: { not: null } },
      select: { resolvedAt: true, resolutionDueAt: true },
    }),
    prisma.asset.count({ where: { status: "ACTIVE" } }),
    prisma.ticket.count(),
  ]);

  const resolvedTickets = resolvedRows.length;
  const compliantResolvedTickets = resolvedRows.filter(
    (ticket) => ticket.resolvedAt !== null
      && ticket.resolutionDueAt !== null
      && ticket.resolvedAt.getTime() <= ticket.resolutionDueAt.getTime(),
  ).length;
  const slaCompliance = resolvedTickets > 0
    ? Math.round((compliantResolvedTickets / resolvedTickets) * 1000) / 10
    : null;

  return NextResponse.json({
    metrics: {
      openTickets,
      inProgressTickets,
      criticalTickets,
      overdueTickets: overdueRows.length,
      activeAssets,
      totalTickets,
      resolvedTickets,
      slaCompliance,
    },
    policy: {
      clock: "calendar_time",
      note: "Los objetivos SLA se calculan en minutos corridos; todavía no se aplican calendarios laborales, festivos ni pausas por espera del cliente.",
    },
    generatedAt: now.toISOString(),
  });
}
