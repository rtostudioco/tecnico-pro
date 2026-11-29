import { randomBytes, scryptSync } from "node:crypto";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

function passwordHash(password) {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64, { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }).toString("hex");
  return `scrypt$32768$8$1$${salt}$${hash}`;
}

async function main() {
  const email = process.env.TP_ADMIN_EMAIL?.trim().toLowerCase();
  const name = process.env.TP_ADMIN_NAME?.trim();
  const password = process.env.TP_ADMIN_PASSWORD;
  if (!email || !name || !password) throw new Error("Set TP_ADMIN_EMAIL, TP_ADMIN_NAME and TP_ADMIN_PASSWORD before running this script.");
  if (password.length < 12 || !/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/[0-9]/.test(password) || !/[^A-Za-z0-9]/.test(password)) {
    throw new Error("Password must be at least 12 characters and include lower/upper case, a number and a symbol.");
  }
  const existingCredentialAdmins = await prisma.user.count({ where: { role: "ADMIN", passwordHash: { not: null } } });
  if (existingCredentialAdmins > 0) throw new Error("An administrator already has credentials. This bootstrap script is intentionally one-time.");
  const bootstrapAdmin = await prisma.user.findFirst({
    where: { role: "ADMIN", passwordHash: null },
    orderBy: { createdAt: "asc" },
    select: { id: true },
  });
  const existing = await prisma.user.findUnique({ where: { email }, select: { id: true } });
  if (existing && existing.id !== bootstrapAdmin?.id) throw new Error("That email already exists. Choose a different administrator email.");
  if (bootstrapAdmin) {
    await prisma.user.update({
      where: { id: bootstrapAdmin.id },
      data: { name, email, active: true, passwordHash: passwordHash(password), passwordUpdatedAt: new Date() },
    });
  } else {
    await prisma.user.create({
      data: { name, email, role: "ADMIN", active: true, passwordHash: passwordHash(password), passwordUpdatedAt: new Date() },
    });
  }
  console.log("Administrator created. Remove TP_ADMIN_PASSWORD from the current shell environment.");
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : "Administrator creation failed.");
  process.exitCode = 1;
}).finally(async () => prisma.$disconnect());
