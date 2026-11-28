import "server-only";
import { prisma } from "@/lib/prisma";

export async function getLocalOperator() {
  return prisma.user.upsert({
    where: { email: "workspace.admin@tecnico-pro.local" },
    update: { name: "Workspace Admin", role: "ADMIN", active: true },
    create: {
      id: "local-workspace-admin",
      name: "Workspace Admin",
      email: "workspace.admin@tecnico-pro.local",
      role: "ADMIN",
      active: true,
    },
  });
}
