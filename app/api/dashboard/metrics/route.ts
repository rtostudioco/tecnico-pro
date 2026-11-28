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
    overdueResponse,
    overdueResolution,
    resolvedTickets,
    compliantResolvedTickets,
    activeAssets,
    totalTickets,
  ] = await Promise.all([
    prisma.ticket.count({ where: { status: TicketStatus.OPEN } }),
    prisma.ticket.count({ where: { status: TicketStatus.IN_PROGRESS } }),
    prisma.ticket.count({ where: { priority: TicketPriority.CRITICAL, status: { in: activeStatuses } } }),
    prisma.ticket.count({ where: { status: TicketStatus.OPEN, firstResponseAt: null, responseDueAt: { lt: now } } }),
    prisma.ticket.count({ where: { status: { in: activeStatuses }, resolutionDueAt: { lt: now } } }),
    prisma.ticket.count({ where: { status: { in: [TicketStatus.RESOLVED, TicketStatus.CLOSED] }, resolvedAt: { not: null } } }),
    prisma.ticket.count({
      where: {
        status: { in: [TicketStatus.RESOLVED, TicketStatus.CLOSED] },
        resolvedAt: { not: null },
        resolutionDueAt: { not: null },
        resolvedAt: { lte: prisma.ticket.fields.resolutionDueAt },
      },
    }),
    prisma.asset.count({ where: { status: "ACTIVE" } }),
    prisma.ticket.count(),
  ]);

  const overdueTickets = overdueResponse + overdueResolution;
  const slaCompliance = resolvedTickets > 0
    ? Math.round((compliantResolvedTickets / resolvedTickets) * 1000) / 10
    : null;

  return NextResponse.json({
    metrics: {
      openTickets,
      inProgressTickets,
      criticalTickets,
      overdueTickets,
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
