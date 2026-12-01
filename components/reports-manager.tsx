"use client";

import { useEffect, useMemo, useState } from "react";
import { useLocale } from "./locale-provider";
import Link from "next/link";
import { ArrowLeft, BarChart3, CalendarDays, Download, LoaderCircle, RefreshCw, TrendingUp } from "lucide-react";

type Summary = {
  period:{from:string;to:string};
  tickets:{total:number;byStatus:{status:string;count:number}[];byPriority:{priority:string;count:number}[];overdueResponse:number;overdueResolution:number;averageResolutionHours:number|null};
  workOrders:{total:number;byStatus:{status:string;count:number}[];overdue:number};
  maintenance:{events:number;totalCostCop:number};
};
const ticketStatusName:Record<string,string>={OPEN:"Open",IN_PROGRESS:"In progress",WAITING:"Waiting",RESOLVED:"Resolved",CLOSED:"Closed"};
const priorityName:Record<string,string>={LOW:"Low",MEDIUM:"Medium",HIGH:"High",CRITICAL:"Critical"};
const workStatusName:Record<string,string>={PLANNED:"Planned",IN_PROGRESS:"In progress",ON_HOLD:"On hold",COMPLETED:"Completed",CANCELLED:"Cancelled"};
function localDate(value:Date){const year=value.getFullYear();const month=String(value.getMonth()+1).padStart(2,"0");const day=String(value.getDate()).padStart(2,"0");return `${year}-${month}-${day}`;}
function barWidth(value:number,max:number){return max>0?Math.max(3,(value/max)*100):0;}

export default function ReportsManager(){
  const { locale } = useLocale();
  const es = locale === "es";
  const today=new Date();
  const initialFrom=new Date(today.getTime()-30*24*60*60*1000);
  const [from,setFrom]=useState(localDate(initialFrom));
  const [to,setTo]=useState(localDate(today));
  const [summary,setSummary]=useState<Summary|null>(null);
  const [loading,setLoading]=useState(true);
  const [exporting,setExporting]=useState(false);
  const [error,setError]=useState("");
  const [notice,setNotice]=useState("");

  async function load(){
    setLoading(true);setError("");setNotice("");
    try{
      const response=await fetch(`/api/reports/summary?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`,{cache:"no-store"});
      const payload=await response.json().catch(()=>({}));
      if(!response.ok)throw new Error(payload.message??payload.error??(es ? "No fue posible generar el reporte." : "Could not generate the report."));
      setSummary(payload);
    }catch(cause){setError(cause instanceof Error?cause.message:(es ? "Error de conexión." : "Connection error."));}
    finally{setLoading(false);}
  }
  useEffect(()=>{void load();},[]);
  const statusMax=useMemo(()=>Math.max(1,...(summary?.tickets.byStatus.map(x=>x.count)??[])),[summary]);
  const priorityMax=useMemo(()=>Math.max(1,...(summary?.tickets.byPriority.map(x=>x.count)??[])),[summary]);
  const workMax=useMemo(()=>Math.max(1,...(summary?.workOrders.byStatus.map(x=>x.count)??[])),[summary]);

  async function exportCsv(){
    setExporting(true);setError("");setNotice("");
    try{
      const response=await fetch(`/api/reports/export?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`,{cache:"no-store"});
      if(!response.ok){
        const payload=await response.json().catch(()=>({}));
        throw new Error(payload.message??payload.error??(es ? "No fue posible exportar el reporte." : "Could not export the report."));
      }
      const blob=await response.blob();
      const objectUrl=URL.createObjectURL(blob);
      const link=document.createElement("a");
      link.href=objectUrl;
      link.download=`tecnico-pro-report-${localDate(new Date())}.csv`;
      document.body.appendChild(link);link.click();link.remove();
      window.setTimeout(()=>URL.revokeObjectURL(objectUrl),1500);
      setNotice((es ? "Reporte CSV generado." : "CSV report generated."));
    }catch(cause){setError(cause instanceof Error?cause.message:(es ? "Error al exportar." : "Export error."));}
    finally{setExporting(false);}
  }

  return <div className="min-h-screen bg-[#0b0e13] px-4 py-8 text-white sm:px-8"><div className="mx-auto max-w-6xl">
    <header className="mb-8 flex flex-wrap items-end justify-between gap-4"><div><Link href="/" className="mb-4 inline-flex items-center gap-2 text-[10px] text-slate-500 hover:text-white"><ArrowLeft size={13}/>{es ? "Centro de operaciones" : "Command Center"}</Link><div className="flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-xl border border-sky-300/20 bg-sky-300/[.07] text-sky-200"><BarChart3 size={19}/></div><div><div className="text-[9px] tracking-[.2em] text-sky-300">OPERATIONS / INTELLIGENCE</div><h1 className="mt-1 text-[23px] font-semibold tracking-tight">{es ? "Informes y analítica" : "Reports & Analytics"}</h1></div></div><p className="mt-3 text-[11px] text-slate-500">{es ? "Rendimiento operativo, exposición a SLA y carga de trabajo." : "Operational performance, SLA exposure and service workload."}</p></div><button onClick={()=>void exportCsv()} disabled={!summary||loading||exporting} className="flex items-center gap-2 rounded-xl bg-sky-300 px-3 py-2.5 text-[10px] font-semibold text-[#07121a] hover:bg-sky-200 disabled:opacity-40">{exporting?<LoaderCircle size={13} className="animate-spin"/>:<Download size={13}/>}{es ? "Exportar CSV" : "Export CSV"}</button></header>
    <section className="mb-5 flex flex-wrap items-end gap-3 rounded-2xl border border-white/[.07] bg-[#11151c] p-4"><label className="text-[9px] text-slate-400">{es ? "DESDE" : "FROM"}<input type="date" value={from} max={to} onChange={e=>setFrom(e.target.value)} className="mt-1.5 block rounded-lg border border-white/10 bg-[#171b23] px-3 py-2 text-[10px] text-white outline-none focus:border-sky-300/40"/></label><label className="text-[9px] text-slate-400">{es ? "HASTA" : "TO"}<input type="date" value={to} min={from} onChange={e=>setTo(e.target.value)} className="mt-1.5 block rounded-lg border border-white/10 bg-[#171b23] px-3 py-2 text-[10px] text-white outline-none focus:border-sky-300/40"/></label><button onClick={()=>void load()} disabled={loading||!from||!to} className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/[.04] px-3 py-2.5 text-[10px] text-slate-300 hover:bg-white/[.08] disabled:opacity-40">{loading?<LoaderCircle size={13} className="animate-spin"/>:<RefreshCw size={13}/>}{es ? "Generar informe" : "Generate report"}</button><div className="ml-auto flex items-center gap-2 text-[9px] text-slate-600"><CalendarDays size={12}/>{es ? "Fechas del calendario local" : "Local calendar dates"}</div></section>
    {error&&<div role="alert" className="mb-4 rounded-xl border border-rose-400/20 bg-rose-400/[.06] px-4 py-3 text-[10px] text-rose-200">{error}</div>}
    {notice&&<div className="mb-4 rounded-xl border border-emerald-400/20 bg-emerald-400/[.06] px-4 py-3 text-[10px] text-emerald-200">{notice}</div>}
    {loading&&!summary?<div className="flex justify-center gap-2 py-20 text-[11px] text-slate-500"><LoaderCircle size={15} className="animate-spin"/>{es ? "Calculando métricas operativas..." : "Calculating operational metrics..."}</div>:summary&&<div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4"><div className="rounded-2xl border border-white/[.07] bg-white/[.025] p-4"><div className="text-[9px] tracking-widest text-slate-500">{es ? "TICKETS CREADOS" : "TICKETS CREATED"}</div><div className="mt-2 text-2xl font-semibold">{summary.tickets.total.toLocaleString(es ? "es-CO" : "en-US")}</div></div><div className="rounded-2xl border border-white/[.07] bg-white/[.025] p-4"><div className="text-[9px] tracking-widest text-slate-500">{es ? "ÓRDENES DE TRABAJO" : "WORK ORDERS"}</div><div className="mt-2 text-2xl font-semibold">{summary.workOrders.total.toLocaleString(es ? "es-CO" : "en-US")}</div></div><div className="rounded-2xl border border-rose-400/15 bg-rose-400/[.035] p-4"><div className="text-[9px] tracking-widest text-rose-200/70">{es ? "RIESGO DE INCUMPLIMIENTO SLA" : "SLA BREACH EXPOSURE"}</div><div className="mt-2 text-2xl font-semibold text-rose-200">{(summary.tickets.overdueResponse+summary.tickets.overdueResolution).toLocaleString(es ? "es-CO" : "en-US")}</div><div className="mt-1 text-[8px] text-slate-600">{es ? "Plazos de respuesta y resolución" : "Response + resolution deadlines"}</div></div><div className="rounded-2xl border border-white/[.07] bg-white/[.025] p-4"><div className="text-[9px] tracking-widest text-slate-500">{es ? "RESOLUCIÓN PROMEDIO" : "AVG. RESOLUTION"}</div><div className="mt-2 text-2xl font-semibold">{summary.tickets.averageResolutionHours===null?"—":summary.tickets.averageResolutionHours+"h"}</div></div></div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2"><section className="rounded-2xl border border-white/[.07] bg-[#11151c] p-5"><div className="mb-5 flex items-center justify-between"><div><div className="text-[9px] tracking-[.18em] text-slate-500">{es ? "MESA DE SERVICIO" : "SERVICE DESK"}</div><h2 className="mt-1 text-[13px] font-semibold">{es ? "Tickets por estado" : "Tickets by status"}</h2></div><TrendingUp size={15} className="text-sky-300"/></div><div className="space-y-4">{summary.tickets.byStatus.map(item=><div key={item.status}><div className="mb-1.5 flex justify-between text-[9px]"><span className="text-slate-400">{(es ? ({OPEN:"Abierto",IN_PROGRESS:"En progreso",WAITING:"En espera",RESOLVED:"Resuelto",CLOSED:"Cerrado"} as Record<string,string>)[item.status] : ticketStatusName[item.status])??item.status}</span><b className="font-semibold text-slate-200">{item.count}</b></div><div className="h-1.5 overflow-hidden rounded-full bg-white/[.06]"><div className="h-full rounded-full bg-sky-300" style={{width:barWidth(item.count,statusMax)+"%"}}/></div></div>)}{summary.tickets.byStatus.length===0&&<p className="py-6 text-center text-[10px] text-slate-600">{es ? "Sin actividad de tickets en este período." : "No ticket activity in this period."}</p>}</div></section>
      <section className="rounded-2xl border border-white/[.07] bg-[#11151c] p-5"><div className="mb-5"><div className="text-[9px] tracking-[.18em] text-slate-500">{es ? "PERFIL DE PRIORIDAD" : "PRIORITY PROFILE"}</div><h2 className="mt-1 text-[13px] font-semibold">{es ? "Tickets por prioridad" : "Tickets by priority"}</h2></div><div className="space-y-4">{summary.tickets.byPriority.map(item=><div key={item.priority}><div className="mb-1.5 flex justify-between text-[9px]"><span className="text-slate-400">{(es ? ({LOW:"Baja",MEDIUM:"Media",HIGH:"Alta",CRITICAL:"Crítica"} as Record<string,string>)[item.priority] : priorityName[item.priority])??item.priority}</span><b className="font-semibold text-slate-200">{item.count}</b></div><div className="h-1.5 overflow-hidden rounded-full bg-white/[.06]"><div className="h-full rounded-full bg-emerald-300" style={{width:barWidth(item.count,priorityMax)+"%"}}/></div></div>)}{summary.tickets.byPriority.length===0&&<p className="py-6 text-center text-[10px] text-slate-600">{es ? "Sin datos de prioridad en este período." : "No priority data in this period."}</p>}</div></section></div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2"><section className="rounded-2xl border border-white/[.07] bg-[#11151c] p-5"><div className="mb-5"><div className="text-[9px] tracking-[.18em] text-slate-500">{es ? "SERVICIO EN CAMPO" : "FIELD SERVICE"}</div><h2 className="mt-1 text-[13px] font-semibold">{es ? "Ciclo de vida de órdenes" : "Work order lifecycle"}</h2></div><div className="space-y-4">{summary.workOrders.byStatus.map(item=><div key={item.status}><div className="mb-1.5 flex justify-between text-[9px]"><span className="text-slate-400">{(es ? ({PLANNED:"Planificada",IN_PROGRESS:"En progreso",ON_HOLD:"En pausa",COMPLETED:"Completada",CANCELLED:"Cancelada"} as Record<string,string>)[item.status] : workStatusName[item.status])??item.status}</span><b className="font-semibold text-slate-200">{item.count}</b></div><div className="h-1.5 overflow-hidden rounded-full bg-white/[.06]"><div className="h-full rounded-full bg-rose-300" style={{width:barWidth(item.count,workMax)+"%"}}/></div></div>)}{summary.workOrders.byStatus.length===0&&<p className="py-6 text-center text-[10px] text-slate-600">{es ? "Sin órdenes de trabajo en este período." : "No work orders in this period."}</p>}</div><div className="mt-5 rounded-xl border border-rose-300/10 bg-rose-300/[.035] p-3 text-[9px] text-slate-400"><b className="text-rose-200">{summary.workOrders.overdue}</b> {es ? "órdenes vencidas" : "overdue work orders"}</div></section>
      <section className="rounded-2xl border border-white/[.07] bg-[#11151c] p-5"><div className="mb-5"><div className="text-[9px] tracking-[.18em] text-slate-500">{es ? "MANTENIMIENTO DE ACTIVOS" : "ASSET MAINTENANCE"}</div><h2 className="mt-1 text-[13px] font-semibold">{es ? "Actividad de mantenimiento" : "Maintenance activity"}</h2></div><div className="grid grid-cols-2 gap-3"><div className="rounded-xl border border-white/[.06] bg-white/[.02] p-4"><div className="text-[9px] text-slate-500">{es ? "EVENTOS DE SERVICIO" : "SERVICE EVENTS"}</div><div className="mt-2 text-2xl font-semibold">{summary.maintenance.events}</div></div><div className="rounded-xl border border-white/[.06] bg-white/[.02] p-4"><div className="text-[9px] text-slate-500">{es ? "COSTO REGISTRADO" : "RECORDED COST"}</div><div className="mt-2 text-[17px] font-semibold">{new Intl.NumberFormat(es ? "es-CO" : "en-US",{style:"currency",currency:"COP",maximumFractionDigits:0}).format(summary.maintenance.totalCostCop)}</div></div></div><div className="mt-4 space-y-2 text-[9px] text-slate-500"><div className="flex justify-between"><span>{es ? "Respuestas iniciales vencidas" : "Overdue first response"}</span><b className="text-rose-200">{summary.tickets.overdueResponse}</b></div><div className="flex justify-between"><span>{es ? "Resoluciones vencidas" : "Overdue resolution"}</span><b className="text-rose-200">{summary.tickets.overdueResolution}</b></div></div></section></div>
      <p className="text-[9px] leading-5 text-slate-600">{es ? "Las métricas usan las fechas de creación de tickets/órdenes y las fechas de mantenimiento dentro del rango local seleccionado. La exposición SLA cuenta registros actualmente vencidos creados en ese rango. La resolución promedio usa horas corridas, no horas hábiles. La exportación CSV está limitada a 5.000 tickets y 5.000 órdenes por solicitud." : "Metrics are based on ticket/work-order creation dates and maintenance performed dates within the selected local calendar range. SLA exposure counts currently overdue records created in that range. Average resolution is elapsed hours, not business hours. CSV export is capped at 5,000 tickets and 5,000 work orders per request."}</p>
    </div>}
    <footer className="mt-6 flex justify-between border-t border-white/[.06] pt-4 text-[9px] text-slate-600"><span>© 2026 RTO Studio · Técnico Pro</span><span>{es ? "Informes y analítica" : "Reports & Analytics"} 2.1</span></footer>
  </div></div>;
}
