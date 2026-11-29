import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { hashPassword, requireApiUser, writeAuditEvent } from "@/lib/auth";

export const dynamic = "force-dynamic";

const strongPassword = z.string()
  .min(12).max(128)
  .regex(/[a-z]/, "Include a lowercase letter.")
  .regex(/[A-Z]/, "Include an uppercase letter.")
  .regex(/[0-9]/, "Include a number.")
  .regex(/[^A-Za-z0-9]/, "Include a symbol.");

const createSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(160),
  role: z.enum(["ADMIN", "TECHNICIAN"]).default("TECHNICIAN"),
  password: strongPassword,
});

const updateSchema = z.object({
  id: z.string().min(1),
  active: z.boolean().optional(),
  role: z.enum(["ADMIN", "TECHNICIAN"]).optional(),
  password: strongPassword.optional(),
}).refine((data) => data.active !== undefined || data.role !== undefined || data.password !== undefined, {
  message: "Specify at least one account field to update.",
});

export async function GET(request: NextRequest) {
  const auth = await requireApiUser(request, ["ADMIN"]);
  if (auth.response) return auth.response;
  const users = await prisma.user.findMany({
    select: {
      id: true, name: true, email: true, role: true, active: true, createdAt: true, updatedAt: true, passwordUpdatedAt: true,
      _count: { select: { assignedTickets: true, sessions: true } },
    },
    orderBy: [{ active: "desc" }, { role: "asc" }, { name: "asc" }],
  });
  return NextResponse.json({ users, currentUserId: auth.user!.id });
}

export async function POST(request: NextRequest) {
  const auth = await requireApiUser(request, ["ADMIN"], true);
  if (auth.response) return auth.response;
  const parsed = createSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "VALIDATION_ERROR", details: parsed.error.flatten() }, { status: 400 });
  const data = parsed.data;
  try {
    const passwordHashValue = await hashPassword(data.password);
    const user = await prisma.user.create({
      data: {
        name: data.name,
        email: data.email.toLowerCase(),
        role: data.role,
        active: true,
        passwordHash: passwordHashValue,
        passwordUpdatedAt: new Date(),
      },
      select: { id: true, name: true, email: true, role: true, active: true, createdAt: true },
    });
    await writeAuditEvent({ actorId: auth.user!.id, action: "USER_CREATED", targetType: "User", targetId: user.id, metadata: { role: user.role } });
    return NextResponse.json({ user }, { status: 201 });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") {
      return NextResponse.json({ error: "EMAIL_ALREADY_EXISTS", message: "Ya existe una cuenta con ese correo." }, { status: 409 });
    }
    throw error;
  }
}

export async function PATCH(request: NextRequest) {
  const auth = await requireApiUser(request, ["ADMIN"], true);
  if (auth.response) return auth.response;
  const parsed = updateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "VALIDATION_ERROR", details: parsed.error.flatten() }, { status: 400 });
  const { id, ...changes } = parsed.data;
  const target = await prisma.user.findUnique({ where: { id }, select: { id: true, role: true, active: true } });
  if (!target) return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });

  const nextRole = changes.role ?? target.role;
  const nextActive = changes.active ?? target.active;
  if (target.id === auth.user!.id && !nextActive) {
    return NextResponse.json({ error: "CANNOT_DEACTIVATE_SELF", message: "No puedes desactivar tu propia cuenta." }, { status: 400 });
  }
  const passwordHashValue = changes.password ? await hashPassword(changes.password) : undefined;
  const result = await prisma.$transaction(async (tx) => {
    const currentTarget = await tx.user.findUnique({ where: { id }, select: { id: true, role: true, active: true } });
    if (!currentTarget) return { error: "NOT_FOUND" as const };
    const nextRole = changes.role ?? currentTarget.role;
    const nextActive = changes.active ?? currentTarget.active;
    if (currentTarget.role === "ADMIN" && currentTarget.active && (nextRole !== "ADMIN" || !nextActive)) {
      const activeAdmins = await tx.user.count({ where: { role: "ADMIN", active: true } });
      if (activeAdmins <= 1) return { error: "LAST_ACTIVE_ADMIN" as const };
    }
    const updated = await tx.user.update({
      where: { id },
      data: {
        ...(changes.active !== undefined ? { active: changes.active } : {}),
        ...(changes.role !== undefined ? { role: changes.role } : {}),
        ...(passwordHashValue ? { passwordHash: passwordHashValue, passwordUpdatedAt: new Date() } : {}),
      },
      select: { id: true, name: true, email: true, role: true, active: true, passwordUpdatedAt: true },
    });
    if (changes.active === false || passwordHashValue) {
      await tx.userSession.deleteMany({ where: { userId: id } });
    }
    return { user: updated };
  });
  if ("error" in result) {
    if (result.error === "LAST_ACTIVE_ADMIN") return NextResponse.json({ error: "LAST_ACTIVE_ADMIN", message: "Debe existir al menos un administrador activo." }, { status: 409 });
    return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  }
  const user = result.user;
  await writeAuditEvent({
    actorId: auth.user!.id,
    action: passwordHashValue ? "USER_PASSWORD_RESET" : changes.active !== undefined ? "USER_STATUS_UPDATED" : "USER_ROLE_UPDATED",
    targetType: "User",
    targetId: id,
    metadata: { role: user.role, active: user.active },
  });
  return NextResponse.json({ user });
}
