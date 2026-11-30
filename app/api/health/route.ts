import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const expectedToken = process.env.TP_DESKTOP_READY_TOKEN;
  if (
    expectedToken &&
    request.headers.get("x-tp-desktop-ready") !== expectedToken
  ) {
    return NextResponse.json({ status: "not-found" }, { status: 404 });
  }

  return NextResponse.json({
    status: "ok",
    application: "tecnico-pro",
    version: "0.1.0",
    timestamp: new Date().toISOString(),
  }, {
    headers: { "Cache-Control": "no-store" },
  });
}
