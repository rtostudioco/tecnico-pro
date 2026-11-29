import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

function safeCell(value: unknown) {
  let text = value === null || value === undefined ? "" : String(value);
  if (/^[=+@\-\t\r]/.test(text)) text = "'" + text;
  return '"' + text.replace(/"/g, '""') + '"';
}

export async function GET(request: NextRequest) {
  const auth = await requireApiUser(request);
  if (auth.response) return auth.response;
  const params = request.nextUrl.searchParams;
  const from = params.get("from") ? new Date(params.get("from")!) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const toValue = params.get("to");
  const to = toValue ? new Date(toValue) : new Date();
  if (!Number.isFinite(from.getTime()) || !Number.isFinite(to.getTime()) || from > to) {
    return NextResponse.json({ error: "INVALID_DATE_RANGE" }, { status: 400 });
  }
  if (toValue && /^\d{4}-\d{2}-\d{2}$/.test(toValue)) to.setHours(23, 59, 59, 999);
  const createdAt = { gte: from, lte: to };
  const [tickets, workOrders] = await Promise.all([
    prisma.ticket.findMany({
      where: { createdAt },
      include: { customer: { select: { name: true } }, asset: { select: { assetTag: true, name: true } }, assignee: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
      take: 5000,
    }),
    prisma.workOrder.findMany({
      where: { createdAt },
      include: { ticket: { select: { code: true } }, asset: { select: { assetTag: true, name: true } }, assignee: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
      take: 5000,
    }),
  ]);
  const header = ["Record Type","Code","Title","Status","Priority / Type","Created At","Due At","Customer / Ticket","Asset","Assignee"];
  const rows = [
    ...tickets.map((ticket) => ["Ticket",ticket.code,ticket.subject,ticket.status,ticket.priority,ticket.createdAt.toISOString(),"",ticket.customer?.name??"",ticket.asset?ticket.asset.assetTag+" · "+ticket.asset.name:"",ticket.assignee?.name??""]),
    ...workOrders.map((order) => ["Work Order",order.code,order.title,order.status,order.type,order.createdAt.toISOString(),order.dueAt?.toISOString()??"",order.ticket?.code??"",order.asset?order.asset.assetTag+" · "+order.asset.name:"",order.assignee?.name??""]),
  ];
  const csv = "\uFEFF" + [header,...rows].map((row)=>row.map(safeCell).join(",")).join("\r\n");
  const fileDate = new Date().toISOString().slice(0,10);
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="tecnico-pro-report-${fileDate}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
