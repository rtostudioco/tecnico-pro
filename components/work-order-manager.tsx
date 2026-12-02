"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useLocale } from "./locale-provider";
import { ArrowLeft, CalendarClock, CheckCircle2, ClipboardList, LoaderCircle, Plus, RefreshCw, Wrench } from "lucide-react";

type Status = "PLANNED" | "IN_PROGRESS" | "ON_HOLD" | "COMPLETED" | "CANCELLED";
type WorkType = "PREVENTIVE" | "CORRECTIVE" | "INSTALLATION" | "CONFIGURATION" | "INSPECTION";
type TicketOption = { id: string; code: string; subject: string; asset: { id: string } | null };
type AssetOption = { id: string; assetTag: string; name: string; status: string };
type Technician = { id: string; name: string; role: string };
type WorkOrder = { id: string; code: string; title: string; description: string; type: WorkType; status: Status; scheduledAt: string | null; dueAt: string | null; completedAt: string | null; ticket: { id: string; code: string; subject: string; status: string } | null; asset: { id: string; assetTag: string; name: string; category: string } | null; assignee: { id: string; name: string; email: string; role: string } | null; createdBy: { id: string; name: string } | null };

const statusName: Record<Status,string> = { PLANNED:"Planned", IN_PROGRESS:"In progress", ON_HOLD:"On hold", COMPLETED:"Completed", CANCELLED:"Cancelled" };
const statusNameEs: Record<Status,string> = { PLANNED:"Planificada", IN_PROGRESS:"En progreso", ON_HOLD:"En pausa", COMPLETED:"Completada", CANCELLED:"Cancelada" };
const typeName: Record<WorkType,string> = { PREVENTIVE:"Preventive", CORRECTIVE:"Corrective", INSTALLATION:"Installation", CONFIGURATION:"Configuration", INSPECTION:"Inspection" };
const typeNameEs: Record<WorkType,string> = { PREVENTIVE:"Preventivo", CORRECTIVE:"Correctivo", INSTALLATION:"Instalación", CONFIGURATION:"Configuración", INSPECTION:"Inspección" };
const field = "mt-1.5 w-full rounded-xl border border-white/10 bg-[#171b23] px-3 py-2.5 text-[10px] text-white outline-none focus:border-rose-300/40";
const dateLabel = (value: string | null, locale: "en" | "es") => value ? new Intl.DateTimeFormat(locale === "es" ? "es-CO" : "en-US",{dateStyle:"medium"}).format(new Date(value)) : (locale === "es" ? "Sin programar" : "Not scheduled");

function workOrderApiError(error: unknown, serverMessage: unknown, es: boolean, fallback: string) {
  const messages: Record<string, { es: string; en: string }> = {
    INVALID_WORK_ORDER_DATES: {
      es: "La fecha límite no puede ser anterior a la fecha programada.",
      en: "The due date cannot be earlier than the scheduled date.",
    },
    INVALID_TICKET: {
      es: "El ticket seleccionado ya no existe. Actualiza la lista e inténtalo de nuevo.",
      en: "The selected ticket no longer exists. Refresh the list and try again.",
    },
    TICKET_ASSET_MISMATCH: {
      es: "El activo seleccionado no coincide con el activo vinculado al ticket.",
      en: "The selected asset does not match the asset linked to the ticket.",
    },
    INVALID_ASSET: {
      es: "El activo seleccionado ya no existe. Actualiza la lista e inténtalo de nuevo.",
      en: "The selected asset no longer exists. Refresh the list and try again.",
    },
    INVALID_ASSIGNEE: {
      es: "El técnico seleccionado no está activo o ya no está disponible.",
      en: "The selected technician is inactive or no longer available.",
    },
    VALIDATION_ERROR: {
      es: "Revisa los campos obligatorios y los valores de las fechas.",
      en: "Check the required fields and date values.",
    },
    NOT_FOUND: {
      es: "La orden de trabajo ya no existe. Actualiza la lista.",
      en: "The work order no longer exists. Refresh the list.",
    },
  };
  const code = typeof error === "string" ? error : "";
  return messages[code]?.[es ? "es" : "en"]
    ?? (typeof serverMessage === "string" ? serverMessage : code || fallback);
}

export default function WorkOrderManager() {
  const { locale } = useLocale();
  const es = locale === "es";
  const statusLabels = es ? statusNameEs : statusName;
  const typeLabels = es ? typeNameEs : typeName;
  const [orders,setOrders] = useState<WorkOrder[]>([]);
  const [tickets,setTickets] = useState<TicketOption[]>([]);
  const [assets,setAssets] = useState<AssetOption[]>([]);
  const [technicians,setTechnicians] = useState<Technician[]>([]);
  const [loading,setLoading] = useState(true);
  const [saving,setSaving] = useState(false);
  const [showForm,setShowForm] = useState(false);
  const [query,setQuery] = useState("");
  const [statusFilter,setStatusFilter] = useState("ALL");
  const [error,setError] = useState("");
  const [notice,setNotice] = useState("");
  const [form,setForm] = useState({title:"",description:"",type:"CORRECTIVE" as WorkType,ticketId:"",assetId:"",assigneeId:"",scheduledAt:"",dueAt:""});

  async function load() {
    setLoading(true); setError("");
    try {
      const responses = await Promise.all([
        fetch("/api/work-orders",{cache:"no-store"}),
        fetch("/api/tickets",{cache:"no-store"}),
        fetch("/api/assets",{cache:"no-store"}),
        fetch("/api/technicians",{cache:"no-store"}),
      ]);
      const payloads = await Promise.all(responses.map(async(response)=>({ok:response.ok,status:response.status,data:await response.json().catch(()=>({}))})));
      const failed = payloads.find((item)=>!item.ok);
      if(failed) throw new Error(failed.status===403?(es ? "No tienes permiso para consultar estos recursos." : "You do not have permission to access these resources."):failed.data.message??(es ? "No fue posible cargar las órdenes y sus relaciones." : "Could not load work orders and related records."));
      setOrders(payloads[0].data.workOrders??[]);
      setTickets((payloads[1].data.tickets??[]).map((ticket:{id:string;code:string;subject:string;asset:{id:string}|null})=>ticket));
      setAssets(payloads[2].data.assets??[]);
      setTechnicians(payloads[3].data.technicians??[]);
    } catch(cause) { setError(cause instanceof Error?cause.message:(es ? "Error de conexión." : "Connection error.")); }
    finally { setLoading(false); }
  }
  useEffect(()=>{void load();},[]);

  const filtered = useMemo(()=>orders.filter((order)=>(statusFilter==="ALL"||order.status===statusFilter)&&[order.code,order.title,order.description,order.asset?.assetTag??"",order.ticket?.code??"",order.assignee?.name??""].join(" ").toLowerCase().includes(query.toLowerCase())),[orders,statusFilter,query]);
  const overdue = orders.filter((order)=>order.dueAt&&new Date(order.dueAt)<new Date()&&!["COMPLETED","CANCELLED"].includes(order.status)).length;

  async function createOrder(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();setSaving(true);setError("");setNotice("");
    try {
      const response=await fetch("/api/work-orders",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({
        title:form.title,description:form.description,type:form.type,
        ticketId:form.ticketId||undefined,assetId:form.assetId||undefined,assigneeId:form.assigneeId||undefined,
        scheduledAt:form.scheduledAt?new Date(form.scheduledAt+"T12:00:00").toISOString():null,
        dueAt:form.dueAt?new Date(form.dueAt+"T23:59:59").toISOString():null,
      })});
      const payload=await response.json().catch(()=>({}));
      if(!response.ok) throw new Error(workOrderApiError(payload.error, payload.message, es, es ? "No fue posible crear la orden." : "Could not create the work order."));
      setForm({title:"",description:"",type:"CORRECTIVE",ticketId:"",assetId:"",assigneeId:"",scheduledAt:"",dueAt:""});
      setShowForm(false);setNotice((es ? "Orden creada y vinculada a los registros seleccionados." : "Work order created and linked to the selected records."));await load();
    } catch(cause) {setError(cause instanceof Error?cause.message:(es ? "Error al crear la orden." : "Error creating the work order."));}
    finally {setSaving(false);}
  }

  async function updateStatus(id:string,status:Status) {
    setError("");setNotice("");
    try {
      const response=await fetch("/api/work-orders",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({id,status})});
      const payload=await response.json().catch(()=>({}));
      if(!response.ok) throw new Error(workOrderApiError(payload.error, payload.message, es, es ? "No fue posible actualizar la orden." : "Could not update the work order."));
      setNotice((es ? "Estado de la orden actualizado." : "Work order status updated."));await load();
    } catch(cause) {setError(cause instanceof Error?cause.message:(es ? "Error al actualizar la orden." : "Error updating the work order."));}
  }

  return <div className="min-h-screen bg-[#0b0e13] px-4 py-8 text-white sm:px-8"><div className="mx-auto max-w-6xl">
    <header className="mb-8 flex flex-wrap items-end justify-between gap-4"><div><Link href="/" className="mb-4 inline-flex items-center gap-2 text-[10px] text-slate-500 hover:text-white"><ArrowLeft size={13}/>{es ? "Centro de operaciones" : "Command Center"}</Link><div className="flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-xl border border-rose-300/20 bg-rose-300/[.07] text-rose-200"><ClipboardList size={19}/></div><div><div className="text-[9px] tracking-[.2em] text-rose-300">OPERATIONS / FIELD SERVICE</div><h1 className="mt-1 text-[23px] font-semibold tracking-tight">{es ? "Órdenes de trabajo" : "Work orders"}</h1></div></div><p className="mt-3 text-[11px] text-slate-500">{es ? "Planifica, asigna y supervisa trabajos preventivos y correctivos de TI." : "Plan, assign and track preventive and corrective IT work."}</p></div><div className="flex gap-2"><button onClick={()=>void load()} className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[.04] px-3 py-2.5 text-[10px] text-slate-300 hover:bg-white/[.08]"><RefreshCw size={13}/>{es ? "Actualizar" : "Refresh"}</button><button onClick={()=>setShowForm(v=>!v)} className="flex items-center gap-2 rounded-xl bg-rose-300 px-3 py-2.5 text-[10px] font-semibold text-[#170d12] hover:bg-rose-200"><Plus size={14}/>{es ? "Nueva orden" : "New work order"}</button></div></header>
    <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4"><div className="rounded-2xl border border-white/[.07] bg-white/[.025] p-4"><div className="text-[9px] tracking-widest text-slate-500">{es ? "ÓRDENES TOTALES" : "TOTAL ORDERS"}</div><div className="mt-2 text-2xl font-semibold">{orders.length.toString().padStart(2,"0")}</div></div><div className="rounded-2xl border border-white/[.07] bg-white/[.025] p-4"><div className="text-[9px] tracking-widest text-slate-500">{es ? "EN PROGRESO" : "IN PROGRESS"}</div><div className="mt-2 text-2xl font-semibold">{orders.filter(o=>o.status==="IN_PROGRESS").length.toString().padStart(2,"0")}</div></div><div className="rounded-2xl border border-white/[.07] bg-white/[.025] p-4"><div className="text-[9px] tracking-widest text-slate-500">{es ? "PLANIFICADAS" : "PLANNED"}</div><div className="mt-2 text-2xl font-semibold">{orders.filter(o=>o.status==="PLANNED").length.toString().padStart(2,"0")}</div></div><div className="rounded-2xl border border-rose-400/15 bg-rose-400/[.035] p-4"><div className="text-[9px] tracking-widest text-rose-200/70">{es ? "VENCIDAS" : "OVERDUE"}</div><div className="mt-2 text-2xl font-semibold text-rose-200">{overdue.toString().padStart(2,"0")}</div></div></div>
    {notice&&<div className="mb-4 rounded-xl border border-emerald-400/20 bg-emerald-400/[.06] px-4 py-3 text-[10px] text-emerald-100">{notice}</div>}
    {error&&<div role="alert" className="mb-4 rounded-xl border border-rose-400/20 bg-rose-400/[.06] px-4 py-3 text-[10px] text-rose-200">{error}</div>}
    {showForm&&<section className="mb-5 rounded-2xl border border-white/[.08] bg-[#11151c] p-5"><div className="mb-4"><div className="text-[9px] tracking-[.2em] text-rose-300">{es ? "REGISTRO DE ORDEN" : "WORK ORDER INTAKE"}</div><h2 className="mt-1 text-[14px] font-semibold">{es ? "Crear tarea operativa" : "Create operational task"}</h2></div><form onSubmit={createOrder} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <label className="text-[9px] text-slate-400 sm:col-span-2">{es ? "TÍTULO" : "TITLE"}<input required minLength={4} maxLength={160} value={form.title} onChange={e=>setForm({...form,title:e.target.value})} className={field} placeholder={es ? "p. ej., mantenimiento preventivo del rack de red" : "e.g. Preventive maintenance — network rack"}/></label>
      <label className="text-[9px] text-slate-400 sm:col-span-2">{es ? "DESCRIPCIÓN" : "DESCRIPTION"}<textarea required minLength={8} maxLength={5000} rows={3} value={form.description} onChange={e=>setForm({...form,description:e.target.value})} className={field} placeholder={es ? "Alcance, verificaciones, repuestos y criterios de aceptación." : "Scope of work, checks, parts and acceptance criteria."}/></label>
      <label className="text-[9px] text-slate-400">{es ? "TIPO DE TRABAJO" : "WORK TYPE"}<select value={form.type} onChange={e=>setForm({...form,type:e.target.value as WorkType})} className={field}>{Object.entries(typeLabels).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label>
      <label className="text-[9px] text-slate-400">{es ? "RESPONSABLE" : "ASSIGNEE"}<select value={form.assigneeId} onChange={e=>setForm({...form,assigneeId:e.target.value})} className={field}><option value="">{es ? "Sin asignar" : "Unassigned"}</option>{technicians.map(t=><option key={t.id} value={t.id}>{t.name} · {t.role}</option>)}</select></label>
      <label className="text-[9px] text-slate-400">{es ? "TICKET RELACIONADO" : "RELATED TICKET"}<select value={form.ticketId} onChange={e=>{const ticket=tickets.find(t=>t.id===e.target.value);setForm({...form,ticketId:e.target.value,assetId:ticket?.asset?.id??form.assetId});}} className={field}><option value="">{es ? "Sin ticket vinculado" : "No ticket linked"}</option>{tickets.map(t=><option key={t.id} value={t.id}>{t.code} · {t.subject}</option>)}</select></label>
      <label className="text-[9px] text-slate-400">{es ? "ACTIVO TI" : "IT ASSET"}<select value={form.assetId} onChange={e=>setForm({...form,assetId:e.target.value})} className={field}><option value="">{es ? "Sin activo vinculado" : "No asset linked"}</option>{assets.filter(a=>a.status!=="RETIRED").map(a=><option key={a.id} value={a.id}>{a.assetTag} · {a.name}</option>)}</select></label>
      <label className="text-[9px] text-slate-400">{es ? "FECHA PROGRAMADA" : "SCHEDULED DATE"}<input type="date" value={form.scheduledAt} max={form.dueAt||undefined} onChange={e=>setForm({...form,scheduledAt:e.target.value})} className={field}/></label>
      <label className="text-[9px] text-slate-400">{es ? "FECHA LÍMITE" : "DUE DATE"}<input type="date" value={form.dueAt} min={form.scheduledAt||undefined} onChange={e=>setForm({...form,dueAt:e.target.value})} className={field}/></label>
      <div className="flex justify-end gap-2 sm:col-span-2"><button type="button" onClick={()=>setShowForm(false)} className="rounded-xl border border-white/10 px-4 py-2.5 text-[10px] text-slate-300">{es ? "Cancelar" : "Cancel"}</button><button disabled={saving} className="flex items-center gap-2 rounded-xl bg-rose-300 px-4 py-2.5 text-[10px] font-semibold text-[#170d12] disabled:opacity-50">{saving?<LoaderCircle size={13} className="animate-spin"/>:<CheckCircle2 size={13}/>}{es ? "Crear orden" : "Create order"}</button></div>
    </form></section>}
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><div className="flex items-center gap-2 text-[11px] font-medium"><Wrench size={14} className="text-rose-300"/>{es ? "Registro de órdenes" : "Work order register"} <span className="text-slate-600">/ {filtered.length}</span></div><div className="flex flex-wrap gap-2"><select value={statusFilter} onChange={e=>setStatusFilter(e.target.value)} className="rounded-xl border border-white/10 bg-[#171b23] px-3 py-2.5 text-[9px] text-slate-300"><option value="ALL">{es ? "Todos los estados" : "All statuses"}</option>{Object.entries(statusLabels).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select><input value={query} onChange={e=>setQuery(e.target.value)} placeholder={es ? "Buscar órdenes..." : "Search orders..."} className="w-full max-w-xs rounded-xl border border-white/10 bg-black/20 px-3 py-2.5 text-[10px] text-white outline-none focus:border-rose-300/40"/></div></div>
    <section className="overflow-hidden rounded-2xl border border-white/[.07] bg-[#11151c]">{loading?<div className="flex justify-center gap-2 py-16 text-[11px] text-slate-500"><LoaderCircle size={15} className="animate-spin"/>{es ? "Cargando órdenes de trabajo..." : "Loading work orders..."}</div>:filtered.length===0?<div className="py-16 text-center"><CalendarClock size={24} className="mx-auto text-slate-600"/><p className="mt-3 text-[11px] text-slate-400">{es ? "No se encontraron órdenes." : "No work orders found."}</p><p className="mt-1 text-[9px] text-slate-600">{es ? "Crea tu primera tarea preventiva o correctiva." : "Create your first preventive or corrective task."}</p></div>:<div className="divide-y divide-white/[.06]">{filtered.map(order=><article key={order.id} className="px-4 py-4 sm:px-5"><div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between"><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><span className="text-[9px] font-semibold tracking-wide text-rose-200">{order.code}</span><span className="rounded-md border border-white/10 bg-white/[.04] px-2 py-0.5 text-[8px] text-slate-400">{typeLabels[order.type]}</span><span className={order.status==="COMPLETED"?"rounded-md border border-emerald-300/20 bg-emerald-300/[.06] px-2 py-0.5 text-[8px] text-emerald-200":order.status==="CANCELLED"?"rounded-md border border-slate-500/20 bg-slate-500/[.06] px-2 py-0.5 text-[8px] text-slate-500":"rounded-md border border-sky-300/20 bg-sky-300/[.06] px-2 py-0.5 text-[8px] text-sky-200"}>{statusLabels[order.status]}</span></div><h3 className="mt-2 text-[12px] font-semibold">{order.title}</h3><p className="mt-1 line-clamp-2 text-[9px] leading-4 text-slate-500">{order.description}</p><div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[9px] text-slate-500">{order.ticket&&<span>{es ? "Ticket:" : "Ticket:"} <b className="font-medium text-slate-300">{order.ticket.code}</b></span>}{order.asset&&<span>{es ? "Activo:" : "Asset:"} <b className="font-medium text-slate-300">{order.asset.assetTag} · {order.asset.name}</b></span>}<span>{es ? "Responsable:" : "Assignee:"} <b className="font-medium text-slate-300">{order.assignee?.name??(es ? "Sin asignar" : "Unassigned")}</b></span></div></div><div className="flex flex-wrap items-center gap-3 lg:justify-end"><div className="text-[9px] text-slate-500"><div>{es ? "Programada:" : "Scheduled:"} {dateLabel(order.scheduledAt, locale)}</div><div className={order.dueAt&&new Date(order.dueAt)<new Date()&&!["COMPLETED","CANCELLED"].includes(order.status)?"mt-1 text-rose-300":"mt-1"}>{es ? "Vence:" : "Due:"} {dateLabel(order.dueAt, locale)}</div></div><select aria-label={es ? `Estado de ${order.code}` : `Status for ${order.code}`} value={order.status} onChange={e=>void updateStatus(order.id,e.target.value as Status)} className="rounded-lg border border-white/10 bg-[#171b23] px-2 py-2 text-[9px] text-slate-300">{Object.entries(statusLabels).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></div></div></article>)}</div>}</section>
    <footer className="mt-5 flex flex-wrap justify-between gap-2 border-t border-white/[.06] pt-4 text-[9px] text-slate-600"><span>© 2026 RTO Studio · Técnico Pro</span><span>{es ? "Órdenes de trabajo 1.8 · SQLite" : "Work Orders 1.8 · SQLite"}</span></footer>
  </div></div>;
}
