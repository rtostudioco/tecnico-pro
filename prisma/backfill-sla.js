const { PrismaClient, TicketPriority } = require("@prisma/client");

const prisma = new PrismaClient();

const targets = {
  [TicketPriority.CRITICAL]: { responseMinutes: 15, resolutionMinutes: 240 },
  [TicketPriority.HIGH]: { responseMinutes: 60, resolutionMinutes: 480 },
  [TicketPriority.MEDIUM]: { responseMinutes: 240, resolutionMinutes: 1440 },
  [TicketPriority.LOW]: { responseMinutes: 480, resolutionMinutes: 2880 },
};

async function main() {
  const tickets = await prisma.ticket.findMany({
    where: { OR: [{ responseDueAt: null }, { resolutionDueAt: null }] },
    select: { id: true, priority: true, createdAt: true },
  });

  for (const ticket of tickets) {
    const target = targets[ticket.priority];
    await prisma.ticket.update({
      where: { id: ticket.id },
      data: {
        responseDueAt: new Date(ticket.createdAt.getTime() + target.responseMinutes * 60_000),
        resolutionDueAt: new Date(ticket.createdAt.getTime() + target.resolutionMinutes * 60_000),
      },
    });
  }

  console.log(`SLA calculado para ${tickets.length} tickets existentes.`);
}

main()
  .catch((error) => {
    console.error("No fue posible completar el backfill de SLA:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
