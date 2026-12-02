"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useLocale } from "./locale-provider";
import { Activity, ArrowLeft, RefreshCw, ShieldCheck, ShieldAlert, LoaderCircle, Users } from "lucide-react";

type Event = { id: string; action: string; targetType: string | null; targetId: string | null; metadata: string | null; createdAt: string; actor: { name: string; email: string; role: string } | null };
const dateLabel = (value: string, locale: "es" | "en") => new Intl.DateTimeFormat(locale === "es" ? "es-CO" : "en-US", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
const actionTone = (action: string) => action.includes("FAILED") ? "border-rose-400/20 bg-rose-400/[.07] text-rose-200" : action.includes("LOGIN") || action.includes("LOGOUT") ? "border-emerald-400/20 bg-emerald-400/[.07] text-emerald-200" : "border-sky-400/20 bg-sky-400/[.07] text-sky-200";

export default function AuditManager() {
  const { locale } = useLocale();
  const es = locale === "es";
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  async function load() {
    setLoading(true); setError("");
    try {
      const response = await fetch("/api/audit?limit=100", { cache: "no-store" });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(response.status === 403 ? (es ? "Esta sección está disponible solo para administradores." : "This section is available to administrators only.") : payload.message ?? (es ? "No fue posible consultar la auditoría." : "Could not load the audit trail."));
      setEvents(payload.events ?? []);
    } catch (cause) { setError(cause instanceof Error ? cause.message : (es ? "Error de conexión." : "Connection error.")); }
    finally { setLoading(false); }
  }
  useEffect(() => { void load(); }, []);
  const filtered = useMemo(() => events.filter((event) => [event.action, event.actor?.name ?? "", event.actor?.email ?? "", event.targetType ?? "", event.targetId ?? "", event.metadata ?? ""].join(" ").toLowerCase().includes(query.toLowerCase())), [events, query]);

  return <div className="min-h-screen bg-[#0b0e13] px-4 py-8 text-white sm:px-8">
    <div className="mx-auto max-w-5xl">
      <header className="mb-8 flex flex-wrap items-center justify-between gap-4"><div><Link href="/" className="mb-4 inline-flex items-center gap-2 text-[10px] text-slate-500 transition hover:text-white"><ArrowLeft size={13}/>{es ? "Centro de operaciones" : "Command Center"}</Link><div className="flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-xl border border-emerald-300/20 bg-emerald-300/[.07] text-emerald-200"><ShieldCheck size={19}/></div><div><div className="text-[9px] tracking-[.2em] text-emerald-300">SECURITY / GOVERNANCE</div><h1 className="mt-1 text-[23px] font-semibold tracking-tight">{es ? "Registro de auditoría" : "Audit trail"}</h1></div></div><p className="mt-3 text-[11px] text-slate-500">{es ? "Eventos de seguridad y operación registrados por Técnico Pro." : "Security and operational events recorded by Técnico Pro."}</p></div><Link href="/users" className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[.04] px-3 py-2.5 text-[10px] text-slate-300 hover:bg-white/[.08]"><Users size={13}/>{es ? "Gestión de usuarios" : "User management"}</Link><button onClick={()=>void load()} className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[.04] px-3 py-2.5 text-[10px] text-slate-300 hover:bg-white/[.08]"><RefreshCw size={13}/>{es ? "Actualizar" : "Refresh"}</button></header>
      <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-3"><div className="rounded-2xl border border-white/[.07] bg-white/[.025] p-4"><div className="text-[9px] tracking-widest text-slate-500">{es ? "EVENTOS CARGADOS" : "EVENTS LOADED"}</div><div className="mt-2 text-2xl font-semibold">{events.length.toString().padStart(2,"0")}</div></div><div className="rounded-2xl border border-white/[.07] bg-white/[.025] p-4"><div className="text-[9px] tracking-widest text-slate-500">{es ? "INICIOS DE SESIÓN FALLIDOS" : "FAILED LOGINS"}</div><div className="mt-2 text-2xl font-semibold">{events.filter((event)=>event.action==="LOGIN_FAILED").length.toString().padStart(2,"0")}</div></div><div className="rounded-2xl border border-white/[.07] bg-white/[.025] p-4"><div className="text-[9px] tracking-widest text-slate-500">{es ? "ACCIONES AUTENTICADAS" : "AUTHENTICATED ACTIONS"}</div><div className="mt-2 text-2xl font-semibold">{events.filter((event)=>!event.action.includes("FAILED")).length.toString().padStart(2,"0")}</div></div></div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><div className="flex items-center gap-2 text-[11px] font-medium"><Activity size={14} className="text-emerald-300"/>{es ? "Actividad reciente" : "Recent activity"} <span className="text-slate-600">/ {filtered.length}</span></div><input value={query} onChange={(event)=>setQuery(event.target.value)} placeholder={es ? "Filtrar eventos..." : "Filter events..."} className="w-full max-w-xs rounded-xl border border-white/10 bg-black/20 px-3 py-2.5 text-[10px] text-white outline-none focus:border-emerald-300/40"/></div>
      {error&&<div className="mb-4 flex items-center gap-2 rounded-xl border border-rose-400/20 bg-rose-400/[.06] p-4 text-[11px] text-rose-200"><ShieldAlert size={15}/>{error}</div>}
      <section className="overflow-hidden rounded-2xl border border-white/[.07] bg-[#11151c]">
        {loading?<div className="flex justify-center gap-2 py-16 text-[11px] text-slate-500"><LoaderCircle size={15} className="animate-spin"/>{es ? "Cargando eventos de auditoría..." : "Loading audit events..."}</div>:filtered.length===0?<div className="py-16 text-center text-[11px] text-slate-500">{es ? "No se encontraron eventos de auditoría." : "No audit events found."}</div>:<div className="divide-y divide-white/[.06]">{filtered.map((event)=><article key={event.id} className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5"><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><span className={`rounded-md border px-2 py-1 text-[8px] font-semibold tracking-wide ${actionTone(event.action)}`}>{event.action}</span>{event.targetType&&<span className="text-[9px] text-slate-500">{event.targetType}{event.targetId?" · "+event.targetId.slice(0,12):""}</span>}</div><div className="mt-2 text-[10px] text-slate-300">{event.actor?.name??"System"} <span className="text-slate-600">·</span> {event.actor?.email??"No actor"}</div>{event.metadata&&<div className="mt-1 max-w-2xl truncate text-[9px] text-slate-600">{event.metadata}</div>}</div><div className="shrink-0 text-[9px] text-slate-500">{dateLabel(event.createdAt, locale)}</div></article>)}</div>}
      </section>
      <p className="mt-4 text-[9px] leading-5 text-slate-600">{es ? "Se muestran hasta 100 eventos recientes. Las direcciones IP se representan mediante hashes con clave; no se almacenan direcciones originales. Los controles de retención y exportación aún no están disponibles." : "Showing up to 100 newest events. IP addresses are represented by keyed hashes; raw addresses are not stored. Retention and export controls are not yet available."}</p>
    </div>
  </div>;
}
