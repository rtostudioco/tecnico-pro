import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApiUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

const updateSchema = z.object({
  id: z.string().min(1).optional(),
  readAll: z.boolean().optional(),
}).refine((value) => Boolean(value.id) !== Boolean(value.readAll), {
  message: "Provide either a notification id or readAll=true.",
});

export async function GET(request: NextRequest) {
  const auth = await requireApiUser(request);
  if (auth.response) return auth.response;
  const [notifications, unreadCount] = await Promise.all([
    prisma.notification.findMany({
      where: { userId: auth.user!.id },
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
    prisma.notification.count({ where: { userId: auth.user!.id, readAt: null } }),
  ]);
  return NextResponse.json({ notifications, unreadCount });
}

export async function PATCH(request: NextRequest) {
  const auth = await requireApiUser(request, undefined, true);
  if (auth.response) return auth.response;
  const parsed = updateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "VALIDATION_ERROR", details: parsed.error.flatten() }, { status: 400 });
  if (parsed.data.readAll) {
    const result = await prisma.notification.updateMany({
      where: { userId: auth.user!.id, readAt: null },
      data: { readAt: new Date() },
    });
    return NextResponse.json({ updated: result.count });
  }
  const notificationId = parsed.data.id;
  if (!notificationId) return NextResponse.json({ error: "VALIDATION_ERROR" }, { status: 400 });
  const result = await prisma.notification.updateMany({
    where: { id: notificationId, userId: auth.user!.id, readAt: null },
    data: { readAt: new Date() },
  });
  if (result.count === 0) {
    const existing = await prisma.notification.findFirst({ where: { id: notificationId, userId: auth.user!.id }, select: { id: true } });
    if (!existing) return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  }
  return NextResponse.json({ updated: result.count });
}
