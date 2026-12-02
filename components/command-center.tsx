"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Activity, AlertCircle, Bell, BookOpen, Bot, CheckCircle2, ChevronDown, ChevronRight, Command, Cpu, HardDrive, Headphones, LayoutDashboard, LifeBuoy, Monitor, MoreHorizontal, Plus, Search, Settings2, ShieldCheck, Sparkles, Users, Wrench } from "lucide-react";
import { animate, stagger } from "animejs";
import { useLocale } from "@/components/locale-provider";
import LiveMetrics from "@/components/live-metrics";
import LiveActivity from "@/components/live-activity";

type Ticket = { id: string; title: string; client: string; priority: string; status: string; tone: string };

export default function CommandCenter() {
  const router = useRouter();
  const { locale } = useLocale();
  const es = locale === "es";
  const [active, setActive] = useState("overview");
  const [notice, setNotice] = useState("");
  const [recentTickets, setRecentTickets] = useState<Ticket[]>([]);

  const nav = [
    { id: "overview", name: es ? "Centro de mando" : "Command Center", icon: LayoutDashboard },
    { id: "service", name: es ? "Mesa de servicio" : "Service Desk", icon: Headphones },
    { id: "work", name: es ? "Órdenes de trabajo" : "Work Orders", icon: CheckCircle2 },
    { id: "assets", name: es ? "Activos TI" : "IT Assets", icon: Monitor },
    { id: "maintenance", name: es ? "Mantenimiento" : "Maintenance", icon: Wrench },
    { id: "customers", name: es ? "Clientes" : "Customers", icon: Users },
    { id: "technicians", name: es ? "Técnicos" : "Technicians", icon: Cpu },
  ];
  const extra = [
    { id: "ai", name: es ? "Inteligencia IA" : "AI Intelligence", icon: Bot },
    { id: "audit", name: es ? "Auditoría de seguridad" : "Security Audit", icon: ShieldCheck },
    { id: "users", name: es ? "Gestión de usuarios" : "User Management", icon: Users },
    { id: "knowledge", name: es ? "Base de conocimiento" : "Knowledge Base", icon: LifeBuoy },
    { id: "reports", name: es ? "Informes y analítica" : "Reports & Analytics", icon: Activity },
    { id: "admin", name: es ? "Administración" : "Administration", icon: Settings2 },
  ];

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    animate(".reveal", { opacity: [0, 1], translateY: [14, 0], delay: stagger(65), duration: 650, ease: "out(3)" });
  }, []);

  useEffect(() => {
    fetch("/api/tickets", { cache: "no-store" })
      .then((response) => response.ok ? response.json() : Promise.reject(new Error("Ticket feed unavailable")))
      .then((data) => setRecentTickets((data.tickets ?? []).slice(0, 3).map((ticket: { code: string; subject: string; customer: { name: string } | null; priority: string; status: string }) => ({
        id: ticket.code,
        title: ticket.subject,
        client: ticket.customer?.name ?? (es ? "Sin cliente" : "No customer"),
        priority: ({ LOW: es ? "Baja" : "Low", MEDIUM: es ? "Media" : "Medium", HIGH: es ? "Alta" : "High", CRITICAL: es ? "Crítica" : "Critical" } as Record<string, string>)[ticket.priority] ?? ticket.priority,
        status: ({ OPEN: es ? "Abierto" : "Open", IN_PROGRESS: es ? "En progreso" : "In progress", WAITING: es ? "En espera" : "Waiting", RESOLVED: es ? "Resuelto" : "Resolved", CLOSED: es ? "Cerrado" : "Closed" } as Record<string, string>)[ticket.status] ?? ticket.status,
        tone: ({ LOW: "text-sky-200 bg-sky-300/10", MEDIUM: "text-amber-200 bg-amber-300/10", HIGH: "text-rose-300 bg-rose-400/10", CRITICAL: "text-red-200 bg-red-500/15" } as Record<string, string>)[ticket.priority] ?? "text-slate-300 bg-white/5",
      }))))
      .catch(() => setRecentTickets([]));
  }, [es]);

  function choose(id: string) {
    const routes: Record<string, string> = {
      service: "/service-desk", work: "/work-orders", customers: "/customers", assets: "/assets",
      maintenance: "/maintenance", audit: "/audit", users: "/users", knowledge: "/knowledge-base", reports: "/reports",
      product: "/product", docs: "/documentation",
    };
    if (routes[id]) { router.push(routes[id]); return; }
    if (id === "overview") { setActive(id); setNotice(""); return; }
    setActive(id);
    setNotice(es ? "Esta sección está prevista para una próxima actualización." : "This section is planned for a future update.");
  }

  return <div className="shell">
    <aside className="sidebar">
      <div className="brand mb-8 flex items-center gap-3 px-2">
        <div className="brandmark"><Command size={19}/></div>
        <div className="brandcopy"><div className="text-[13px] font-bold tracking-[.13em]">TÉCNICO<span className="text-rose-300">PRO</span></div><div className="mt-0.5 text-[9px] tracking-[.19em] text-slate-500">RTO STUDIO · IT INTELLIGENCE</div></div>
      </div>
      <nav className="flex-1">
        <div className="group"><div className="navlabel">{es ? "ESPACIO DE TRABAJO" : "WORKSPACE"}</div>
          {nav.map(({ id, name, icon: Icon }) => <button key={id} className={`navitem ${active === id ? "active" : ""}`} onClick={() => choose(id)} title={name}><Icon size={16}/><span className="flex-1">{name}</span>{id === "service" && <small className="rounded bg-white/[.07] px-1.5 py-0.5 text-[9px]">12</small>}</button>)}
        </div>
        <div className="group"><div className="navlabel">{es ? "INTELIGENCIA" : "INTELLIGENCE"}</div>
          {extra.map(({ id, name, icon: Icon }) => <button key={id} className={`navitem ${active === id ? "active" : ""}`} onClick={() => choose(id)} title={name}><Icon size={16} className={id === "ai" ? "text-emerald-400" : ""}/><span>{name}</span></button>)}
        </div>
        <div className="group"><div className="navlabel">{es ? "RECURSOS" : "RESOURCES"}</div>
          <button className="navitem" onClick={() => choose("product")}><BookOpen size={16}/><span>{es ? "Descripción del producto" : "Product overview"}</span></button>
          <button className="navitem" onClick={() => choose("docs")}><BookOpen size={16}/><span>{es ? "Documentación" : "Documentation"}</span></button>
        </div>
      </nav>
      <div className="sidefoot mt-auto rounded-xl border border-white/[.07] bg-white/[.025] p-3">
        <div className="flex items-center gap-2"><ShieldCheck size={15} className="text-emerald-400"/><span className="text-[10px]">{es ? "Espacio de trabajo local" : "Local workspace"}</span></div>
        <div className="mt-3 h-1 overflow-hidden rounded-full bg-white/[.07]"><div className="h-full w-[18%] rounded-full bg-emerald-500"/></div>
        <div className="mt-1.5 flex justify-between text-[9px] text-slate-500"><span>{es ? "Versión base" : "Foundation build"}</span><span>0.1</span></div>
      </div>
    </aside>
    <main className="main">
      <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div><div className="eyebrow mb-1">TÉCNICO PRO / {es ? "RESUMEN" : "OVERVIEW"}</div><h1 className="text-[23px] font-semibold tracking-tight">{es ? "Centro de mando" : "Command Center"}</h1><p className="mt-1 text-[11px] text-slate-500">{es ? "Visibilidad operativa. Decisiones inteligentes." : "Operational visibility. Intelligent decisions."}</p></div>
        <div className="flex items-center gap-2"><button className="action hidden items-center gap-2 sm:flex"><Search size={13}/>{es ? "Buscar" : "Search"}</button><button className="action relative grid h-9 w-9 place-items-center p-0" aria-label={es ? "Notificaciones" : "Notifications"}><Bell size={15}/><i className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-rose-400"/></button><button className="flex items-center gap-2 rounded-xl border border-white/[.08] bg-white/[.035] p-1.5 pr-3"><span className="grid h-7 w-7 place-items-center rounded-lg bg-gradient-to-br from-rose-800 to-slate-700 text-[10px]">TP</span><span className="hidden text-[10px] sm:block">{es ? "Administrador" : "Workspace admin"}</span><ChevronDown size={12}/></button></div>
      </header>
      {notice && <div className="mb-5 flex items-center justify-between rounded-xl border border-sky-400/20 bg-sky-400/[.06] px-4 py-3 text-[11px] text-sky-100">{notice}<button onClick={() => setNotice("")}>{es ? "Cerrar" : "Dismiss"}</button></div>}
      <section className="panel reveal relative mb-5 overflow-hidden p-5 sm:p-7">
        <div className="absolute -right-16 -top-28 h-72 w-72 rounded-full border border-rose-300/[.08]"/><div className="absolute -right-5 -top-16 h-52 w-52 rounded-full border border-sky-300/[.08]"/>
        <div className="relative z-10 max-w-2xl"><div className="mb-3 inline-flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/[.07] px-2.5 py-1 text-[9px] font-semibold tracking-[.13em] text-emerald-300"><span className="dot"/> FOUNDATION 0.1 · LOCAL-FIRST</div>
          <h2 className="max-w-xl text-[25px] font-semibold leading-tight tracking-tight sm:text-[32px]">{es ? <>La operación tecnológica,<br/><span className="bg-gradient-to-r from-rose-300 via-white to-sky-300 bg-clip-text text-transparent">bajo una nueva perspectiva.</span></> : <>Technology operations,<br/><span className="bg-gradient-to-r from-rose-300 via-white to-sky-300 bg-clip-text text-transparent">under a new perspective.</span></>}</h2>
          <p className="mt-3 max-w-lg text-[11px] leading-6 text-slate-400">{es ? "Centraliza soporte, activos y operaciones. Incorpora inteligencia artificial donde realmente aporta valor." : "Centralize service, assets and operations. Apply AI where it creates measurable value."}</p>
          <div className="mt-5 flex flex-wrap gap-2"><button className="primary flex items-center gap-2" onClick={() => router.push("/service-desk?new=1")}><Plus size={13}/>{es ? "Nuevo ticket" : "New ticket"}</button><button className="action flex items-center gap-2" onClick={() => choose("ai")}><Sparkles size={13} className="text-emerald-300"/>{es ? "Explorar centro IA" : "Explore AI Center"}<ChevronRight size={12}/></button></div>
        </div>
        <div className="absolute bottom-0 right-10 hidden h-48 w-48 items-center justify-center lg:flex"><div className="absolute h-40 w-40 rounded-full border border-rose-300/10"/><div className="absolute h-28 w-28 rounded-full border border-sky-300/15"/><div className="absolute h-16 w-16 rounded-full border border-emerald-300/20"/><div className="brandmark"><Command size={21}/></div><i className="absolute right-5 top-8 h-2 w-2 rounded-full bg-sky-300 shadow-[0_0_15px_#60a5fa]"/></div>
      </section>
      <LiveMetrics/>
      <section className="mb-5 grid grid-cols-1 gap-4 xl:grid-cols-[1.45fr_1fr]">
        <LiveActivity/>
        <div className="panel reveal p-5"><div className="mb-4 flex items-center justify-between"><div><div className="eyebrow">AI INTELLIGENCE</div><h3 className="mt-1 text-[14px] font-semibold">TP Intelligence Center</h3></div><div className="grid h-8 w-8 place-items-center rounded-lg bg-emerald-400/10 text-emerald-300"><Sparkles size={15}/></div></div>
          <div className="rounded-xl border border-emerald-400/15 bg-emerald-400/[.045] p-3"><div className="flex items-center gap-2 text-[10px] font-medium text-emerald-300"><span className="dot"/> Dify adapter · {es ? "preparado" : "ready"}</div><p className="mt-2 text-[10px] leading-5 text-slate-400">{es ? "Conecta Dify para habilitar diagnóstico asistido, consulta documental y análisis de operaciones." : "Connect Dify to enable assisted diagnostics, knowledge retrieval and operational analysis."}</p><div className="mt-3 flex items-center justify-between"><span className="text-[9px] text-slate-500">{es ? "Esperando credenciales" : "Awaiting credentials"}</span><span className="rounded-md bg-white/[.06] px-2 py-1 text-[9px]">{es ? "Preparado" : "Prepared"}</span></div></div>
          <div className="mt-4 space-y-3"><div className="flex justify-between text-[10px]"><span className="text-slate-400">{es ? "IA de diagnóstico" : "Diagnostic AI"}</span><span className="text-slate-500">{es ? "Próximo sprint" : "Next sprint"}</span></div><div className="h-1 overflow-hidden rounded-full bg-white/[.06]"><div className="h-full w-[18%] bg-emerald-500"/></div><div className="flex justify-between text-[10px]"><span className="text-slate-400">{es ? "Base de conocimiento RAG" : "Knowledge RAG"}</span><span className="text-slate-500">{es ? "Planificado" : "Planned"}</span></div><div className="h-1 overflow-hidden rounded-full bg-white/[.06]"><div className="h-full w-[5%] bg-sky-500"/></div></div>
        </div>
      </section>
      <section className="grid grid-cols-1 gap-4 xl:grid-cols-[1.45fr_1fr]">
        <div className="panel reveal p-5"><div className="mb-4 flex items-center justify-between"><div><div className="eyebrow">SERVICE DESK</div><h3 className="mt-1 text-[14px] font-semibold">{es ? "Tickets recientes" : "Recent tickets"}</h3></div><button className="action" onClick={() => router.push("/service-desk")}>{es ? "Ver todos" : "View all"} <ChevronRight size={12} className="inline"/></button></div>
          {recentTickets.map((ticket) => <div className="rowline" key={ticket.id}><div className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-white/[.045] text-slate-400"><AlertCircle size={14}/></div><div className="min-w-0 flex-1"><div className="truncate text-[10px] font-medium">{ticket.title}</div><div className="mt-1 text-[9px] text-slate-500">{ticket.id} · {ticket.client}</div></div><div className="hidden text-right sm:block"><span className={`rounded-md px-2 py-1 text-[9px] ${ticket.tone}`}>{ticket.priority}</span><div className="mt-1.5 text-[9px] text-slate-500">{ticket.status}</div></div><MoreHorizontal size={15} className="text-slate-600"/></div>)}
          {recentTickets.length === 0 && <div className="py-8 text-center text-[10px] text-slate-500">{es ? "Todavía no hay tickets registrados." : "No tickets have been recorded yet."}</div>}
        </div>
        <div className="panel reveal p-5"><div className="mb-4 flex items-center justify-between"><div><div className="eyebrow">{es ? "ESTADO OPERATIVO" : "OPERATIONAL HEALTH"}</div><h3 className="mt-1 text-[14px] font-semibold">{es ? "Estado del entorno" : "Environment status"}</h3></div><span className="rounded-md bg-emerald-400/10 px-2 py-1 text-[9px] text-emerald-300">Foundation</span></div>
          {[
            { name: "Service Desk", desc: es ? "Tickets, SLA y actividad operativa" : "Tickets, SLAs and operational activity", icon: Headphones },
            { name: es ? "Registro de activos" : "Asset Registry", desc: es ? "Clientes y activos registrados" : "Registered customers and assets", icon: HardDrive },
            { name: es ? "Mantenimiento" : "Maintenance", desc: es ? "Historial preventivo y correctivo" : "Preventive and corrective history", icon: Wrench },
            { name: "Dify AI Gateway", desc: es ? "Adaptador opcional preparado" : "Optional adapter prepared", icon: Bot },
          ].map(({ name, desc, icon: Icon }) => <div className="flex items-center gap-3 border-b border-white/[.055] py-3 last:border-0" key={name}><div className="grid h-8 w-8 place-items-center rounded-lg bg-white/[.04] text-slate-400"><Icon size={14}/></div><div className="flex-1"><div className="text-[10px] font-medium">{name}</div><div className="mt-0.5 text-[9px] text-slate-500">{desc}</div></div><span className="text-[9px] text-emerald-300">{es ? "Listo" : "Ready"}</span></div>)}
        </div>
      </section>
      <footer className="mt-8 flex flex-wrap justify-between gap-2 border-t border-white/[.06] pt-4 text-[9px] text-slate-600"><span>© 2026 RTO Studio · Técnico Pro</span><span>FOUNDATION 0.1.0 · LOCAL-FIRST</span></footer>
    </main>
  </div>;
}
