import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiUser, writeAuditEvent } from "@/lib/auth";
import { runDifyDiagnostic } from "@/lib/dify";

export const dynamic = "force-dynamic";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireApiUser(request, undefined, true);
  if (auth.response) return auth.response;
  const { id } = await context.params;
  const ticket = await prisma.ticket.findUnique({
    where: { id },
    include: {
      asset: { select: { assetTag: true, name: true, category: true, manufacturer: true, model: true } },
    },
  });
  if (!ticket) return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });

  try {
    const result = await runDifyDiagnostic({
      ticketId: ticket.code,
      subject: ticket.subject,
      description: ticket.description,
      assetContext: ticket.asset ? JSON.stringify(ticket.asset) : undefined,
    }, auth.user!.id);
    const answer = result.answer?.trim().slice(0, 8000);
    if (!answer) return NextResponse.json({ error: "EMPTY_AI_RESPONSE", message: "Dify no devolvió una recomendación utilizable." }, { status: 502 });
    const observation = await prisma.observation.create({
      data: {
        ticketId: ticket.id,
        authorId: auth.user!.id,
        visibility: "INTERNAL",
        content: "DIFY AI ASSIST — advisory only\n\n" + answer,
      },
      include: { author: { select: { id: true, name: true } } },
    });
    await writeAuditEvent({
      actorId: auth.user!.id,
      action: "DIFY_DIAGNOSIS_REQUESTED",
      targetType: "Ticket",
      targetId: ticket.id,
      metadata: { provider: "Dify", messageId: result.message_id ?? null },
    });
    return NextResponse.json({ answer, observation, provider: "Dify", advisory: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "DIFY_REQUEST_FAILED";
    if (message === "DIFY_NOT_CONFIGURED") {
      return NextResponse.json({ error: message, message: "Dify no está configurado. Añade DIFY_BASE_URL y DIFY_DIAGNOSTIC_API_KEY en el entorno del servidor." }, { status: 503 });
    }
    if (message === "DIFY_TIMEOUT") {
      return NextResponse.json({ error: message, message: "Dify tardó demasiado en responder. Inténtalo nuevamente." }, { status: 504 });
    }
    return NextResponse.json({ error: "DIFY_REQUEST_FAILED", message: "No fue posible obtener el diagnóstico de Dify. Revisa el servicio y su configuración." }, { status: 502 });
  }
}
