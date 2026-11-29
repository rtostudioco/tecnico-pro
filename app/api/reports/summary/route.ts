import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

function parseDate(value: string | null, endOfDay = false) {
  if (!value) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [year, month, day] = value.split("-").map(Number);
    return new Date(year, month - 1, day, endOfDay ? 23 : 0, endOfDay ? 59 : 0, endOfDay ? 59 : 0, endOfDay ? 999 : 0);
  }
  return new Date(value);
}

function dateRange(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const now = new Date();
  const fromValue = params.get("from");
  const toValue = params.get("to");
  const from = parseDate(fromValue) ?? new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  const to = parseDate(toValue, true) ?? now;
  if (!Number.isFinite(from.getTime()) || !Number.isFinite(to.getTime()) || from > to) return null;
  return { from, to, now };
}

export async function GET(request: NextRequest) {
  const auth = await requireApiUser(request);
  if (auth.response) return auth.response;
  const range = dateRange(request);
  if (!range) return NextResponse.json({ error: "INVALID_DATE_RANGE" }, { status: 400 });
  const createdAt = { gte: range.from, lte: range.to };
  const performedAt = { gte: range.from, lte: range.to };
  const [
    ticketTotal, ticketByStatus, ticketByPriority, overdueResponse, overdueResolution,
    resolvedTickets, workOrderTotal, workOrderByStatus, overdueWorkOrders,
    maintenance,
  ] = await Promise.all([
    prisma.ticket.count({ where: { createdAt } }),
    prisma.ticket.groupBy({ by: ["status"], where: { createdAt }, _count: { _all: true } }),
    prisma.ticket.groupBy({ by: ["priority"], where: { createdAt }, _count: { _all: true } }),
    prisma.ticket.count({ where: { createdAt, firstResponseAt: null, responseDueAt: { lt: range.now }, status: { notIn: ["RESOLVED", "CLOSED"] } } }),
    prisma.ticket.count({ where: { createdAt, resolvedAt: null, resolutionDueAt: { lt: range.now }, status: { notIn: ["RESOLVED", "CLOSED"] } } }),
    prisma.ticket.findMany({ where: { createdAt, resolvedAt: { not: null } }, select: { createdAt: true, resolvedAt: true } }),
    prisma.workOrder.count({ where: { createdAt } }),
    prisma.workOrder.groupBy({ by: ["status"], where: { createdAt }, _count: { _all: true } }),
    prisma.workOrder.count({ where: { createdAt, dueAt: { lt: range.now }, status: { notIn: ["COMPLETED", "CANCELLED"] } } }),
    prisma.maintenanceRecord.aggregate({ where: { performedAt }, _count: { _all: true }, _sum: { cost: true } }),
  ]);
  const resolutionHours = resolvedTickets
    .filter((ticket) => ticket.resolvedAt)
    .map((ticket) => (ticket.resolvedAt!.getTime() - ticket.createdAt.getTime()) / 3600000);
  const averageResolutionHours = resolutionHours.length
    ? Math.round((resolutionHours.reduce((sum, value) => sum + value, 0) / resolutionHours.length) * 10) / 10
    : null;
  return NextResponse.json({
    period: { from: range.from.toISOString(), to: range.to.toISOString() },
    tickets: {
      total: ticketTotal,
      byStatus: ticketByStatus.map((item) => ({ status: item.status, count: item._count._all })),
      byPriority: ticketByPriority.map((item) => ({ priority: item.priority, count: item._count._all })),
      overdueResponse,
      overdueResolution,
      averageResolutionHours,
    },
    workOrders: {
      total: workOrderTotal,
      byStatus: workOrderByStatus.map((item) => ({ status: item.status, count: item._count._all })),
      overdue: overdueWorkOrders,
    },
    maintenance: {
      events: maintenance._count._all,
      totalCostCop: maintenance._sum.cost ?? 0,
    },
  });
}
