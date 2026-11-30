import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const expectedToken = process.env.TP_DESKTOP_READY_TOKEN;
  if (
    expectedToken &&
    request.headers.get("x-tp-desktop-ready") !== expectedToken
  ) {
    return NextResponse.json({ status: "not-found" }, { status: 404 });
  }

  try {
    // Readiness means the app can reach its actual database, not only that
    // the Next.js HTTP listener has started. This also exercises Prisma from
    // the packaged server process during the Electron startup smoke test.
    await prisma.$queryRaw`SELECT 1`;
  } catch {
    return NextResponse.json({ status: "unavailable" }, {
      status: 503,
      headers: { "Cache-Control": "no-store" },
    });
  }

  return NextResponse.json({
    status: "ok",
    application: "tecnico-pro",
    database: "ok",
    version: "0.1.0",
    timestamp: new Date().toISOString(),
  }, {
    headers: { "Cache-Control": "no-store" },
  });
}
