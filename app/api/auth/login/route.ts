import { createHash, randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { AUTH_COOKIE, SESSION_TTL_SECONDS, getClientIp, hashClientIp, hashSessionToken, verifyPassword, writeAuditEvent, assertSameOrigin } from "@/lib/auth";

export const dynamic = "force-dynamic";

const schema = z.object({
  email: z.string().trim().email().max(160),
  password: z.string().min(1).max(256),
});

export async function POST(request: NextRequest) {
  const originError = assertSameOrigin(request);
  if (originError) return originError;
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "INVALID_CREDENTIALS" }, { status: 400 });

  try {
    const email = parsed.data.email.toLowerCase();
    const ipHash = hashClientIp(getClientIp(request));
    const attemptKey = createHash("sha256").update(ipHash + ":" + email).digest("hex");
    const now = new Date();
    await prisma.authAttempt.deleteMany({ where: { updatedAt: { lt: new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000) } } });
    await prisma.userSession.deleteMany({ where: { expiresAt: { lt: now } } });
    const attempt = await prisma.authAttempt.findUnique({ where: { key: attemptKey } });
    if (attempt?.blockedUntil && attempt.blockedUntil > now) {
      return NextResponse.json({ error: "LOGIN_TEMPORARILY_BLOCKED", message: "Demasiados intentos. Espera 15 minutos e inténtalo de nuevo." }, { status: 429 });
    }

    const user = await prisma.user.findUnique({ where: { email } });
    const fallbackHash = "scrypt$32768$8$1$00112233445566778899aabbccddeeff$" + "00".repeat(64);
    const passwordMatches = await verifyPassword(parsed.data.password, user?.passwordHash ?? fallbackHash);
    const valid = Boolean(user?.active && passwordMatches);
    if (!valid || !user) {
      const withinWindow = attempt && now.getTime() - attempt.windowStartedAt.getTime() < 15 * 60 * 1000;
      const failures = withinWindow ? attempt.failures + 1 : 1;
      await prisma.authAttempt.upsert({
        where: { key: attemptKey },
        create: { key: attemptKey, failures, windowStartedAt: now, blockedUntil: failures >= 5 ? new Date(now.getTime() + 15 * 60 * 1000) : null },
        update: { failures, windowStartedAt: now, blockedUntil: failures >= 5 ? new Date(now.getTime() + 15 * 60 * 1000) : null },
      });
      await writeAuditEvent({ actorId: user?.id, action: "LOGIN_FAILED", ipHash, metadata: { reason: "invalid_credentials" } });
      return NextResponse.json({ error: "INVALID_CREDENTIALS", message: "Correo o contraseña incorrectos." }, { status: 401 });
    }

    await prisma.authAttempt.deleteMany({ where: { key: attemptKey } });
    const token = randomBytes(32).toString("base64url");
    const expiresAt = new Date(now.getTime() + SESSION_TTL_SECONDS * 1000);
    await prisma.userSession.create({
      data: {
        tokenHash: hashSessionToken(token),
        userId: user.id,
        expiresAt,
        userAgent: request.headers.get("user-agent")?.slice(0, 300) ?? null,
      },
    });
    await writeAuditEvent({ actorId: user.id, action: "LOGIN_SUCCESS", ipHash });
    const response = NextResponse.json({
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
      expiresAt: expiresAt.toISOString(),
    });
    response.cookies.set(AUTH_COOKIE, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: SESSION_TTL_SECONDS,
    });
    return response;
  } catch {
    return NextResponse.json({ error: "AUTH_CONFIGURATION_ERROR", message: "La autenticación no está configurada. Revisa AUTH_SECRET." }, { status: 503 });
  }
}
