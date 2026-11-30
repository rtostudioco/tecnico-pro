import { randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  assertSameOrigin,
  hashPassword,
  hashSessionToken,
  SESSION_TTL_SECONDS,
} from "@/lib/auth";

export const dynamic = "force-dynamic";

const BOOTSTRAP_LOCK_KEY = "system:desktop-initial-admin-bootstrap";

const schema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(160),
  password: z.string()
    .min(12).max(128)
    .regex(/[a-z]/)
    .regex(/[A-Z]/)
    .regex(/[0-9]/)
    .regex(/[^A-Za-z0-9]/),
});

export async function POST(request: NextRequest) {
  if (process.env.TP_DESKTOP_RUNTIME !== "1") {
    return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  }

  const originError = assertSameOrigin(request);
  if (originError) return originError;

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({
      error: "VALIDATION_ERROR",
      message: "Completa los campos y utiliza una contraseña que cumpla todos los requisitos.",
    }, { status: 400 });
  }

  const name = parsed.data.name.trim();
  const email = parsed.data.email.trim().toLowerCase();
  const passwordHash = await hashPassword(parsed.data.password);

  try {
    const result = await prisma.$transaction(async (tx) => {
      const existingAdmin = await tx.user.findFirst({
        where: { role: "ADMIN", passwordHash: { not: null } },
        select: { id: true },
      });
      if (existingAdmin) return { error: "ALREADY_INITIALIZED" as const };

      // A permanent unique claim serializes concurrent first-run requests.
      // The admin-exists check remains authoritative after login-attempt cleanup.
      await tx.authAttempt.create({ data: { key: BOOTSTRAP_LOCK_KEY } });

      const passwordlessAdmin = await tx.user.findFirst({
        where: { role: "ADMIN", passwordHash: null },
        orderBy: { createdAt: "asc" },
        select: { id: true },
      });

      const user = passwordlessAdmin
        ? await tx.user.update({
            where: { id: passwordlessAdmin.id },
            data: {
              name,
              email,
              active: true,
              passwordHash,
              passwordUpdatedAt: new Date(),
            },
            select: { id: true, name: true, email: true, role: true },
          })
        : await tx.user.create({
            data: {
              name,
              email,
              role: "ADMIN",
              active: true,
              passwordHash,
              passwordUpdatedAt: new Date(),
            },
            select: { id: true, name: true, email: true, role: true },
          });

      await tx.auditLog.create({
        data: {
          actorId: user.id,
          action: "INITIAL_ADMIN_BOOTSTRAPPED",
          targetType: "User",
          targetId: user.id,
          metadata: JSON.stringify({ source: "desktop_first_run" }),
        },
      });

      return { user };
    });

    if ("error" in result) {
      return NextResponse.json({
        error: "ALREADY_INITIALIZED",
        message: "La configuración inicial ya fue completada. Inicia sesión con una cuenta administradora.",
      }, { status: 409 });
    }

    // Establish the administrator's first session immediately. The raw token
    // is only sent in the HttpOnly cookie; SQLite stores its SHA-256 digest.
    const token = randomBytes(32).toString("base64url");
    const now = new Date();
    const expiresAt = new Date(now.getTime() + SESSION_TTL_SECONDS * 1000);
    await prisma.userSession.create({
      data: {
        tokenHash: hashSessionToken(token),
        userId: result.user.id,
        expiresAt,
        userAgent: request.headers.get("user-agent")?.slice(0, 300) ?? null,
      },
    });

    const response = NextResponse.json({
      success: true,
      message: "Administrador creado. Tu sesión está iniciada.",
      user: result.user,
    }, { status: 201 });
    response.cookies.set("tp_session", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: SESSION_TTL_SECONDS,
    });
    return response;
  } catch (error) {
    if (error && typeof error === "object" && "code" in error &&
      (error.code === "P2002" || error.code === "P2034")) {
      return NextResponse.json({
        error: "ALREADY_INITIALIZED",
        message: "La configuración inicial ya fue utilizada o está siendo completada en otra ventana.",
      }, { status: 409 });
    }
    return NextResponse.json({
      error: "BOOTSTRAP_FAILED",
      message: "No fue posible completar la configuración inicial. Reinicia la aplicación e inténtalo de nuevo.",
    }, { status: 503 });
  }
}
