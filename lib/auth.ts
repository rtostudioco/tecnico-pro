import "server-only";

import { createHash, createHmac, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import type { User } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export const AUTH_COOKIE = "tp_session";
export const SESSION_TTL_SECONDS = 60 * 60 * 8;

export type AuthUser = Pick<User, "id" | "name" | "email" | "role" | "active">;

function secret() {
  const value = process.env.AUTH_SECRET;
  if (!value || value.length < 32 || value.startsWith("REPLACE_")) throw new Error("AUTH_SECRET must be a unique random secret of at least 32 characters.");
  return value;
}

export function hashSessionToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export function hashClientIp(ip: string) {
  return createHmac("sha256", secret()).update(ip).digest("hex");
}

export function getClientIp(request: NextRequest) {
  return request.headers.get("x-real-ip")
    ?? request.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
    ?? "unknown";
}

export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const derived = await new Promise<Buffer>((resolve, reject) => {
    scrypt(password, salt, 64, { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }, (error, key) => {
      if (error) reject(error);
      else resolve(key as Buffer);
    });
  });
  return `scrypt$32768$8$1$${salt}$${derived.toString("hex")}`;
}

export async function verifyPassword(password: string, stored: string | null | undefined) {
  if (!stored) return false;
  const [algorithm, n, r, p, salt, expectedHex] = stored.split("$");
  if (algorithm !== "scrypt" || !salt || !expectedHex || Number(n) !== 32768 || Number(r) !== 8 || Number(p) !== 1) return false;
  const expected = Buffer.from(expectedHex, "hex");
  const actual = await new Promise<Buffer>((resolve, reject) => {
    scrypt(password, salt, expected.length, { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }, (error, key) => {
      if (error) reject(error);
      else resolve(key as Buffer);
    });
  });
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

function secureCookieForCurrentRuntime() {
  // Packaged desktop uses a private HTTP loopback origin (127.0.0.1).
  // Secure cookies are reserved for HTTPS web deployments.
  return process.env.NODE_ENV === "production" && process.env.TP_DESKTOP_RUNTIME !== "1";
}

export function setSessionCookie(response: NextResponse, token: string) {
  response.cookies.set(AUTH_COOKIE, token, {
    httpOnly: true,
    secure: secureCookieForCurrentRuntime(),
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export function clearSessionCookie(response: NextResponse) {
  response.cookies.set(AUTH_COOKIE, "", {
    httpOnly: true,
    secure: secureCookieForCurrentRuntime(),
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

export function assertSameOrigin(request: NextRequest) {
  const origin = request.headers.get("origin");
  const forwardedHost = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  const forwardedProto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  const expectedOrigin = forwardedHost
    ? `${forwardedProto ?? request.nextUrl.protocol.replace(":", "")}://${forwardedHost}`
    : request.nextUrl.origin;
  if (origin && origin !== expectedOrigin) {
    return NextResponse.json({ error: "ORIGIN_NOT_ALLOWED" }, { status: 403 });
  }
  if (request.headers.get("sec-fetch-site") === "cross-site") {
    return NextResponse.json({ error: "CROSS_SITE_REQUEST_BLOCKED" }, { status: 403 });
  }
  return null;
}

export async function requireApiUser(
  request: NextRequest,
  allowedRoles?: string[],
  mutating = false,
): Promise<{ user: AuthUser | null; response: NextResponse | null }> {
  if (mutating) {
    const originError = assertSameOrigin(request);
    if (originError) return { user: null, response: originError };
  }
  const token = request.cookies.get(AUTH_COOKIE)?.value;
  if (!token) return { user: null, response: NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 }) };

  const session = await prisma.userSession.findUnique({
    where: { tokenHash: hashSessionToken(token) },
    include: { user: { select: { id: true, name: true, email: true, role: true, active: true } } },
  });
  if (!session || session.expiresAt <= new Date() || !session.user.active) {
    if (session) await prisma.userSession.delete({ where: { id: session.id } }).catch(() => undefined);
    return { user: null, response: NextResponse.json({ error: "SESSION_EXPIRED" }, { status: 401 }) };
  }
  if (allowedRoles && !allowedRoles.includes(session.user.role)) {
    return { user: null, response: NextResponse.json({ error: "FORBIDDEN" }, { status: 403 }) };
  }
  return { user: session.user, response: null };
}

export async function writeAuditEvent(input: {
  actorId?: string | null;
  action: string;
  targetType?: string;
  targetId?: string;
  ipHash?: string;
  metadata?: Record<string, unknown>;
}) {
  await prisma.auditLog.create({
    data: {
      actorId: input.actorId ?? null,
      action: input.action,
      targetType: input.targetType ?? null,
      targetId: input.targetId ?? null,
      ipHash: input.ipHash ?? null,
      metadata: input.metadata ? JSON.stringify(input.metadata) : null,
    },
  });
}
