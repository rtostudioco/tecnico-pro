import { timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createNotification } from "@/lib/notifications";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const WARNING_WINDOW_MS = 30 * 60 * 1000;
const MAX_TICKETS_PER_RUN = 500;

function isAuthorized(request: NextRequest) {
  const expected = process.env.CRON_SECRET;
  const supplied = request.headers.get("authorization")?.replace(/^Bearer\\s+/i, "");
  if (!expected || expected.length < 32 || !supplied) return false;
  const expectedBuffer = Buffer.from(expected);
  const suppliedBuffer = Buffer.from(supplied);
  return expectedBuffer.length === suppliedBuffer.length && timingSafeEqual(expectedBuffer, suppliedBuffer);
}

export async function POST(request: NextRequest) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }

  const now = new Date();
  const warningLimit = new Date(now.getTime() + WARNING_WINDOW_MS);
  const tickets = await prisma.ticket.findMany({
    where: {
      status: { in: ["OPEN", "IN_PROGRESS", "WAITING"] },
      assigneeId: { not: null },
      OR: [
        { firstResponseAt: null, responseDueAt: { lte: warningLimit } },
        { resolvedAt: null, resolutionDueAt: { lte: warningLimit } },
      ],
    },
    select: {
      id: true,
      code: true,
      subject: true,
      assigneeId: true,
      firstResponseAt: true,
      responseDueAt: true,
      resolvedAt: true,
      resolutionDueAt: true,
    },
    orderBy: [{ responseDueAt: "asc" }, { resolutionDueAt: "asc" }],
    take: MAX_TICKETS_PER_RUN,
  });

  let created = 0;
  let duplicates = 0;
  for (const ticket of tickets) {
    if (!ticket.assigneeId) continue;
    const checks = [
      {
        kind: "response",
        dueAt: ticket.responseDueAt,
        completed: Boolean(ticket.firstResponseAt),
        label: "first response",
      },
      {
        kind: "resolution",
        dueAt: ticket.resolutionDueAt,
        completed: Boolean(ticket.resolvedAt),
        label: "resolution",
      },
    ];

    for (const check of checks) {
      if (!check.dueAt || check.completed || check.dueAt > warningLimit) continue;
      const overdue = check.dueAt <= now;
      const phase = overdue ? "overdue" : "due-soon";
      const notification = await createNotification({
        userId: ticket.assigneeId,
        type: "SLA_ALERT",
        title: overdue ? "SLA deadline exceeded" : "SLA deadline approaching",
        message: `${ticket.code} · ${check.label} ${overdue ? "is overdue" : "is due within 30 minutes"}: ${ticket.subject}`,
        link: "/tickets",
        dedupeKey: `sla:${ticket.id}:${check.kind}:${ticket[check.kind === "response" ? "responseDueAt" : "resolutionDueAt"]?.toISOString()}:${phase}`,
      });
      if (notification) created += 1;
      else duplicates += 1;
    }
  }

  return NextResponse.json({
    scanned: tickets.length,
    notificationsCreated: created,
    duplicatesSkipped: duplicates,
    warningWindowMinutes: WARNING_WINDOW_MS / 60000,
    truncated: tickets.length === MAX_TICKETS_PER_RUN,
  });
}
