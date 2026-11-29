import { NextRequest, NextResponse } from "next/server";
import { AUTH_COOKIE, clearSessionCookie, getClientIp, hashClientIp, hashSessionToken, writeAuditEvent, assertSameOrigin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(request: NextRequest) {
  const originError = assertSameOrigin(request);
  if (originError) return originError;
  const token = request.cookies.get(AUTH_COOKIE)?.value;
  if (token) {
    const session = await prisma.userSession.findUnique({ where: { tokenHash: hashSessionToken(token) }, select: { id: true, userId: true } });
    if (session) {
      await prisma.userSession.delete({ where: { id: session.id } });
      await writeAuditEvent({ actorId: session.userId, action: "LOGOUT", ipHash: hashClientIp(getClientIp(request)) });
    }
  }
  const response = NextResponse.json({ success: true });
  clearSessionCookie(response);
  return response;
}
