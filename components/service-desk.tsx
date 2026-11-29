"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { AlertCircle, ArrowLeft, Bot, Check, ChevronDown, Clock3, Loader2, MessageSquare, Plus, RefreshCw, Search, Send, Ticket as TicketIcon, X } from "lucide-react";
import Link from "next/link";

type TicketStatus = "OPEN" | "IN_PROGRESS" | "WAITING" | "RESOLVED" | "CLOSED";
type TicketPriority = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
type Technician = { id: string; name: string; email: string; role: string };
type CustomerOption = { id: string; name: string; company: string | null; active: boolean };
type AssetOption = { id: string; name: string; assetTag: string; category: string; customerId: string | null; status: string };
type Observation = { id: string; content: string; visibility: "INTERNAL" | "CUSTOMER"; createdAt: string; author: { id: string; name: string } };
type Ticket = {
  id: string; code: string; subject: string; description: string; status: TicketStatus; priority: TicketPriority;
  createdAt: string; updatedAt: string;
  firstResponseAt: string | null; resolvedAt: string | null;
  responseDueAt: string | null; resolutionDueAt: string | null;
  customer: { id: string; name: string; company: string | null } | null;
  asset: { id: string; name: string; assetTag: string; category: string } | null;
  assignee: { id: string; name: string; email: string } | null;
  _count: { observations: number };
};

const statusLabels: Record<TicketStatus, string> = { OPEN: "Abierto", IN_PROGRESS: "En progreso", WAITING: "En espera", RESOLVED: "Resuelto", CLOSED: "Cerrado" };
const priorityLabels: Record<TicketPriority, string> = { LOW: "Baja", MEDIUM: "Media", HIGH: "Alta", CRITICAL: "Crítica" };
const priorityStyles: Record<TicketPriority, string> = {
  LOW: "border-sky-400/20 bg-sky-400/10 text-sky-200",
  MEDIUM: "border-amber-300/20 bg-amber-300/10 text-amber-100",
  HIGH: "border-rose-300/20 bg-rose-300/10 text-rose-200",
  CRITICAL: "border-red-400/30 bg-red-500/15 text-red-200"
};
function formatDate(value: string) {
  return new Intl.DateTimeFormat("es-CO", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}
function getSlaLabel(ticket: Ticket) {
  if (ticket.status === "RESOLVED" || ticket.status === "CLOSED") {
    if (!ticket.resolvedAt || !ticket.resolutionDueAt) return "SLA sin datos";
    return new Date(ticket.resolvedAt).getTime() <= new Date(ticket.resolutionDueAt).getTime()
      ? "SLA cumplido"
      : "Resolución vencida";
  }
  const isResponse = ticket.status === "OPEN" && !ticket.firstResponseAt;
  const dueAt = isResponse ? ticket.responseDueAt : ticket.resolutionDueAt;
  if (!dueAt) return "SLA no calculado";
  const remaining = Math.ceil((new Date(dueAt).getTime() - Date.now()) / 60_000);
  if (remaining <= 0) return isResponse ? "Respuesta vencida" : "Resolución vencida";
  if (remaining < 60) return (isResponse ? "Respuesta en " : "Resolución en ") + remaining + " min";
  const hours = Math.floor(remaining / 60);
  const minutes = remaining % 60;
  return (isResponse ? "Respuesta en " : "Resolución en ") + hours + " h " + minutes + " min";
}
function getSlaTone(ticket: Ticket) {
  const label = getSlaLabel(ticket);
  if (label.includes("vencida")) return "text-rose-300";
  if (label === "SLA cumplido") return "text-emerald-300";
  if (label === "SLA sin datos" || label === "SLA no calculado") return "text-slate-500";
  return "text-sky-300";
}

async function responseError(response: Response) {
  const payload = await response.json().catch(() => null);
  return payload?.message || payload?.error || "No fue posible completar la operación.";
}

export default function ServiceDesk() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [technicians, setTechnicians] = useState<Technician[]>([]);
  const [customers, setCustomers] = useState<CustomerOption[]>([]);
  const [assets, setAssets] = useState<AssetOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [aiLoadingId, setAiLoadingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [priorityFilter, setPriorityFilter] = useState("ALL");
  const [showCreate, setShowCreate] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [observations, setObservations] = useState<Record<string, Observation[]>>({});
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [form, setForm] = useState({ subject: "", description: "", customerName: "", customerId: "", assetId: "", priority: "MEDIUM" as TicketPriority });

  const loadTickets = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams();
      if (query.trim()) params.set("q", query.trim());
      if (statusFilter !== "ALL") params.set("status", statusFilter);
      if (priorityFilter !== "ALL") params.set("priority", priorityFilter);
      const response = await fetch("/api/tickets?" + params.toString(), { cache: "no-store" });
      if (!response.ok) throw new Error(await responseError(response));
      const payload = await response.json();
      setTickets(payload.tickets ?? []);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Error al cargar los tickets.");
    } finally {
      setLoading(false);
    }
  }, [query, statusFilter, priorityFilter]);

  useEffect(() => { void loadTickets(); }, [loadTickets]);
  useEffect(() => { if (window.location.search.includes("new=1")) setShowCreate(true); }, []);
  useEffect(() => {
    Promise.all([fetch("/api/customers", { cache: "no-store" }), fetch("/api/assets", { cache: "no-store" })])
      .then(async ([customerResponse, assetResponse]) => {
        if (!customerResponse.ok || !assetResponse.ok) throw new Error("No fue posible cargar clientes y activos.");
        const [customerPayload, assetPayload] = await Promise.all([customerResponse.json(), assetResponse.json()]);
        setCustomers((customerPayload.customers ?? []).filter((item: CustomerOption) => item.active));
        setAssets((assetPayload.assets ?? []).filter((item: AssetOption) => item.status === "ACTIVE"));
      })
      .catch((cause) => setError(cause instanceof Error ? cause.message : "No fue posible cargar el inventario."));
  }, []);
  useEffect(() => {
    fetch("/api/technicians", { cache: "no-store" })
      .then(async (response) => { if (!response.ok) throw new Error(await responseError(response)); return response.json(); })
      .then((payload) => setTechnicians(payload.technicians ?? []))
      .catch((cause) => setError(cause instanceof Error ? cause.message : "No fue posible cargar los técnicos."));
  }, []);

  const counts = useMemo(() => ({
    open: tickets.filter((ticket) => ticket.status === "OPEN").length,
    progress: tickets.filter((ticket) => ticket.status === "IN_PROGRESS").length,
    waiting: tickets.filter((ticket) => ticket.status === "WAITING").length,
    high: tickets.filter((ticket) => ticket.priority === "HIGH" || ticket.priority === "CRITICAL").length
  }), [tickets]);

  async function createTicket(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setError("");
    try {
      const response = await fetch("/api/tickets", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...form, customerId: form.customerId || undefined, assetId: form.assetId || undefined }) });
      if (!response.ok) throw new Error(await responseError(response));
      setForm({ subject: "", description: "", customerName: "", customerId: "", assetId: "", priority: "MEDIUM" });
      setShowCreate(false); setNotice("Ticket creado y guardado en la base de datos local.");
      await loadTickets();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No fue posible crear el ticket.");
    } finally { setSaving(false); }
  }

  async function updateTicket(id: string, changes: { status?: TicketStatus; priority?: TicketPriority; assigneeId?: string | null }) {
    setError("");
    try {
      const response = await fetch("/api/tickets/" + id, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(changes) });
      if (!response.ok) throw new Error(await responseError(response));
      setNotice("Ticket actualizado correctamente."); await loadTickets();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "No fue posible actualizar el ticket."); }
  }

  async function toggleActivity(ticketId: string) {
    if (expandedId === ticketId) { setExpandedId(null); return; }
    setExpandedId(ticketId);
    if (observations[ticketId]) return;
    try {
      const response = await fetch("/api/tickets/" + ticketId + "/observations", { cache: "no-store" });
      if (!response.ok) throw new Error(await responseError(response));
      const payload = await response.json();
      setObservations((current) => ({ ...current, [ticketId]: payload.observations ?? [] }));
    } catch (cause) { setError(cause instanceof Error ? cause.message : "No fue posible cargar la actividad."); }
  }

  async function runAiDiagnosis(ticketId: string) {
    setAiLoadingId(ticketId); setError(""); setNotice("");
    try {
      const response = await fetch(`/api/tickets/${ticketId}/ai-diagnosis`, { method: "POST" });
      if (!response.ok) throw new Error(await responseError(response));
      const payload = await response.json();
      setExpandedId(ticketId);
      const activityResponse = await fetch("/api/tickets/" + ticketId + "/observations", { cache: "no-store" });
      if (activityResponse.ok) {
        const activityPayload = await activityResponse.json();
        setObservations((current) => ({ ...current, [ticketId]: activityPayload.observations ?? [] }));
      }
      setNotice("Dify generó una recomendación interna. Revísala antes de ejecutar cualquier cambio.");
      await loadTickets();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No fue posible obtener el análisis de Dify.");
    } finally {
      setAiLoadingId(null);
    }
  }

  async function addObservation(ticketId: string) {
    const content = (noteDrafts[ticketId] ?? "").trim();
    if (!content) return;
    setSaving(true); setError("");
    try {
      const response = await fetch("/api/tickets/" + ticketId + "/observations", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content, visibility: "INTERNAL" })
      });
      if (!response.ok) throw new Error(await responseError(response));
      const payload = await response.json();
      setObservations((current) => ({ ...current, [ticketId]: [...(current[ticketId] ?? []), payload.observation] }));
      setNoteDrafts((current) => ({ ...current, [ticketId]: "" }));
      await loadTickets();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "No fue posible guardar la nota."); }
    finally { setSaving(false); }
  }

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand mb-8 flex items-center gap-3 px-2">
          <div className="brandmark"><TicketIcon size={19} /></div>
          <div className="brandcopy"><div className="text-[13px] font-bold tracking-[.13em]">TÉCNICO<span className="text-rose-300">PRO</span></div><div className="mt-0.5 text-[9px] tracking-[.19em] text-slate-500">RTO STUDIO · IT INTELLIGENCE</div></div>
        </div>
        <nav className="flex-1">
          <div className="navlabel">WORKSPACE</div>
          <Link href="/" className="navitem"><ArrowLeft size={16} /><span>Command Center</span></Link>
          <div className="navitem active"><TicketIcon size={16} /><span>Service Desk</span><small className="rounded bg-white/[.07] px-1.5 py-0.5 text-[9px]">{tickets.length}</small></div>
          <Link href="/work-orders" className="navitem">Work Orders</Link><Link href="/knowledge-base" className="navitem">Knowledge Base</Link><Link href="/reports" className="navitem">Reports & Analytics</Link><Link href="/assets" className="navitem">IT Assets</Link><Link href="/maintenance" className="navitem">Maintenance</Link><Link href="/audit" className="navitem">Security Audit</Link><Link href="/users" className="navitem">User Management</Link><Link href="/customers" className="navitem">Customers</Link><div className="navitem opacity-50"><span>Work Orders</span></div><div className="navitem opacity-50"><span>Technicians</span></div>
          <div className="navlabel">INTELLIGENCE</div>
          {["AI Intelligence", "Knowledge Base", "Reports & Analytics", "Administration"].map((item) => <div className="navitem opacity-50" key={item}><span>{item}</span></div>)}
        </nav>
        <div className="sidefoot mt-auto rounded-xl border border-white/[.07] bg-white/[.025] p-3">
          <div className="flex items-center gap-2 text-[10px]"><span className="dot" />Local workspace</div>
          <div className="mt-3 h-1 overflow-hidden rounded-full bg-white/[.07]"><div className="h-full w-[28%] rounded-full bg-emerald-500" /></div>
          <div className="mt-1.5 flex justify-between text-[9px] text-slate-500"><span>Service Desk 2.2</span><span>Local</span></div>
        </div>
      </aside>

      <main className="main">
        <header className="mb-7 flex flex-wrap items-center justify-between gap-4">
          <div><div className="eyebrow mb-1">TÉCNICO PRO / WORKSPACE / SERVICE DESK</div><h1 className="text-[23px] font-semibold tracking-tight">Service Desk</h1><p className="mt-1 text-[11px] text-slate-500">Gestión de incidentes, solicitudes y actividad técnica.</p><p className="mt-1 text-[9px] text-slate-600">AI Assist envía la descripción del ticket y el contexto básico del activo al servicio Dify configurado.</p></div>
          <div className="flex items-center gap-2">
            <button className="action flex items-center gap-2" onClick={() => void loadTickets()}><RefreshCw size={13} />Actualizar</button>
            <button className="primary flex items-center gap-2" onClick={() => setShowCreate((value) => !value)}><Plus size={14} />Nuevo ticket</button>
          </div>
        </header>

        <div className="mb-5 flex flex-wrap items-center gap-2 rounded-xl border border-emerald-400/15 bg-emerald-400/[.045] px-4 py-3 text-[10px] text-emerald-100">
          <Check size={14} className="text-emerald-300" />Persistencia local activa · SQLite · Los cambios se guardan en tu equipo.
          <span className="ml-auto text-[9px] text-emerald-300/70">SERVICE DESK 2.2</span>
        </div>
        {notice && <div className="mb-4 flex items-center justify-between rounded-xl border border-emerald-400/20 bg-emerald-400/[.06] px-4 py-3 text-[11px] text-emerald-100">{notice}<button aria-label="Cerrar aviso" onClick={() => setNotice("")}><X size={14} /></button></div>}
        {error && <div className="mb-4 flex items-center gap-2 rounded-xl border border-rose-400/20 bg-rose-400/[.06] px-4 py-3 text-[11px] text-rose-200"><AlertCircle size={14} />{error}<button className="ml-auto" onClick={() => setError("")}>Cerrar</button></div>}

        <section className="mb-5 grid grid-cols-2 gap-3 xl:grid-cols-4">
          {[
            { label: "Abiertos", value: counts.open, icon: TicketIcon, color: "text-rose-300" },
            { label: "En progreso", value: counts.progress, icon: Clock3, color: "text-sky-300" },
            { label: "En espera", value: counts.waiting, icon: Clock3, color: "text-amber-200" },
            { label: "Alta prioridad", value: counts.high, icon: AlertCircle, color: "text-orange-300" }
          ].map(({ label, value, icon: Icon, color }) => <div className="panel metric" key={label}><div className="flex items-center justify-between"><span className="eyebrow">{label}</span><Icon size={16} className={color} /></div><div className="mt-3 text-2xl font-semibold tracking-tight">{value.toString().padStart(2, "0")}</div><div className="mt-1 text-[9px] text-slate-500">Según los filtros actuales</div></div>)}
        </section>

        {showCreate && (
          <section className="panel mb-5 p-5 sm:p-6">
            <div className="mb-4 flex items-center justify-between"><div><div className="eyebrow">SERVICE DESK / INTAKE</div><h2 className="mt-1 text-[15px] font-semibold">Registrar nuevo ticket</h2></div><button className="action grid h-8 w-8 place-items-center p-0" onClick={() => setShowCreate(false)} aria-label="Cerrar formulario"><X size={14} /></button></div>
            <form onSubmit={createTicket} className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <label className="text-[10px] text-slate-400 md:col-span-2">Asunto<input required minLength={4} maxLength={160} value={form.subject} onChange={(event) => setForm({ ...form, subject: event.target.value })} placeholder="Ej. Equipo no inicia después de actualización" className="mt-1.5 w-full rounded-xl border border-white/10 bg-black/20 px-3 py-2.5 text-[12px] text-white outline-none focus:border-rose-300/50" /></label>
              <label className="text-[10px] text-slate-400 md:col-span-2">Descripción<textarea required minLength={8} maxLength={5000} rows={3} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder="Describe el incidente, el impacto y los pasos que ya se intentaron..." className="mt-1.5 w-full resize-y rounded-xl border border-white/10 bg-black/20 px-3 py-2.5 text-[12px] text-white outline-none focus:border-rose-300/50" /></label>
              <label className="text-[10px] text-slate-400">Cliente registrado<select value={form.customerId} onChange={(event) => setForm({ ...form, customerId: event.target.value, assetId: "" })} className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#171a20] px-3 py-2.5 text-[12px] text-white outline-none focus:border-rose-300/50"><option value="">Sin cliente vinculado</option>{customers.map((customer) => <option key={customer.id} value={customer.id}>{customer.name}{customer.company ? " · " + customer.company : ""}</option>)}</select></label>
              <label className="text-[10px] text-slate-400">Activo relacionado<select value={form.assetId} onChange={(event) => setForm({ ...form, assetId: event.target.value })} className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#171a20] px-3 py-2.5 text-[12px] text-white outline-none focus:border-rose-300/50"><option value="">Sin activo vinculado</option>{assets.filter((asset) => !form.customerId || !asset.customerId || asset.customerId === form.customerId).map((asset) => <option key={asset.id} value={asset.id}>{asset.assetTag} · {asset.name}</option>)}</select></label>
              <label className="text-[10px] text-slate-400">Cliente nuevo (opcional)<input maxLength={120} value={form.customerName} onChange={(event) => setForm({ ...form, customerName: event.target.value, customerId: "", assetId: "" })} placeholder="Crear cliente desde este ticket" className="mt-1.5 w-full rounded-xl border border-white/10 bg-black/20 px-3 py-2.5 text-[12px] text-white outline-none focus:border-rose-300/50" /></label>
              <label className="text-[10px] text-slate-400">Prioridad<select value={form.priority} onChange={(event) => setForm({ ...form, priority: event.target.value as TicketPriority })} className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#171a20] px-3 py-2.5 text-[12px] text-white outline-none focus:border-rose-300/50">{Object.entries(priorityLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
              <div className="flex justify-end gap-2 md:col-span-2"><button type="button" className="action" onClick={() => setShowCreate(false)}>Cancelar</button><button disabled={saving} type="submit" className="primary flex items-center gap-2 disabled:opacity-50">{saving ? <Loader2 size={13} className="animate-spin" /> : <Plus size={13} />}Crear ticket</button></div>
            </form>
          </section>
        )}

        <section className="panel p-4 sm:p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div><div className="eyebrow">INCIDENT & REQUEST QUEUE</div><h2 className="mt-1 text-[14px] font-semibold">Cola de tickets <span className="ml-1 text-[10px] font-normal text-slate-500">({tickets.length})</span></h2></div>
            <div className="flex flex-wrap gap-2">
              <label className="relative"><Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar tickets..." className="w-44 rounded-lg border border-white/10 bg-black/20 py-2 pl-8 pr-3 text-[10px] text-white outline-none focus:border-rose-300/50" /></label>
              <select aria-label="Filtrar por estado" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="rounded-lg border border-white/10 bg-[#171a20] px-2.5 py-2 text-[10px] text-slate-300 outline-none"><option value="ALL">Todos los estados</option>{Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>
              <select aria-label="Filtrar por prioridad" value={priorityFilter} onChange={(event) => setPriorityFilter(event.target.value)} className="rounded-lg border border-white/10 bg-[#171a20] px-2.5 py-2 text-[10px] text-slate-300 outline-none"><option value="ALL">Todas las prioridades</option>{Object.entries(priorityLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>
            </div>
          </div>

          {loading ? <div className="flex items-center justify-center gap-2 py-16 text-[11px] text-slate-400"><Loader2 size={16} className="animate-spin" />Cargando tickets...</div>
          : tickets.length === 0 ? <div className="py-14 text-center"><TicketIcon size={25} className="mx-auto text-slate-600" /><p className="mt-3 text-[12px] font-medium">No hay tickets para mostrar</p><p className="mt-1 text-[10px] text-slate-500">Cambia los filtros o registra un nuevo ticket.</p></div>
          : <div className="space-y-3">
            {tickets.map((ticket) => (
              <article key={ticket.id} className="rounded-xl border border-white/[.07] bg-white/[.018] p-4 transition hover:border-white/[.13]">
                <div className="flex flex-wrap items-start gap-3">
                  <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-white/[.07] bg-white/[.035] text-slate-400"><TicketIcon size={15} /></div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2"><span className="text-[9px] font-semibold tracking-wide text-rose-200">{ticket.code}</span><span className={"rounded-md border px-2 py-0.5 text-[9px] " + priorityStyles[ticket.priority]}>{priorityLabels[ticket.priority]}</span></div>
                    <h3 className="mt-1 text-[12px] font-medium text-slate-100">{ticket.subject}</h3><p className="mt-1 line-clamp-2 text-[10px] leading-5 text-slate-400">{ticket.description}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[9px] text-slate-500"><span>{ticket.customer?.name ?? "Sin cliente asociado"}</span>{ticket.asset && <><span>·</span><span className="text-sky-300">{ticket.asset.assetTag} · {ticket.asset.name}</span></>}<span>·</span><span>{formatDate(ticket.createdAt)}</span><span>·</span><span className={getSlaTone(ticket)}>{getSlaLabel(ticket)}</span></div>
                  </div>
                  <button title="Envía el asunto, la descripción y el contexto básico del activo al Dify configurado." disabled={aiLoadingId !== null} className="action flex items-center gap-1.5 disabled:opacity-50" onClick={() => void runAiDiagnosis(ticket.id)}>{aiLoadingId === ticket.id ? <Loader2 size={12} className="animate-spin" /> : <Bot size={12} />}AI Assist</button><button className="action flex items-center gap-1.5" onClick={() => void toggleActivity(ticket.id)}><MessageSquare size={12} />Actividad ({ticket._count.observations})<ChevronDown size={11} className={expandedId === ticket.id ? "rotate-180" : ""} /></button>
                </div>
                <div className="mt-4 grid grid-cols-1 gap-2 border-t border-white/[.06] pt-3 sm:grid-cols-3">
                  <label className="text-[9px] text-slate-500">Estado<select value={ticket.status} onChange={(event) => void updateTicket(ticket.id, { status: event.target.value as TicketStatus })} className="mt-1 w-full rounded-lg border border-white/10 bg-[#171a20] px-2.5 py-2 text-[10px] text-slate-200 outline-none focus:border-rose-300/40">{Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
                  <label className="text-[9px] text-slate-500">Prioridad<select value={ticket.priority} onChange={(event) => void updateTicket(ticket.id, { priority: event.target.value as TicketPriority })} className="mt-1 w-full rounded-lg border border-white/10 bg-[#171a20] px-2.5 py-2 text-[10px] text-slate-200 outline-none focus:border-rose-300/40">{Object.entries(priorityLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
                  <label className="text-[9px] text-slate-500">Técnico asignado<select value={ticket.assignee?.id ?? ""} onChange={(event) => void updateTicket(ticket.id, { assigneeId: event.target.value || null })} className="mt-1 w-full rounded-lg border border-white/10 bg-[#171a20] px-2.5 py-2 text-[10px] text-slate-200 outline-none focus:border-rose-300/40"><option value="">Sin asignar</option>{technicians.map((technician) => <option key={technician.id} value={technician.id}>{technician.name}</option>)}</select></label>
                </div>
                {expandedId === ticket.id && <div className="mt-4 border-t border-white/[.06] pt-4">
                  <div className="mb-3 flex items-center gap-2 text-[10px] font-semibold text-slate-300"><MessageSquare size={13} />Historial de actividad</div>
                  <div className="space-y-2">{(observations[ticket.id] ?? []).length === 0 ? <p className="text-[10px] text-slate-500">Todavía no hay comentarios en este ticket.</p> : (observations[ticket.id] ?? []).map((observation) => <div key={observation.id} className="rounded-lg border border-white/[.06] bg-black/15 p-3"><div className="flex flex-wrap justify-between gap-2 text-[9px] text-slate-500"><span className="font-medium text-slate-300">{observation.author.name} · Nota interna</span><span>{formatDate(observation.createdAt)}</span></div><p className="mt-2 whitespace-pre-wrap text-[10px] leading-5 text-slate-300">{observation.content}</p></div>)}</div>
                  <div className="mt-3 flex flex-col gap-2 sm:flex-row"><input value={noteDrafts[ticket.id] ?? ""} onChange={(event) => setNoteDrafts((current) => ({ ...current, [ticket.id]: event.target.value }))} placeholder="Añadir una nota interna..." className="min-w-0 flex-1 rounded-lg border border-white/10 bg-black/20 px-3 py-2.5 text-[10px] text-white outline-none focus:border-rose-300/50" /><button disabled={saving || !(noteDrafts[ticket.id] ?? "").trim()} onClick={() => void addObservation(ticket.id)} className="primary flex items-center justify-center gap-2 disabled:opacity-40"><Send size={12} />Guardar nota</button></div>
                </div>}
              </article>
            ))}
          </div>}
        </section>
        <footer className="mt-6 flex flex-wrap justify-between gap-2 border-t border-white/[.06] pt-4 text-[9px] text-slate-600"><span>© 2026 RTO Studio · Técnico Pro</span><span>Service Desk 1.2 · SQLite local</span></footer>
      </main>
    </div>
  );
}
