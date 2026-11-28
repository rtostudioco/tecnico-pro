import { TicketPriority } from "@prisma/client";

export const SLA_TARGETS = {
  [TicketPriority.CRITICAL]: { responseMinutes: 15, resolutionMinutes: 240 },
  [TicketPriority.HIGH]: { responseMinutes: 60, resolutionMinutes: 480 },
  [TicketPriority.MEDIUM]: { responseMinutes: 240, resolutionMinutes: 1440 },
  [TicketPriority.LOW]: { responseMinutes: 480, resolutionMinutes: 2880 },
} as const;

export function calculateSlaDeadlines(priority: TicketPriority, createdAt = new Date()) {
  const target = SLA_TARGETS[priority];
  return {
    responseDueAt: new Date(createdAt.getTime() + target.responseMinutes * 60_000),
    resolutionDueAt: new Date(createdAt.getTime() + target.resolutionMinutes * 60_000),
  };
}

export function getSlaTargetLabel(priority: TicketPriority) {
  const target = SLA_TARGETS[priority];
  return {
    response: target.responseMinutes,
    resolution: target.resolutionMinutes,
    unit: "calendar_minutes" as const,
  };
}
