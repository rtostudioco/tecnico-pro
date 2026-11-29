import { randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { SESSION_TTL_SECONDS, hashPassword, hashSessionToken, requireApiUser, verifyPassword, writeAuditEvent, AUTH_COOKIE } from "@/lib/auth";

export const dynamic = "force-dynamic";

const schema = z.object({
  currentPassword: z.string().min(1).max(256),
  newPassword: z.string().min(12).max(128)
    .regex(/[a-z]/).regex(/[A-Z]/).regex(/[0-9]/).regex(/[^A-Za-z0-9]/),
});

export async function POST(request: NextRequest) {
  const auth = await requireApiUser(request, undefined, true);
  if (auth.response) return auth.response;
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "VALIDATION_ERROR", message: "La nueva contraseña debe tener al menos 12 caracteres e incluir mayúscula, minúscula, número y símbolo." }, { status: 400 });
  if (parsed.data.currentPassword === parsed.data.newPassword) {
    return NextResponse.json({ error: "PASSWORD_UNCHANGED", message: "La nueva contraseña debe ser diferente de la actual." }, { status: 400 });
  }

  const user = await prisma.user.findUnique({ where: { id: auth.user!.id }, select: { id: true, passwordHash: true } });
  if (!user || !(await verifyPassword(parsed.data.currentPassword, user.passwordHash))) {
    return NextResponse.json({ error: "CURRENT_PASSWORD_INVALID", message: "La contraseña actual no es correcta." }, { status: 400 });
  }

  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_TTL_SECONDS * 1000);
  const passwordHashValue = await hashPassword(parsed.data.newPassword);
  await prisma.$transaction(async (tx) => {
    await tx.user.update({ where: { id: user.id }, data: { passwordHash: passwordHashValue, passwordUpdatedAt: new Date() } });
    await tx.userSession.deleteMany({ where: { userId: user.id } });
    await tx.userSession.create({
      data: { tokenHash: hashSessionToken(token), userId: user.id, expiresAt, userAgent: request.headers.get("user-agent")?.slice(0, 300) ?? null },
    });
  });
  await writeAuditEvent({ actorId: user.id, action: "USER_PASSWORD_CHANGED", targetType: "User", targetId: user.id });
  const response = NextResponse.json({ success: true, expiresAt: expiresAt.toISOString() });
  response.cookies.set(AUTH_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
  return response;
}
