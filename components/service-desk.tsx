"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { AlertCircle, ArrowLeft, Bot, Check, ChevronDown, Clock3, Loader2, MessageSquare, Plus, RefreshCw, Search, Send, Ticket as TicketIcon, X } from "lucide-react";
import Link from "next/link";
import { useLocale } from "./locale-provider";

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

const statusLabelsEs: Record<TicketStatus, string> = { OPEN: "Abierto", IN_PROGRESS: "En progreso", WAITING: "En espera", RESOLVED: "Resuelto", CLOSED: "Cerrado" };
const statusLabelsEn: Record<TicketStatus, string> = { OPEN: "Open", IN_PROGRESS: "In progress", WAITING: "Waiting", RESOLVED: "Resolved", CLOSED: "Closed" };
const priorityLabelsEs: Record<TicketPriority, string> = { LOW: "Baja", MEDIUM: "Media", HIGH: "Alta", CRITICAL: "Crítica" };
const priorityLabelsEn: Record<TicketPriority, string> = { LOW: "Low", MEDIUM: "Medium", HIGH: "High", CRITICAL: "Critical" };
const priorityStyles: Record<TicketPriority, string> = {
  LOW: "border-sky-400/20 bg-sky-400/10 text-sky-200",
  MEDIUM: "border-amber-300/20 bg-amber-300/10 text-amber-100",
  HIGH: "border-rose-300/20 bg-rose-300/10 text-rose-200",
  CRITICAL: "border-red-400/30 bg-red-500/15 text-red-200"
};
function formatDate(value: string, locale: "es" | "en") {
  return new Intl.DateTimeFormat(locale === "es" ? "es-CO" : "en-US", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}
function getSlaLabel(ticket: Ticket, es: boolean) {
  if (ticket.status === "RESOLVED" || ticket.status === "CLOSED") {
    if (!ticket.resolvedAt || !ticket.resolutionDueAt) return es ? "SLA sin datos" : "SLA data unavailable";
    return new Date(ticket.resolvedAt).getTime() <= new Date(ticket.resolutionDueAt).getTime()
      ? (es ? "SLA cumplido" : "SLA met")
      : (es ? "Resolución vencida" : "Resolution overdue");
  }
  const isResponse = ticket.status === "OPEN" && !ticket.firstResponseAt;
  const dueAt = isResponse ? ticket.responseDueAt : ticket.resolutionDueAt;
  if (!dueAt) return es ? "SLA no calculado" : "SLA not calculated";
  const remaining = Math.ceil((new Date(dueAt).getTime() - Date.now()) / 60_000);
  if (remaining <= 0) return isResponse ? (es ? "Respuesta vencida" : "Response overdue") : (es ? "Resolución vencida" : "Resolution overdue");
  if (remaining < 60) return (isResponse ? (es ? "Respuesta en " : "Response in ") : (es ? "Resolución en " : "Resolution in ")) + remaining + " min";
  const hours = Math.floor(remaining / 60);
  const minutes = remaining % 60;
  return (isResponse ? (es ? "Respuesta en " : "Response in ") : (es ? "Resolución en " : "Resolution in ")) + hours + " h " + minutes + " min";
}
function getSlaTone(ticket: Ticket, es: boolean) {
  const label = getSlaLabel(ticket, es);
  if (label.includes(es ? "vencida" : "overdue")) return "text-rose-300";
  if (label === (es ? "SLA cumplido" : "SLA met")) return "text-emerald-300";
  if (label === (es ? "SLA sin datos" : "SLA data unavailable") || label === (es ? "SLA no calculado" : "SLA not calculated")) return "text-slate-500";
  return "text-sky-300";
}

async function responseError(response: Response, es: boolean) {
  const payload = await response.json().catch(() => null);
  return payload?.message || payload?.error || (es ? "No fue posible completar la operación." : "The operation could not be completed.");
}

export default function ServiceDesk() {
  const { locale } = useLocale();
  const es = locale === "es";
  const statusLabels = es ? statusLabelsEs : statusLabelsEn;
  const priorityLabels = es ? priorityLabelsEs : priorityLabelsEn;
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
      if (!response.ok) throw new Error(await responseError(response, es));
      const payload = await response.json();
      setTickets(payload.tickets ?? []);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : (es ? "Error al cargar los tickets." : "Unable to load tickets."));
    } finally {
      setLoading(false);
    }
  }, [query, statusFilter, priorityFilter]);

  useEffect(() => { void loadTickets(); }, [loadTickets]);
  useEffect(() => { if (window.location.search.includes("new=1")) setShowCreate(true); }, []);
  useEffect(() => {
    Promise.all([fetch("/api/customers", { cache: "no-store" }), fetch("/api/assets", { cache: "no-store" })])
      .then(async ([customerResponse, assetResponse]) => {
        if (!customerResponse.ok || !assetResponse.ok) throw new Error((es ? "No fue posible cargar clientes y activos." : "Could not load customers and assets."));
        const [customerPayload, assetPayload] = await Promise.all([customerResponse.json(), assetResponse.json()]);
        setCustomers((customerPayload.customers ?? []).filter((item: CustomerOption) => item.active));
        setAssets((assetPayload.assets ?? []).filter((item: AssetOption) => item.status === "ACTIVE"));
      })
      .catch((cause) => setError(cause instanceof Error ? cause.message : (es ? "No fue posible cargar el inventario." : "Could not load the asset registry.")));
  }, []);
  useEffect(() => {
    fetch("/api/technicians", { cache: "no-store" })
      .then(async (response) => { if (!response.ok) throw new Error(await responseError(response, es)); return response.json(); })
      .then((payload) => setTechnicians(payload.technicians ?? []))
      .catch((cause) => setError(cause instanceof Error ? cause.message : (es ? "No fue posible cargar los técnicos." : "Could not load technicians.")));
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
      if (!response.ok) throw new Error(await responseError(response, es));
      setForm({ subject: "", description: "", customerName: "", customerId: "", assetId: "", priority: "MEDIUM" });
      setShowCreate(false); setNotice((es ? "Ticket creado y guardado en la base de datos local." : "Ticket created and saved to the local database."));
      await loadTickets();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : (es ? "No fue posible crear el ticket." : "Could not create the ticket."));
    } finally { setSaving(false); }
  }

  async function updateTicket(id: string, changes: { status?: TicketStatus; priority?: TicketPriority; assigneeId?: string | null }) {
    setError("");
    try {
      const response = await fetch("/api/tickets/" + id, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(changes) });
      if (!response.ok) throw new Error(await responseError(response, es));
      setNotice((es ? "Ticket actualizado correctamente." : "Ticket updated successfully.")); await loadTickets();
    } catch (cause) { setError(cause instanceof Error ? cause.message : (es ? "No fue posible actualizar el ticket." : "Could not update the ticket.")); }
  }

  async function toggleActivity(ticketId: string) {
    if (expandedId === ticketId) { setExpandedId(null); return; }
    setExpandedId(ticketId);
    if (observations[ticketId]) return;
    try {
      const response = await fetch("/api/tickets/" + ticketId + "/observations", { cache: "no-store" });
      if (!response.ok) throw new Error(await responseError(response, es));
      const payload = await response.json();
      setObservations((current) => ({ ...current, [ticketId]: payload.observations ?? [] }));
    } catch (cause) { setError(cause instanceof Error ? cause.message : (es ? "No fue posible cargar la actividad." : "Could not load ticket activity.")); }
  }

  async function runAiDiagnosis(ticketId: string) {
    setAiLoadingId(ticketId); setError(""); setNotice("");
    try {
      const response = await fetch(`/api/tickets/${ticketId}/ai-diagnosis`, { method: "POST" });
      if (!response.ok) throw new Error(await responseError(response, es));
      const payload = await response.json();
      setExpandedId(ticketId);
      const activityResponse = await fetch("/api/tickets/" + ticketId + "/observations", { cache: "no-store" });
      if (activityResponse.ok) {
        const activityPayload = await activityResponse.json();
        setObservations((current) => ({ ...current, [ticketId]: activityPayload.observations ?? [] }));
      }
      setNotice((es ? "Dify generó una recomendación interna. Revísala antes de ejecutar cualquier cambio." : "Dify generated an internal recommendation. Review it before making any changes."));
      await loadTickets();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : (es ? "No fue posible obtener el análisis de Dify." : "Could not retrieve the Dify analysis."));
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
      if (!response.ok) throw new Error(await responseError(response, es));
      const payload = await response.json();
      setObservations((current) => ({ ...current, [ticketId]: [...(current[ticketId] ?? []), payload.observation] }));
      setNoteDrafts((current) => ({ ...current, [ticketId]: "" }));
      await loadTickets();
    } catch (cause) { setError(cause instanceof Error ? cause.message : (es ? "No fue posible guardar la nota." : "Could not save the note.")); }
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
          <Link href="/" className="navitem"><ArrowLeft size={16} /><span>{es ? "Centro de operaciones" : "Command Center"}</span></Link>
          <div className="navitem active"><TicketIcon size={16} /><span>{es ? "Mesa de servicio" : "Service Desk"}</span><small className="rounded bg-white/[.07] px-1.5 py-0.5 text-[9px]">{tickets.length}</small></div>
          <Link href="/work-orders" className="navitem">{es ? "Órdenes de trabajo" : "Work Orders"}</Link><Link href="/knowledge-base" className="navitem">{es ? "Base de conocimiento" : "Knowledge Base"}</Link><Link href="/reports" className="navitem">{es ? "Informes y analítica" : "Reports & Analytics"}</Link><Link href="/assets" className="navitem">{es ? "Activos TI" : "IT Assets"}</Link><Link href="/maintenance" className="navitem">{es ? "Mantenimiento" : "Maintenance"}</Link><Link href="/audit" className="navitem">{es ? "Auditoría de seguridad" : "Security Audit"}</Link><Link href="/users" className="navitem">{es ? "Gestión de usuarios" : "User Management"}</Link><Link href="/customers" className="navitem">{es ? "Clientes" : "Customers"}</Link><div className="navitem opacity-50"><span>{es ? "Órdenes de trabajo" : "Work Orders"}</span></div><div className="navitem opacity-50"><span>Technicians</span></div>
          <div className="navlabel">INTELLIGENCE</div>
          {["AI Intelligence", "Knowledge Base", "Reports & Analytics", "Administration"].map((item) => <div className="navitem opacity-50" key={item}><span>{item}</span></div>)}
        </nav>
        <div className="sidefoot mt-auto rounded-xl border border-white/[.07] bg-white/[.025] p-3">
          <div className="flex items-center gap-2 text-[10px]"><span className="dot" />{es ? "Espacio de trabajo local" : "Local workspace"}</div>
          <div className="mt-3 h-1 overflow-hidden rounded-full bg-white/[.07]"><div className="h-full w-[28%] rounded-full bg-emerald-500" /></div>
          <div className="mt-1.5 flex justify-between text-[9px] text-slate-500"><span>{es ? "Mesa de servicio 2.2" : "Service Desk 2.2"}</span><span>Local</span></div>
        </div>
      </aside>

      <main className="main">
        <header className="mb-7 flex flex-wrap items-center justify-between gap-4">
          <div><div className="eyebrow mb-1">{es ? "TÉCNICO PRO / ESPACIO DE TRABAJO / MESA DE SERVICIO" : "TÉCNICO PRO / WORKSPACE / SERVICE DESK"}</div><h1 className="text-[23px] font-semibold tracking-tight">{es ? "Mesa de servicio" : "Service Desk"}</h1><p className="mt-1 text-[11px] text-slate-500">{es ? "Gestión de incidentes, solicitudes y actividad técnica." : "Incident, request and technical activity management."}</p><p className="mt-1 text-[9px] text-slate-600">{es ? "AI Assist envía la descripción del ticket y el contexto básico del activo al servicio Dify configurado." : "AI Assist sends the ticket description and basic asset context to the configured Dify service."}</p></div>
          <div className="flex items-center gap-2">
            <button className="action flex items-center gap-2" onClick={() => void loadTickets()}><RefreshCw size={13} />{es ? "Actualizar" : "Refresh"}</button>
            <button className="primary flex items-center gap-2" onClick={() => setShowCreate((value) => !value)}><Plus size={14} />{es ? "Nuevo ticket" : "New ticket"}</button>
          </div>
        </header>

        <div className="mb-5 flex flex-wrap items-center gap-2 rounded-xl border border-emerald-400/15 bg-emerald-400/[.045] px-4 py-3 text-[10px] text-emerald-100">
          <Check size={14} className="text-emerald-300" />{es ? "Persistencia local activa · SQLite · Los cambios se guardan en tu equipo." : "Local persistence active · SQLite · Changes are saved on this device."}
          <span className="ml-auto text-[9px] text-emerald-300/70">SERVICE DESK 2.2</span>
        </div>
        {notice && <div className="mb-4 flex items-center justify-between rounded-xl border border-emerald-400/20 bg-emerald-400/[.06] px-4 py-3 text-[11px] text-emerald-100">{notice}<button aria-label={es ? "Cerrar aviso" : "Dismiss notification"} onClick={() => setNotice("")}><X size={14} /></button></div>}
        {error && <div className="mb-4 flex items-center gap-2 rounded-xl border border-rose-400/20 bg-rose-400/[.06] px-4 py-3 text-[11px] text-rose-200"><AlertCircle size={14} />{error}<button className="ml-auto" onClick={() => setError("")}>{es ? "Cerrar" : "Close"}</button></div>}

        <section className="mb-5 grid grid-cols-2 gap-3 xl:grid-cols-4">
          {[
            { label: es ? "Abiertos" : "Open", value: counts.open, icon: TicketIcon, color: "text-rose-300" },
            { label: es ? "En progreso" : "In progress", value: counts.progress, icon: Clock3, color: "text-sky-300" },
            { label: es ? "En espera" : "Waiting", value: counts.waiting, icon: Clock3, color: "text-amber-200" },
            { label: es ? "Alta prioridad" : "High priority", value: counts.high, icon: AlertCircle, color: "text-orange-300" }
          ].map(({ label, value, icon: Icon, color }) => <div className="panel metric" key={label}><div className="flex items-center justify-between"><span className="eyebrow">{label}</span><Icon size={16} className={color} /></div><div className="mt-3 text-2xl font-semibold tracking-tight">{value.toString().padStart(2, "0")}</div><div className="mt-1 text-[9px] text-slate-500">{es ? "Según los filtros actuales" : "Based on current filters"}</div></div>)}
        </section>

        {showCreate && (
          <section className="panel mb-5 p-5 sm:p-6">
            <div className="mb-4 flex items-center justify-between"><div><div className="eyebrow">SERVICE DESK / INTAKE</div><h2 className="mt-1 text-[15px] font-semibold">{es ? "Registrar nuevo ticket" : "Create a new ticket"}</h2></div><button className="action grid h-8 w-8 place-items-center p-0" onClick={() => setShowCreate(false)} aria-label={es ? "Cerrar formulario" : "Close form"}><X size={14} /></button></div>
            <form onSubmit={createTicket} className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <label className="text-[10px] text-slate-400 md:col-span-2">{es ? "Asunto" : "Subject"}<input required minLength={4} maxLength={160} value={form.subject} onChange={(event) => setForm({ ...form, subject: event.target.value })} placeholder={es ? "Ej. Equipo no inicia después de actualización" : "e.g. Workstation will not boot after update"} className="mt-1.5 w-full rounded-xl border border-white/10 bg-black/20 px-3 py-2.5 text-[12px] text-white outline-none focus:border-rose-300/50" /></label>
              <label className="text-[10px] text-slate-400 md:col-span-2">{es ? "Descripción" : "Description"}<textarea required minLength={8} maxLength={5000} rows={3} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder={es ? "Describe el incidente, el impacto y los pasos que ya se intentaron..." : "Describe the incident, its impact and troubleshooting steps already attempted..."} className="mt-1.5 w-full resize-y rounded-xl border border-white/10 bg-black/20 px-3 py-2.5 text-[12px] text-white outline-none focus:border-rose-300/50" /></label>
              <label className="text-[10px] text-slate-400">{es ? "Cliente registrado" : "Registered customer"}<select value={form.customerId} onChange={(event) => setForm({ ...form, customerId: event.target.value, assetId: "" })} className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#171a20] px-3 py-2.5 text-[12px] text-white outline-none focus:border-rose-300/50"><option value="">{es ? "Sin cliente vinculado" : "No customer linked"}</option>{customers.map((customer) => <option key={customer.id} value={customer.id}>{customer.name}{customer.company ? " · " + customer.company : ""}</option>)}</select></label>
              <label className="text-[10px] text-slate-400">{es ? "Activo relacionado" : "Related asset"}<select value={form.assetId} onChange={(event) => setForm({ ...form, assetId: event.target.value })} className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#171a20] px-3 py-2.5 text-[12px] text-white outline-none focus:border-rose-300/50"><option value="">{es ? "Sin activo vinculado" : "No asset linked"}</option>{assets.filter((asset) => !form.customerId || !asset.customerId || asset.customerId === form.customerId).map((asset) => <option key={asset.id} value={asset.id}>{asset.assetTag} · {asset.name}</option>)}</select></label>
              <label className="text-[10px] text-slate-400">{es ? "Cliente nuevo (opcional)" : "New customer (optional)"}<input maxLength={120} value={form.customerName} onChange={(event) => setForm({ ...form, customerName: event.target.value, customerId: "", assetId: "" })} placeholder={es ? "Crear cliente desde este ticket" : "Create a customer from this ticket"} className="mt-1.5 w-full rounded-xl border border-white/10 bg-black/20 px-3 py-2.5 text-[12px] text-white outline-none focus:border-rose-300/50" /></label>
              <label className="text-[10px] text-slate-400">{es ? "Prioridad" : "Priority"}<select value={form.priority} onChange={(event) => setForm({ ...form, priority: event.target.value as TicketPriority })} className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#171a20] px-3 py-2.5 text-[12px] text-white outline-none focus:border-rose-300/50">{Object.entries(priorityLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
              <div className="flex justify-end gap-2 md:col-span-2"><button type="button" className="action" onClick={() => setShowCreate(false)}>{es ? "Cancelar" : "Cancel"}</button><button disabled={saving} type="submit" className="primary flex items-center gap-2 disabled:opacity-50">{saving ? <Loader2 size={13} className="animate-spin" /> : <Plus size={13} />}{es ? "Crear ticket" : "Create ticket"}</button></div>
            </form>
          </section>
        )}

        <section className="panel p-4 sm:p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div><div className="eyebrow">{es ? "COLA DE INCIDENCIAS Y SOLICITUDES" : "INCIDENT & REQUEST QUEUE"}</div><h2 className="mt-1 text-[14px] font-semibold">{es ? "Cola de tickets" : "Ticket queue"} <span className="ml-1 text-[10px] font-normal text-slate-500">({tickets.length})</span></h2></div>
            <div className="flex flex-wrap gap-2">
              <label className="relative"><Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={es ? "Buscar tickets..." : "Search tickets..."} className="w-44 rounded-lg border border-white/10 bg-black/20 py-2 pl-8 pr-3 text-[10px] text-white outline-none focus:border-rose-300/50" /></label>
              <select aria-label={es ? "Filtrar por estado" : "Filter by status"} value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="rounded-lg border border-white/10 bg-[#171a20] px-2.5 py-2 text-[10px] text-slate-300 outline-none"><option value="ALL">{es ? "Todos los estados" : "All statuses"}</option>{Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>
              <select aria-label={es ? "Filtrar por prioridad" : "Filter by priority"} value={priorityFilter} onChange={(event) => setPriorityFilter(event.target.value)} className="rounded-lg border border-white/10 bg-[#171a20] px-2.5 py-2 text-[10px] text-slate-300 outline-none"><option value="ALL">{es ? "Todas las prioridades" : "All priorities"}</option>{Object.entries(priorityLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>
            </div>
          </div>

          {loading ? <div className="flex items-center justify-center gap-2 py-16 text-[11px] text-slate-400"><Loader2 size={16} className="animate-spin" />{es ? "Cargando tickets..." : "Loading tickets..."}</div>
          : tickets.length === 0 ? <div className="py-14 text-center"><TicketIcon size={25} className="mx-auto text-slate-600" /><p className="mt-3 text-[12px] font-medium">{es ? "No hay tickets para mostrar" : "No tickets to display"}</p><p className="mt-1 text-[10px] text-slate-500">{es ? "Cambia los filtros o registra un nuevo ticket." : "Adjust the filters or create a new ticket."}</p></div>
          : <div className="space-y-3">
            {tickets.map((ticket) => (
              <article key={ticket.id} className="rounded-xl border border-white/[.07] bg-white/[.018] p-4 transition hover:border-white/[.13]">
                <div className="flex flex-wrap items-start gap-3">
                  <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-white/[.07] bg-white/[.035] text-slate-400"><TicketIcon size={15} /></div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2"><span className="text-[9px] font-semibold tracking-wide text-rose-200">{ticket.code}</span><span className={"rounded-md border px-2 py-0.5 text-[9px] " + priorityStyles[ticket.priority]}>{priorityLabels[ticket.priority]}</span></div>
                    <h3 className="mt-1 text-[12px] font-medium text-slate-100">{ticket.subject}</h3><p className="mt-1 line-clamp-2 text-[10px] leading-5 text-slate-400">{ticket.description}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[9px] text-slate-500"><span>{ticket.customer?.name ?? (es ? "Sin cliente asociado" : "No customer linked")}</span>{ticket.asset && <><span>·</span><span className="text-sky-300">{ticket.asset.assetTag} · {ticket.asset.name}</span></>}<span>·</span><span>{formatDate(ticket.createdAt, locale)}</span><span>·</span><span className={getSlaTone(ticket, es)}>{getSlaLabel(ticket, es)}</span></div>
                  </div>
                  <button title={es ? "Envía el asunto, la descripción y el contexto básico del activo al Dify configurado." : "Send the subject, description and basic asset context to the configured Dify service."} disabled={aiLoadingId !== null} className="action flex items-center gap-1.5 disabled:opacity-50" onClick={() => void runAiDiagnosis(ticket.id)}>{aiLoadingId === ticket.id ? <Loader2 size={12} className="animate-spin" /> : <Bot size={12} />}AI Assist</button><button className="action flex items-center gap-1.5" onClick={() => void toggleActivity(ticket.id)}><MessageSquare size={12} />{es ? "Actividad" : "Activity"} ({ticket._count.observations})<ChevronDown size={11} className={expandedId === ticket.id ? "rotate-180" : ""} /></button>
                </div>
                <div className="mt-4 grid grid-cols-1 gap-2 border-t border-white/[.06] pt-3 sm:grid-cols-3">
                  <label className="text-[9px] text-slate-500">{es ? "Estado" : "Status"}<select value={ticket.status} onChange={(event) => void updateTicket(ticket.id, { status: event.target.value as TicketStatus })} className="mt-1 w-full rounded-lg border border-white/10 bg-[#171a20] px-2.5 py-2 text-[10px] text-slate-200 outline-none focus:border-rose-300/40">{Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
                  <label className="text-[9px] text-slate-500">{es ? "Prioridad" : "Priority"}<select value={ticket.priority} onChange={(event) => void updateTicket(ticket.id, { priority: event.target.value as TicketPriority })} className="mt-1 w-full rounded-lg border border-white/10 bg-[#171a20] px-2.5 py-2 text-[10px] text-slate-200 outline-none focus:border-rose-300/40">{Object.entries(priorityLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
                  <label className="text-[9px] text-slate-500">{es ? "Técnico asignado" : "Assigned technician"}<select value={ticket.assignee?.id ?? ""} onChange={(event) => void updateTicket(ticket.id, { assigneeId: event.target.value || null })} className="mt-1 w-full rounded-lg border border-white/10 bg-[#171a20] px-2.5 py-2 text-[10px] text-slate-200 outline-none focus:border-rose-300/40"><option value="">{es ? "Sin asignar" : "Unassigned"}</option>{technicians.map((technician) => <option key={technician.id} value={technician.id}>{technician.name}</option>)}</select></label>
                </div>
                {expandedId === ticket.id && <div className="mt-4 border-t border-white/[.06] pt-4">
                  <div className="mb-3 flex items-center gap-2 text-[10px] font-semibold text-slate-300"><MessageSquare size={13} />{es ? "Historial de actividad" : "Activity history"}</div>
                  <div className="space-y-2">{(observations[ticket.id] ?? []).length === 0 ? <p className="text-[10px] text-slate-500">{es ? "Todavía no hay comentarios en este ticket." : "No comments on this ticket yet."}</p> : (observations[ticket.id] ?? []).map((observation) => <div key={observation.id} className="rounded-lg border border-white/[.06] bg-black/15 p-3"><div className="flex flex-wrap justify-between gap-2 text-[9px] text-slate-500"><span className="font-medium text-slate-300">{observation.author.name} · {es ? "Nota interna" : "Internal note"}</span><span>{formatDate(observation.createdAt, locale)}</span></div><p className="mt-2 whitespace-pre-wrap text-[10px] leading-5 text-slate-300">{observation.content}</p></div>)}</div>
                  <div className="mt-3 flex flex-col gap-2 sm:flex-row"><input value={noteDrafts[ticket.id] ?? ""} onChange={(event) => setNoteDrafts((current) => ({ ...current, [ticket.id]: event.target.value }))} placeholder={es ? "Añadir una nota interna..." : "Add an internal note..."} className="min-w-0 flex-1 rounded-lg border border-white/10 bg-black/20 px-3 py-2.5 text-[10px] text-white outline-none focus:border-rose-300/50" /><button disabled={saving || !(noteDrafts[ticket.id] ?? "").trim()} onClick={() => void addObservation(ticket.id)} className="primary flex items-center justify-center gap-2 disabled:opacity-40"><Send size={12} />{es ? "Guardar nota" : "Save note"}</button></div>
                </div>}
              </article>
            ))}
          </div>}
        </section>
        <footer className="mt-6 flex flex-wrap justify-between gap-2 border-t border-white/[.06] pt-4 text-[9px] text-slate-600"><span>© 2026 RTO Studio · Técnico Pro</span><span>{es ? "Mesa de servicio 1.2 · SQLite local" : "Service Desk 1.2 · Local SQLite"}</span></footer>
      </main>
    </div>
  );
}
