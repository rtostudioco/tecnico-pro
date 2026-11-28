import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { runDifyDiagnostic } from "@/lib/dify";

export const runtime = "nodejs";

const schema = z.object({
  ticketId: z.string().max(80).optional(),
  subject: z.string().trim().min(3).max(180),
  description: z.string().trim().min(10).max(8000),
  assetContext: z.string().max(4000).optional(),
  userId: z.string().trim().min(1).max(100),
});

export async function POST(request: NextRequest) {
  // Keep the AI endpoint closed in production until session auth, role checks,
  // rate limiting and audit logging are implemented.
  if (process.env.NODE_ENV === "production") {
    return NextResponse.json(
      { error: "AUTHENTICATION_REQUIRED", message: "La integración Dify está deshabilitada en producción hasta implementar autenticación y autorización." },
      { status: 503 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 });
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "INVALID_INPUT", details: parsed.error.flatten() }, { status: 400 });
  }

  try {
    const result = await runDifyDiagnostic(parsed.data, parsed.data.userId);
    return NextResponse.json({
      status: "completed",
      answer: result.answer ?? "",
      conversationId: result.conversation_id ?? null,
      messageId: result.message_id ?? null,
      requiresTechnicianReview: true,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "UNKNOWN_ERROR";
    if (message === "DIFY_NOT_CONFIGURED") {
      return NextResponse.json({ error: "AI_NOT_CONFIGURED", message: "Configura DIFY_DIAGNOSTIC_API_KEY en el entorno del servidor." }, { status: 503 });
    }
    return NextResponse.json({ error: "AI_PROVIDER_ERROR" }, { status: 502 });
  }
}