"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useLocale } from "./locale-provider";
import { ArrowLeft, Building2, Check, Laptop, Loader2, Plus, RefreshCw, Search, ShieldCheck, X } from "lucide-react";

type Customer = { id: string; name: string; company: string | null; email: string | null; phone: string | null; active: boolean; _count?: { tickets: number; assets: number } };
type Asset = { id: string; name: string; assetTag: string; category: string; manufacturer: string | null; model: string | null; serialNumber: string | null; status: string; customerId: string | null; customer: { id: string; name: string; company: string | null } | null; _count?: { tickets: number } };

export default function RegistryManager({ mode }: { mode: "customers" | "assets" }) {
  const { locale } = useLocale();
  const es = locale === "es";
  const isCustomers = mode === "customers";
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [query, setQuery] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [customerForm, setCustomerForm] = useState({ name: "", company: "", email: "", phone: "" });
  const [assetForm, setAssetForm] = useState({ name: "", assetTag: "", category: "Workstation", manufacturer: "", model: "", serialNumber: "", customerId: "" });

  async function load() {
    setLoading(true); setError("");
    try {
      const [customerResponse, assetResponse] = await Promise.all([
        fetch("/api/customers", { cache: "no-store" }),
        fetch("/api/assets", { cache: "no-store" }),
      ]);
      if (!customerResponse.ok || !assetResponse.ok) throw new Error((es ? "No fue posible cargar el registro." : "Could not load the registry."));
      const [customerPayload, assetPayload] = await Promise.all([customerResponse.json(), assetResponse.json()]);
      setCustomers(customerPayload.customers ?? []);
      setAssets(assetPayload.assets ?? []);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : (es ? "Error de conexión." : "Connection error."));
    } finally { setLoading(false); }
  }

  useEffect(() => { void load(); }, []);

  const filteredCustomers = useMemo(() => customers.filter((item) =>
    [item.name, item.company ?? "", item.email ?? "", item.phone ?? ""].join(" ").toLowerCase().includes(query.toLowerCase())
  ), [customers, query]);
  const filteredAssets = useMemo(() => assets.filter((item) =>
    [item.name, item.assetTag, item.category, item.manufacturer ?? "", item.model ?? "", item.customer?.name ?? ""].join(" ").toLowerCase().includes(query.toLowerCase())
  ), [assets, query]);

  function resetForm() {
    setEditingId(null); setShowForm(false);
    setCustomerForm({ name: "", company: "", email: "", phone: "" });
    setAssetForm({ name: "", assetTag: "", category: "Workstation", manufacturer: "", model: "", serialNumber: "", customerId: "" });
  }

  function editCustomer(item: Customer) {
    setEditingId(item.id); setCustomerForm({ name: item.name, company: item.company ?? "", email: item.email ?? "", phone: item.phone ?? "" }); setShowForm(true);
  }
  function editAsset(item: Asset) {
    setEditingId(item.id); setAssetForm({ name: item.name, assetTag: item.assetTag, category: item.category, manufacturer: item.manufacturer ?? "", model: item.model ?? "", serialNumber: item.serialNumber ?? "", customerId: item.customerId ?? "" }); setShowForm(true);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setError(""); setNotice("");
    try {
      const payload = isCustomers
        ? { ...customerForm, ...(editingId ? { id: editingId } : {}) }
        : { ...assetForm, customerId: assetForm.customerId || null, ...(editingId ? { id: editingId } : {}) };
      const response = await fetch(isCustomers ? "/api/customers" : "/api/assets", {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.message ?? result.error ?? (es ? "No fue posible guardar el registro." : "Could not save the registry record."));
      resetForm(); setNotice(isCustomers ? (es ? "Cliente guardado correctamente." : "Customer saved successfully.") : (es ? "Activo registrado correctamente." : "Asset registered successfully.")); await load();
    } catch (cause) { setError(cause instanceof Error ? cause.message : (es ? "Error al guardar." : "Save failed.")); }
    finally { setSaving(false); }
  }

  async function toggleCustomer(item: Customer) {
    setSaving(true); setError("");
    try {
      const response = await fetch("/api/customers", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: item.id, name: item.name, active: !item.active }) });
      if (!response.ok) throw new Error((es ? "No fue posible cambiar el estado del cliente." : "Could not update the customer status."));
      setNotice(item.active ? (es ? "Cliente desactivado; su historial se conserva." : "Customer deactivated; its history is preserved.") : (es ? "Cliente reactivado." : "Customer reactivated.")); await load();
    } catch (cause) { setError(cause instanceof Error ? cause.message : (es ? "Error al actualizar." : "Update failed.")); }
    finally { setSaving(false); }
  }

  async function setAssetStatus(item: Asset, status: string) {
    setSaving(true); setError("");
    try {
      const response = await fetch("/api/assets", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: item.id, name: item.name, assetTag: item.assetTag, category: item.category, status }) });
      if (!response.ok) throw new Error((es ? "No fue posible actualizar el estado del activo." : "Could not update the asset status."));
      setNotice(es ? "Estado del activo actualizado." : "Asset status updated."); await load();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Error al actualizar."); }
    finally { setSaving(false); }
  }

  return <div className="shell">
    <aside className="sidebar">
      <div className="brand mb-8 flex items-center gap-3 px-2"><div className="brandmark">{isCustomers ? <Building2 size={19}/> : <Laptop size={19}/>}</div><div className="brandcopy"><div className="text-[13px] font-bold tracking-[.13em]">TÉCNICO<span className="text-rose-300">PRO</span></div><div className="mt-0.5 text-[9px] tracking-[.19em] text-slate-500">RTO STUDIO · IT INTELLIGENCE</div></div></div>
      <nav className="flex-1"><div className="navlabel">WORKSPACE</div><Link href="/" className="navitem"><ArrowLeft size={16}/><span>{es ? "Centro de operaciones" : "Command Center"}</span></Link><Link href="/service-desk" className="navitem"><ShieldCheck size={16}/><span>{es ? "Mesa de servicio" : "Service Desk"}</span></Link><Link href="/assets" className={"navitem "+(!isCustomers ? "active" : "")}><Laptop size={16}/><span>{es ? "Activos TI" : "IT Assets"}</span></Link><Link href="/customers" className={"navitem "+(isCustomers ? "active" : "")}><Building2 size={16}/><span>{es ? "Clientes" : "Customers"}</span></Link></nav>
      <div className="sidefoot mt-auto rounded-xl border border-white/[.07] bg-white/[.025] p-3"><div className="flex items-center gap-2 text-[10px]"><span className="dot"/>{es ? "Espacio de trabajo local" : "Local workspace"}</div><div className="mt-2 text-[9px] text-slate-500">{es ? "Registro 1.3 · SQLite" : "Registry 1.3 · SQLite"}</div></div>
    </aside>
    <main className="main">
      <header className="mb-7 flex flex-wrap items-center justify-between gap-4"><div><div className="eyebrow mb-1">{es ? "TÉCNICO PRO / ESPACIO DE TRABAJO / REGISTRO" : "TÉCNICO PRO / WORKSPACE / REGISTRY"}</div><h1 className="text-[23px] font-semibold tracking-tight">{isCustomers ? (es ? "Clientes" : "Customers") : (es ? "Activos TI" : "IT Assets")}</h1><p className="mt-1 text-[11px] text-slate-500">{isCustomers ? (es ? "Directorio de clientes y organizaciones atendidas." : "Directory of customers and supported organizations.") : (es ? "Inventario de equipos, identificación y asignación a clientes." : "Equipment inventory, identification and customer assignment.")}</p></div><div className="flex items-center gap-2"><button className="action flex items-center gap-2" onClick={() => void load()}><RefreshCw size={13}/>{es ? "Actualizar" : "Refresh"}</button><button className="primary flex items-center gap-2" onClick={() => { resetForm(); setShowForm(true); }}><Plus size={13}/>{isCustomers ? (es ? "Nuevo cliente" : "New customer") : (es ? "Registrar activo" : "Register asset")}</button></div></header>
      <div className="mb-5 flex flex-wrap items-center gap-2 rounded-xl border border-emerald-400/15 bg-emerald-400/[.045] px-4 py-3 text-[10px] text-emerald-100"><Check size={14} className="text-emerald-300"/>{es ? "Persistencia local activa · SQLite · Registro 1.3" : "Local persistence active · SQLite · Registry 1.3"}<span className="ml-auto text-[9px] text-emerald-300/70">{isCustomers ? (es ? customers.length+" clientes" : customers.length+" customers") : (es ? assets.length+" activos" : assets.length+" assets")}</span></div>
      {notice && <div className="mb-4 flex items-center justify-between rounded-xl border border-emerald-400/20 bg-emerald-400/[.06] px-4 py-3 text-[11px] text-emerald-100">{notice}<button onClick={() => setNotice("")}><X size={13}/></button></div>}
      {error && <div className="mb-4 rounded-xl border border-rose-400/20 bg-rose-400/[.06] px-4 py-3 text-[11px] text-rose-200">{error}</div>}
      {showForm && <section className="panel mb-5 p-5"><div className="mb-4 flex items-center justify-between"><div><div className="eyebrow">{es ? (editingId ? "ACTUALIZAR REGISTRO" : "NUEVO REGISTRO") : (editingId ? "UPDATE RECORD" : "NEW RECORD")}</div><h2 className="mt-1 text-[14px] font-semibold">{isCustomers ? (editingId ? (es ? "Editar cliente" : "Edit customer") : (es ? "Registrar cliente" : "Create customer")) : (editingId ? (es ? "Editar activo" : "Edit asset") : (es ? "Registrar equipo" : "Register asset"))}</h2></div><button className="action grid h-8 w-8 place-items-center p-0" onClick={resetForm}><X size={14}/></button></div>
        <form onSubmit={submit} className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {isCustomers ? <>
            <label className="text-[10px] text-slate-400">{es ? "Nombre del contacto / cliente" : "Contact / customer name"}<input required minLength={2} maxLength={120} value={customerForm.name} onChange={e => setCustomerForm({...customerForm,name:e.target.value})} className="mt-1.5 w-full rounded-xl border border-white/10 bg-black/20 px-3 py-2.5 text-[12px] text-white outline-none"/></label>
            <label className="text-[10px] text-slate-400">{es ? "Empresa" : "Company"}<input maxLength={160} value={customerForm.company} onChange={e => setCustomerForm({...customerForm,company:e.target.value})} className="mt-1.5 w-full rounded-xl border border-white/10 bg-black/20 px-3 py-2.5 text-[12px] text-white outline-none"/></label>
            <label className="text-[10px] text-slate-400">{es ? "Correo electrónico" : "Email address"}<input type="email" value={customerForm.email} onChange={e => setCustomerForm({...customerForm,email:e.target.value})} className="mt-1.5 w-full rounded-xl border border-white/10 bg-black/20 px-3 py-2.5 text-[12px] text-white outline-none"/></label>
            <label className="text-[10px] text-slate-400">{es ? "Teléfono" : "Phone"}<input maxLength={40} value={customerForm.phone} onChange={e => setCustomerForm({...customerForm,phone:e.target.value})} className="mt-1.5 w-full rounded-xl border border-white/10 bg-black/20 px-3 py-2.5 text-[12px] text-white outline-none"/></label>
          </> : <>
            <label className="text-[10px] text-slate-400">{es ? "Nombre del equipo" : "Asset name"}<input required minLength={2} value={assetForm.name} onChange={e => setAssetForm({...assetForm,name:e.target.value})} placeholder={es ? "Ej. Laptop recepción" : "e.g. Reception laptop"} className="mt-1.5 w-full rounded-xl border border-white/10 bg-black/20 px-3 py-2.5 text-[12px] text-white outline-none"/></label>
            <label className="text-[10px] text-slate-400">{es ? "Código de activo" : "Asset tag"}<input required value={assetForm.assetTag} onChange={e => setAssetForm({...assetForm,assetTag:e.target.value})} placeholder="RTO-IT-0001" className="mt-1.5 w-full rounded-xl border border-white/10 bg-black/20 px-3 py-2.5 text-[12px] text-white outline-none"/></label>
            <label className="text-[10px] text-slate-400">{es ? "Categoría" : "Category"}<select value={assetForm.category} onChange={e => setAssetForm({...assetForm,category:e.target.value})} className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#171a20] px-3 py-2.5 text-[12px] text-white"><option>{es ? "Estación de trabajo" : "Workstation"}</option><option>Laptop</option><option>{es ? "Servidor" : "Server"}</option><option>{es ? "Red" : "Network"}</option><option>{es ? "Impresora" : "Printer"}</option><option>{es ? "Móvil" : "Mobile"}</option><option>{es ? "Otro" : "Other"}</option></select></label>
            <label className="text-[10px] text-slate-400">{es ? "Cliente asignado" : "Assigned customer"}<select value={assetForm.customerId} onChange={e => setAssetForm({...assetForm,customerId:e.target.value})} className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#171a20] px-3 py-2.5 text-[12px] text-white"><option value="">{es ? "Sin asignar" : "Unassigned"}</option>{customers.filter(c=>c.active).map(c=><option key={c.id} value={c.id}>{c.name}{c.company ? " · "+c.company : ""}</option>)}</select></label>
            <label className="text-[10px] text-slate-400">{es ? "Fabricante" : "Manufacturer"}<input value={assetForm.manufacturer} onChange={e => setAssetForm({...assetForm,manufacturer:e.target.value})} className="mt-1.5 w-full rounded-xl border border-white/10 bg-black/20 px-3 py-2.5 text-[12px] text-white outline-none"/></label>
            <label className="text-[10px] text-slate-400">{es ? "Modelo" : "Model"}<input value={assetForm.model} onChange={e => setAssetForm({...assetForm,model:e.target.value})} className="mt-1.5 w-full rounded-xl border border-white/10 bg-black/20 px-3 py-2.5 text-[12px] text-white outline-none"/></label>
            <label className="text-[10px] text-slate-400 md:col-span-2">{es ? "Número de serie" : "Serial number"}<input value={assetForm.serialNumber} onChange={e => setAssetForm({...assetForm,serialNumber:e.target.value})} className="mt-1.5 w-full rounded-xl border border-white/10 bg-black/20 px-3 py-2.5 text-[12px] text-white outline-none"/></label>
          </>}
          <div className="flex justify-end gap-2 md:col-span-2"><button type="button" className="action" onClick={resetForm}>{es ? "Cancelar" : "Cancel"}</button><button disabled={saving} className="primary flex items-center gap-2 disabled:opacity-50">{saving ? <Loader2 size={13} className="animate-spin"/> : <Check size={13}/>}{es ? "Guardar" : "Save"}</button></div>
        </form>
      </section>}
      <section className="panel p-4 sm:p-5"><div className="mb-4 flex flex-wrap items-center justify-between gap-3"><div><div className="eyebrow">{isCustomers ? (es ? "DIRECTORIO DE CLIENTES" : "CUSTOMER DIRECTORY") : (es ? "REGISTRO DE ACTIVOS" : "ASSET REGISTER")}</div><h2 className="mt-1 text-[14px] font-semibold">{isCustomers ? (es ? "Directorio de clientes" : "Customer directory") : (es ? "Inventario de activos" : "Asset inventory")}</h2></div><label className="relative"><Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder={es ? "Buscar..." : "Search..."} className="w-52 rounded-lg border border-white/10 bg-black/20 py-2 pl-8 pr-3 text-[10px] text-white outline-none"/></label></div>
        {loading ? <div className="flex justify-center gap-2 py-14 text-[11px] text-slate-400"><Loader2 size={15} className="animate-spin"/>{es ? "Cargando registro..." : "Loading registry..."}</div>
        : isCustomers ? filteredCustomers.length === 0 ? <p className="py-14 text-center text-[11px] text-slate-500">{es ? "No hay clientes para mostrar. Registra el primero." : "No customers to display. Add the first one."}</p> : <div className="space-y-2">{filteredCustomers.map(item=><article key={item.id} className="rounded-xl border border-white/[.07] bg-white/[.018] p-4"><div className="flex flex-wrap items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-xl bg-white/[.045] text-slate-300"><Building2 size={17}/></div><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2 text-[12px] font-medium">{item.name}<span className={"rounded-md px-2 py-0.5 text-[9px] "+(item.active ? "bg-emerald-400/10 text-emerald-300" : "bg-white/10 text-slate-400")}>{item.active ? (es ? "Activo" : "Active") : (es ? "Inactivo" : "Inactive")}</span></div><div className="mt-1 text-[10px] text-slate-500">{item.company || (es ? "Sin empresa" : "No company")} · {item.email || (es ? "Sin correo" : "No email")} · {item.phone || (es ? "Sin teléfono" : "No phone")}</div><div className="mt-2 text-[9px] text-slate-400">{item._count?.assets ?? 0} {es ? "activos" : "assets"} · {item._count?.tickets ?? 0} {es ? "tickets" : "tickets"}</div></div><button className="action" onClick={()=>editCustomer(item)}>{es ? "Editar" : "Edit"}</button><button disabled={saving} className="action" onClick={()=>void toggleCustomer(item)}>{item.active ? (es ? "Desactivar" : "Deactivate") : (es ? "Reactivar" : "Reactivate")}</button></div></article>)}</div>
        : filteredAssets.length === 0 ? <p className="py-14 text-center text-[11px] text-slate-500">{es ? "No hay activos para mostrar. Registra el primero." : "No assets to display. Register the first one."}</p> : <div className="space-y-2">{filteredAssets.map(item=><article key={item.id} className="rounded-xl border border-white/[.07] bg-white/[.018] p-4"><div className="flex flex-wrap items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-xl bg-white/[.045] text-slate-300"><Laptop size={17}/></div><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2 text-[12px] font-medium">{item.name}<span className="text-[9px] text-rose-200">{item.assetTag}</span></div><div className="mt-1 text-[10px] text-slate-500">{item.category} · {[item.manufacturer,item.model].filter(Boolean).join(" ") || (es ? "Sin fabricante/modelo" : "No manufacturer/model")} · {item.customer?.name ?? (es ? "Sin cliente" : "No customer")}</div><div className="mt-2 text-[9px] text-slate-400">{es ? "Serie" : "Serial"}: {item.serialNumber || (es ? "No registrada" : "Not recorded")} · {item._count?.tickets ?? 0} {es ? "tickets asociados" : "linked tickets"}</div></div><select aria-label={es ? "Estado de "+item.assetTag : "Status for "+item.assetTag} disabled={saving} value={item.status} onChange={e=>void setAssetStatus(item,e.target.value)} className="rounded-lg border border-white/10 bg-[#171a20] px-2 py-2 text-[9px] text-slate-200"><option value="ACTIVE">{es ? "Activo" : "Active"}</option><option value="IN_REPAIR">{es ? "En reparación" : "In repair"}</option><option value="RETIRED">{es ? "Retirado" : "Retired"}</option></select><button className="action" onClick={()=>editAsset(item)}>{es ? "Editar" : "Edit"}</button></div></article>)}</div>}
      </section>
      <footer className="mt-6 flex flex-wrap justify-between gap-2 border-t border-white/[.06] pt-4 text-[9px] text-slate-600"><span>© 2026 RTO Studio · Técnico Pro</span><span>{isCustomers ? (es ? "Clientes 1.3 · SQLite local" : "Customers 1.3 · Local SQLite") : (es ? "Activos 1.3 · SQLite local" : "Assets 1.3 · Local SQLite")}</span></footer>
    </main>
  </div>;
}
