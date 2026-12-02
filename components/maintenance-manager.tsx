"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useLocale } from "./locale-provider";
import { ArrowLeft, CalendarClock, ClipboardCheck, Loader2, Plus, RefreshCw, Wrench } from "lucide-react";

type Asset = { id: string; name: string; assetTag: string; category: string; status: string; customer: { name: string } | null };
type RecordItem = { id: string; title: string; description: string; performedAt: string; nextDueAt: string | null; performedBy: string | null; cost: number | null; asset: Asset };

const dateLabel = (value: string, locale: "es" | "en") => new Intl.DateTimeFormat(locale === "es" ? "es-CO" : "en-US", { dateStyle: "medium" }).format(new Date(value));
const inputClass = "mt-1.5 w-full rounded-xl border border-white/10 bg-black/20 px-3 py-2.5 text-[11px] text-white outline-none focus:border-rose-300/50";

export default function MaintenanceManager() {
  const { locale } = useLocale();
  const es = locale === "es";
  const [assets, setAssets] = useState<Asset[]>([]);
  const [records, setRecords] = useState<RecordItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [query, setQuery] = useState("");
  const [form, setForm] = useState({ assetId: "", title: "", description: "", performedAt: new Date().toISOString().slice(0, 10), nextDueAt: "", performedBy: "", cost: "" });

  async function load() {
    setLoading(true); setError("");
    try {
      const [assetResponse, recordResponse] = await Promise.all([
        fetch("/api/assets", { cache: "no-store" }),
        fetch("/api/maintenance", { cache: "no-store" }),
      ]);
      if (!assetResponse.ok || !recordResponse.ok) throw new Error((es ? "No fue posible cargar el inventario o el historial." : "Could not load the asset registry or maintenance history."));
      const [assetPayload, recordPayload] = await Promise.all([assetResponse.json(), recordResponse.json()]);
      setAssets(assetPayload.assets ?? []); setRecords(recordPayload.records ?? []);
    } catch (cause) { setError(cause instanceof Error ? cause.message : (es ? "Error de conexión." : "Connection error.")); }
    finally { setLoading(false); }
  }

  useEffect(() => { void load(); }, []);
  const filtered = useMemo(() => records.filter((item) =>
    [item.title, item.description, item.asset.name, item.asset.assetTag, item.asset.customer?.name ?? ""].join(" ").toLowerCase().includes(query.toLowerCase())
  ), [records, query]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/maintenance", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          assetId: form.assetId, title: form.title, description: form.description,
          performedAt: new Date(form.performedAt + "T12:00:00").toISOString(),
          nextDueAt: form.nextDueAt ? new Date(form.nextDueAt + "T12:00:00").toISOString() : null,
          performedBy: form.performedBy, cost: form.cost === "" ? null : Number(form.cost),
        }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.message ?? payload.error ?? (es ? "No fue posible guardar el mantenimiento." : "Could not save the maintenance record."));
      setForm({ assetId: "", title: "", description: "", performedAt: new Date().toISOString().slice(0, 10), nextDueAt: "", performedBy: "", cost: "" });
      setShowForm(false); setNotice(es ? "Mantenimiento registrado y vinculado al activo." : "Maintenance recorded and linked to the asset."); await load();
    } catch (cause) { setError(cause instanceof Error ? cause.message : (es ? "Error al guardar." : "Save failed.")); }
    finally { setSaving(false); }
  }

  return <div className="shell">
    <aside className="sidebar">
      <div className="brand mb-8 flex items-center gap-3 px-2"><div className="brandmark"><Wrench size={19}/></div><div className="brandcopy"><div className="text-[13px] font-bold tracking-[.13em]">TÉCNICO<span className="text-rose-300">PRO</span></div><div className="mt-0.5 text-[9px] tracking-[.19em] text-slate-500">RTO STUDIO · IT INTELLIGENCE</div></div></div>
      <nav className="flex-1"><div className="navlabel">{es ? "ESPACIO DE TRABAJO" : "WORKSPACE"}</div><Link href="/" className="navitem"><ArrowLeft size={16}/>{es ? "Centro de operaciones" : "Command Center"}</Link><Link href="/service-desk" className="navitem">{es ? "Mesa de servicio" : "Service Desk"}</Link><Link href="/work-orders" className="navitem">{es ? "Órdenes de trabajo" : "Work Orders"}</Link><Link href="/assets" className="navitem">{es ? "Activos TI" : "IT Assets"}</Link><Link href="/customers" className="navitem">{es ? "Clientes" : "Customers"}</Link><Link href="/maintenance" className="navitem active"><Wrench size={15}/>{es ? "Mantenimiento" : "Maintenance"}</Link><Link href="/audit" className="navitem">{es ? "Auditoría de seguridad" : "Security Audit"}</Link><Link href="/users" className="navitem">{es ? "Gestión de usuarios" : "User Management"}</Link></nav>
      <div className="sidefoot mt-auto rounded-xl border border-white/[.07] bg-white/[.025] p-3"><div className="flex items-center gap-2 text-[10px]"><span className="dot"/>{es ? "Espacio de trabajo local" : "Local workspace"}</div><div className="mt-2 text-[9px] text-slate-500">{es ? "Registros de mantenimiento · SQLite" : "Maintenance records · SQLite"}</div></div>
    </aside>
    <main className="main">
      <header className="mb-7 flex flex-wrap items-center justify-between gap-4"><div><div className="eyebrow mb-1">{es ? "TÉCNICO PRO / OPERACIONES / MANTENIMIENTO" : "TÉCNICO PRO / OPERATIONS / MAINTENANCE"}</div><h1 className="text-[23px] font-semibold tracking-tight">{es ? "Historial de mantenimiento" : "Maintenance history"}</h1><p className="mt-1 text-[11px] text-slate-500">{es ? "Registros de mantenimiento preventivo y correctivo vinculados a activos TI." : "Preventive and corrective maintenance records linked to IT assets."}</p></div><div className="flex gap-2"><button className="action flex items-center gap-2" onClick={() => void load()}><RefreshCw size={13}/>{es ? "Actualizar" : "Refresh"}</button><button className="primary flex items-center gap-2" onClick={() => setShowForm((value) => !value)}><Plus size={14}/>{es ? "Registrar mantenimiento" : "Register maintenance"}</button></div></header>
      <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-3"><div className="panel metric"><div className="eyebrow">{es ? "ACTIVOS REGISTRADOS" : "REGISTERED ASSETS"}</div><div className="mt-3 text-2xl font-semibold">{assets.length.toString().padStart(2, "0")}</div></div><div className="panel metric"><div className="eyebrow">{es ? "EVENTOS DE MANTENIMIENTO" : "MAINTENANCE EVENTS"}</div><div className="mt-3 text-2xl font-semibold">{records.length.toString().padStart(2, "0")}</div></div><div className="panel metric"><div className="eyebrow">{es ? "PRÓXIMAS REVISIONES" : "UPCOMING REVIEWS"}</div><div className="mt-3 text-2xl font-semibold">{records.filter((item) => item.nextDueAt && new Date(item.nextDueAt) >= new Date()).length.toString().padStart(2, "0")}</div></div></div>
      {notice && <div className="mb-4 rounded-xl border border-emerald-400/20 bg-emerald-400/[.06] px-4 py-3 text-[11px] text-emerald-100">{notice}</div>}
      {error && <div className="mb-4 rounded-xl border border-rose-400/20 bg-rose-400/[.06] px-4 py-3 text-[11px] text-rose-200">{error}</div>}
      {showForm && <section className="panel mb-5 p-5"><div className="mb-4"><div className="eyebrow">{es ? "REGISTRO DE SERVICIO DEL ACTIVO" : "ASSET SERVICE LOG"}</div><h2 className="mt-1 text-[15px] font-semibold">{es ? "Nuevo registro de mantenimiento" : "New maintenance record"}</h2></div><form onSubmit={submit} className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <label className="text-[10px] text-slate-400 md:col-span-2">{es ? "Activo TI" : "IT asset"}<select required value={form.assetId} onChange={(event) => setForm({ ...form, assetId: event.target.value })} className={inputClass}><option value="">{es ? "Selecciona un activo" : "Select an asset"}</option>{assets.map((asset) => <option key={asset.id} value={asset.id}>{asset.assetTag} · {asset.name}</option>)}</select></label>
        <label className="text-[10px] text-slate-400 md:col-span-2">{es ? "Título del mantenimiento" : "Maintenance title"}<input required minLength={3} maxLength={140} value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} className={inputClass} placeholder={es ? "p. ej., limpieza preventiva e inspección térmica" : "e.g. Preventive cleaning and thermal inspection"}/></label>
        <label className="text-[10px] text-slate-400 md:col-span-2">{es ? "Trabajo realizado" : "Work performed"}<textarea required minLength={5} maxLength={3000} rows={3} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} className={inputClass} placeholder={es ? "Describe diagnósticos, repuestos, hallazgos y trabajos realizados." : "Describe diagnostics, parts, findings and work completed."}/></label>
        <label className="text-[10px] text-slate-400">{es ? "Realizado el" : "Performed on"}<input required type="date" value={form.performedAt} onChange={(event) => setForm({ ...form, performedAt: event.target.value })} className={inputClass}/></label>
        <label className="text-[10px] text-slate-400">{es ? "Próximo mantenimiento" : "Next maintenance due"}<input type="date" value={form.nextDueAt} onChange={(event) => setForm({ ...form, nextDueAt: event.target.value })} className={inputClass}/></label>
        <label className="text-[10px] text-slate-400">{es ? "Técnico / proveedor" : "Technician / provider"}<input maxLength={120} value={form.performedBy} onChange={(event) => setForm({ ...form, performedBy: event.target.value })} className={inputClass} placeholder={es ? "Nombre del técnico" : "Technician name"}/></label>
        <label className="text-[10px] text-slate-400">{es ? "Costo (COP, opcional)" : "Cost (COP, optional)"}<input type="number" min="0" step="0.01" value={form.cost} onChange={(event) => setForm({ ...form, cost: event.target.value })} className={inputClass} placeholder="0.00"/></label>
        <div className="flex justify-end gap-2 md:col-span-2"><button type="button" className="action" onClick={() => setShowForm(false)}>{es ? "Cancelar" : "Cancel"}</button><button disabled={saving || assets.length === 0} className="primary flex items-center gap-2 disabled:opacity-50">{saving ? <Loader2 size={13} className="animate-spin"/> : <ClipboardCheck size={13}/>}{es ? "Guardar registro" : "Save record"}</button></div>
      </form></section>}
      <section className="panel p-4 sm:p-5"><div className="mb-4 flex flex-wrap items-center justify-between gap-3"><div><div className="eyebrow">{es ? "HISTORIAL DE MANTENIMIENTO" : "MAINTENANCE LEDGER"}</div><h2 className="mt-1 text-[14px] font-semibold">{es ? "Historial de servicio" : "Service history"} <span className="ml-1 text-[10px] font-normal text-slate-500">({filtered.length})</span></h2></div><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={es ? "Buscar activo o trabajo..." : "Search asset or work..."} className="w-56 rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-[10px] text-white outline-none focus:border-rose-300/50"/></div>
      {loading ? <div className="flex justify-center gap-2 py-14 text-[11px] text-slate-400"><Loader2 size={15} className="animate-spin"/>{es ? "Cargando historial de mantenimiento..." : "Loading maintenance history..."}</div> : filtered.length === 0 ? <div className="py-14 text-center"><CalendarClock size={25} className="mx-auto text-slate-600"/><p className="mt-3 text-[12px] font-medium">{es ? "Aún no hay registros de mantenimiento" : "No maintenance records yet"}</p><p className="mt-1 text-[10px] text-slate-500">{es ? "Registra trabajos preventivos o correctivos para iniciar el historial del activo." : "Register preventive or corrective work to start the asset history."}</p></div> : <div className="space-y-3">{filtered.map((item) => <article key={item.id} className="rounded-xl border border-white/[.07] bg-white/[.018] p-4"><div className="flex flex-wrap items-start justify-between gap-3"><div><div className="flex flex-wrap items-center gap-2"><span className="text-[9px] font-semibold tracking-wide text-rose-200">{item.asset.assetTag}</span><span className="rounded-md border border-sky-400/20 bg-sky-400/10 px-2 py-0.5 text-[9px] text-sky-200">{item.asset.category}</span></div><h3 className="mt-2 text-[12px] font-semibold">{item.title}</h3><p className="mt-1 text-[10px] text-slate-500">{item.asset.name}{item.asset.customer ? " · " + item.asset.customer.name : ""}</p></div><div className="text-right text-[9px] text-slate-500"><div>{es ? "Realizado" : "Performed"} {dateLabel(item.performedAt, locale)}</div>{item.nextDueAt && <div className="mt-1 text-emerald-300">{es ? "Próximo vencimiento" : "Next due"} {dateLabel(item.nextDueAt, locale)}</div>}</div></div><p className="mt-3 whitespace-pre-wrap text-[10px] leading-5 text-slate-300">{item.description}</p><div className="mt-3 flex flex-wrap gap-4 border-t border-white/[.06] pt-3 text-[9px] text-slate-500"><span>{es ? "Técnico" : "Technician"}: {item.performedBy || (es ? "No especificado" : "Not specified")}</span>{item.cost !== null && <span>{es ? "Costo" : "Cost"}: {new Intl.NumberFormat(locale === "es" ? "es-CO" : "en-US", { style: "currency", currency: "COP", maximumFractionDigits: 0 }).format(item.cost)}</span>}</div></article>)}</div>}
      </section>
      <footer className="mt-6 flex justify-between border-t border-white/[.06] pt-4 text-[9px] text-slate-600"><span>© 2026 RTO Studio · Técnico Pro</span><span>{es ? "Mantenimiento 1.5 · SQLite local" : "Maintenance 1.5 · Local SQLite"}</span></footer>
    </main>
  </div>;
}
