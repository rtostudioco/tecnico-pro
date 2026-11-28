const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

async function main() {
  const technicians = [
    { id: "demo-tech-ana", name: "Ana Martínez", email: "ana.demo@tecnico-pro.local", role: "TECHNICIAN" },
    { id: "demo-tech-carlos", name: "Carlos Herrera", email: "carlos.demo@tecnico-pro.local", role: "TECHNICIAN" },
    { id: "demo-tech-admin", name: "Workspace Admin", email: "workspace.admin@tecnico-pro.local", role: "ADMIN" },
  ];

  for (const technician of technicians) {
    await prisma.user.upsert({
      where: { id: technician.id },
      update: { name: technician.name, email: technician.email, role: technician.role, active: true },
      create: { ...technician, active: true },
    });
  }

  const customers = [
    { id: "demo-customer-nexa", name: "Nexa Logistics (DEMO)", company: "Nexa Logistics" },
    { id: "demo-customer-altura", name: "Grupo Altura (DEMO)", company: "Grupo Altura" },
    { id: "demo-customer-clinica", name: "Clínica del Norte (DEMO)", company: "Clínica del Norte" },
  ];

  for (const customer of customers) {
    await prisma.customer.upsert({
      where: { id: customer.id },
      update: { name: customer.name, company: customer.company, active: true },
      create: { ...customer, active: true },
    });
  }

  const demoTickets = [
    {
      id: "demo-ticket-0248",
      code: "TP-DEMO-0248",
      subject: "Workstation no inicia después de actualización",
      description: "Equipo de demostración. Revisar el inicio de Windows después de instalar actualizaciones.",
      status: "IN_PROGRESS",
      priority: "HIGH",
      customerId: "demo-customer-nexa",
      assigneeId: "demo-tech-ana",
    },
    {
      id: "demo-ticket-0247",
      code: "TP-DEMO-0247",
      subject: "Pérdida intermitente de conectividad LAN",
      description: "Equipo de demostración. Investigar pérdida intermitente de conectividad en la red local.",
      status: "OPEN",
      priority: "MEDIUM",
      customerId: "demo-customer-altura",
      assigneeId: "demo-tech-carlos",
    },
    {
      id: "demo-ticket-0246",
      code: "TP-DEMO-0246",
      subject: "Renovación de certificado SSL",
      description: "Equipo de demostración. Verificar la fecha de expiración y planificar la renovación del certificado.",
      status: "WAITING",
      priority: "LOW",
      customerId: "demo-customer-clinica",
      assigneeId: null,
    },
  ];

  for (const ticket of demoTickets) {
    await prisma.ticket.upsert({
      where: { code: ticket.code },
      update: {
        subject: ticket.subject,
        description: ticket.description,
        status: ticket.status,
        priority: ticket.priority,
        customerId: ticket.customerId,
        assigneeId: ticket.assigneeId,
      },
      create: ticket,
    });
  }

  console.log("Técnico Pro: datos de demostración preparados.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
