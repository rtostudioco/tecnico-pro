"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useLocale } from "./locale-provider";
import { ArrowLeft, Check, KeyRound, LoaderCircle, Plus, RefreshCw, ShieldCheck, UserRound, UserX, Users } from "lucide-react";

type Role = "ADMIN" | "TECHNICIAN";
type UserRecord = { id: string; name: string; email: string; role: Role; active: boolean; createdAt: string; passwordUpdatedAt: string | null; _count: { assignedTickets: number; sessions: number } };

const field = "mt-1.5 w-full rounded-xl border border-white/10 bg-black/20 px-3 py-2.5 text-[11px] text-white outline-none focus:border-emerald-300/40";
const roleName = (role: Role, es: boolean) => role === "ADMIN" ? (es ? "Administrador" : "Administrator") : (es ? "Técnico" : "Technician");

export default function UserManager() {
  const { locale } = useLocale();
  const es = locale === "es";
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [currentUserId, setCurrentUserId] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [resetId, setResetId] = useState("");
  const [resetPassword, setResetPassword] = useState("");
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [form, setForm] = useState({ name: "", email: "", role: "TECHNICIAN" as Role, password: "" });

  async function load() {
    setLoading(true); setError("");
    try {
      const response = await fetch("/api/users", { cache: "no-store" });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(response.status === 403 ? (es ? "Solo los administradores pueden gestionar usuarios." : "Only administrators can manage users.") : payload.message ?? (es ? "No fue posible cargar los usuarios." : "Could not load users."));
      setUsers(payload.users ?? []); setCurrentUserId(payload.currentUserId ?? "");
    } catch (cause) { setError(cause instanceof Error ? cause.message : (es ? "Error de conexión." : "Connection error.")); }
    finally { setLoading(false); }
  }
  useEffect(() => { void load(); }, []);

  const filtered = useMemo(() => users.filter((user) => [user.name, user.email, user.role].join(" ").toLowerCase().includes(query.toLowerCase())), [users, query]);

  async function createUser(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/users", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.message ?? payload.error ?? (es ? "No fue posible crear el usuario." : "Could not create the user."));
      setForm({ name: "", email: "", role: "TECHNICIAN", password: "" }); setShowCreate(false);
      setNotice(es ? "Cuenta creada correctamente. Entrega la contraseña inicial por un canal seguro." : "Account created. Share the temporary password through a secure channel.");
      await load();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Error al crear la cuenta."); }
    finally { setSaving(false); }
  }

  async function updateUser(id: string, changes: { active?: boolean; role?: Role; password?: string }) {
    setError(""); setNotice("");
    const response = await fetch("/api/users", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, ...changes }) });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(payload.message ?? payload.error ?? (es ? "No fue posible actualizar la cuenta." : "Could not update the account."));
    if (id === currentUserId && changes.password) {
      await fetch("/api/auth/logout", { method: "POST" });
      window.location.assign("/login");
      return;
    }
    setNotice(changes.password ? (es ? "Contraseña restablecida. Se revocaron las sesiones anteriores." : "Password reset. Previous sessions were revoked.") : (es ? "Cuenta actualizada." : "Account updated."));
    setResetId(""); setResetPassword("");
    await load();
  }

  return <main className="min-h-screen bg-[#0b0e13] px-4 py-8 text-white sm:px-8"><div className="mx-auto max-w-5xl">
    <header className="mb-8 flex flex-wrap items-end justify-between gap-4"><div><Link href="/" className="mb-4 inline-flex items-center gap-2 text-[10px] text-slate-500 hover:text-white"><ArrowLeft size={13}/>{es ? "Centro de operaciones" : "Command Center"}</Link><div className="flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-xl border border-emerald-300/20 bg-emerald-300/[.07] text-emerald-200"><Users size={19}/></div><div><div className="text-[9px] tracking-[.2em] text-emerald-300">SECURITY / IDENTITY</div><h1 className="mt-1 text-[23px] font-semibold tracking-tight">{es ? "Gestión de usuarios" : "User management"}</h1></div></div><p className="mt-3 text-[11px] text-slate-500">{es ? "Crea cuentas, asigna roles y revoca accesos cuando sea necesario." : "Provision accounts, assign roles and revoke access when needed."}</p></div><div className="flex gap-2"><button onClick={()=>void load()} className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[.04] px-3 py-2.5 text-[10px] text-slate-300 hover:bg-white/[.08]"><RefreshCw size={13}/>{es ? "Actualizar" : "Refresh"}</button><button onClick={()=>setShowCreate((value)=>!value)} className="flex items-center gap-2 rounded-xl bg-emerald-300 px-3 py-2.5 text-[10px] font-semibold text-[#07130f] hover:bg-emerald-200"><Plus size={14}/>{es ? "Nueva cuenta" : "New account"}</button></div></header>
    <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-3"><div className="rounded-2xl border border-white/[.07] bg-white/[.025] p-4"><div className="text-[9px] tracking-widest text-slate-500">{es ? "CUENTAS TOTALES" : "TOTAL ACCOUNTS"}</div><div className="mt-2 text-2xl font-semibold">{users.length.toString().padStart(2,"0")}</div></div><div className="rounded-2xl border border-white/[.07] bg-white/[.025] p-4"><div className="text-[9px] tracking-widest text-slate-500">{es ? "USUARIOS ACTIVOS" : "ACTIVE USERS"}</div><div className="mt-2 text-2xl font-semibold">{users.filter((user)=>user.active).length.toString().padStart(2,"0")}</div></div><div className="rounded-2xl border border-white/[.07] bg-white/[.025] p-4"><div className="text-[9px] tracking-widest text-slate-500">{es ? "ADMINISTRADORES" : "ADMINISTRATORS"}</div><div className="mt-2 text-2xl font-semibold">{users.filter((user)=>user.active&&user.role==="ADMIN").length.toString().padStart(2,"0")}</div></div></div>
    {notice&&<div className="mb-4 rounded-xl border border-emerald-400/20 bg-emerald-400/[.06] px-4 py-3 text-[10px] text-emerald-100">{notice}</div>}
    {error&&<div role="alert" className="mb-4 rounded-xl border border-rose-400/20 bg-rose-400/[.06] px-4 py-3 text-[10px] text-rose-200">{error}</div>}
    {showCreate&&<section className="mb-5 rounded-2xl border border-white/[.08] bg-[#11151c] p-5"><div className="mb-4"><div className="text-[9px] tracking-[.2em] text-emerald-300">{es ? "GESTIÓN DE CUENTAS" : "ACCOUNT PROVISIONING"}</div><h2 className="mt-1 text-[14px] font-semibold">{es ? "Crear usuario del espacio de trabajo" : "Create workspace user"}</h2></div><form onSubmit={createUser} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <label className="text-[9px] text-slate-400">{es ? "NOMBRE COMPLETO" : "FULL NAME"}<input required minLength={2} maxLength={120} value={form.name} onChange={(event)=>setForm({...form,name:event.target.value})} className={field} placeholder={es ? "Nombre completo" : "Full name"}/></label>
      <label className="text-[9px] text-slate-400">{es ? "CORREO ELECTRÓNICO" : "EMAIL ADDRESS"}<input required type="email" maxLength={160} value={form.email} onChange={(event)=>setForm({...form,email:event.target.value})} className={field} placeholder="user@company.com"/></label>
      <label className="text-[9px] text-slate-400">{es ? "ROL" : "ROLE"}<select value={form.role} onChange={(event)=>setForm({...form,role:event.target.value as Role})} className={field}><option value="TECHNICIAN">{es ? "Técnico" : "Technician"}</option><option value="ADMIN">{es ? "Administrador" : "Administrator"}</option></select></label>
      <label className="text-[9px] text-slate-400">{es ? "CONTRASEÑA TEMPORAL" : "TEMPORARY PASSWORD"}<input required type="password" minLength={12} maxLength={128} autoComplete="new-password" value={form.password} onChange={(event)=>setForm({...form,password:event.target.value})} className={field} placeholder={es ? "12+ caracteres, mayúscula/minúscula, número y símbolo" : "12+ characters, upper/lower, number, symbol"}/></label>
      <div className="flex items-center justify-between gap-3 sm:col-span-2"><p className="text-[9px] leading-4 text-slate-600">{es ? "Entrega las credenciales iniciales por un canal seguro independiente. Los usuarios podrán cambiar su contraseña después de iniciar sesión." : "Deliver initial credentials through a separate secure channel. Users can change their password from the identity control after signing in."}</p><button disabled={saving} className="flex shrink-0 items-center gap-2 rounded-xl bg-emerald-300 px-4 py-2.5 text-[10px] font-semibold text-[#07130f] disabled:opacity-50">{saving?<LoaderCircle size={13} className="animate-spin"/>:<Check size={13}/>}{es ? "Crear usuario" : "Create user"}</button></div>
    </form></section>}
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><div className="flex items-center gap-2 text-[11px] font-medium"><UserRound size={14} className="text-emerald-300"/>{es ? "Cuentas del espacio de trabajo" : "Workspace accounts"} <span className="text-slate-600">/ {filtered.length}</span></div><input value={query} onChange={(event)=>setQuery(event.target.value)} placeholder={es ? "Buscar usuarios..." : "Search users..."} className="w-full max-w-xs rounded-xl border border-white/10 bg-black/20 px-3 py-2.5 text-[10px] text-white outline-none focus:border-emerald-300/40"/></div>
    <section className="overflow-hidden rounded-2xl border border-white/[.07] bg-[#11151c]">{loading?<div className="flex justify-center gap-2 py-16 text-[11px] text-slate-500"><LoaderCircle size={15} className="animate-spin"/>{es ? "Cargando usuarios..." : "Loading users..."}</div>:filtered.length===0?<div className="py-16 text-center text-[11px] text-slate-500">{es ? "No se encontraron usuarios." : "No users found."}</div>:<div className="divide-y divide-white/[.06]">{filtered.map((user)=><article key={user.id} className="px-4 py-4 sm:px-5"><div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"><div className="flex min-w-0 items-center gap-3"><div className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-white/10 bg-white/[.04] text-slate-300"><UserRound size={15}/></div><div className="min-w-0"><div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">{user.name}{user.id===currentUserId&&<span className="rounded bg-emerald-300/10 px-1.5 py-0.5 text-[8px] text-emerald-200">{es ? "TÚ" : "YOU"}</span>}</div><div className="mt-1 truncate text-[9px] text-slate-500">{user.email}</div><div className="mt-1 text-[8px] text-slate-600">{user._count.assignedTickets} {es ? "tickets asignados" : "assigned tickets"} · {user._count.sessions} {es ? "sesiones" : "sessions"}</div></div></div><div className="flex flex-wrap items-center gap-2"><span className={user.active?"rounded-md border border-emerald-300/20 bg-emerald-300/[.06] px-2 py-1 text-[8px] text-emerald-200":"rounded-md border border-slate-500/20 bg-slate-500/[.06] px-2 py-1 text-[8px] text-slate-400"}>{user.active ? (es ? "ACTIVO" : "ACTIVE") : (es ? "DESACTIVADO" : "DISABLED")}</span><select aria-label={es ? `Rol de ${user.name}` : `Role for ${user.name}`} value={user.role} onChange={async(event)=>{try{await updateUser(user.id,{role:event.target.value as Role});}catch(cause){setError(cause instanceof Error?cause.message:(es ? "No se pudo actualizar el rol." : "Role update failed."));}}} className="rounded-lg border border-white/10 bg-[#171b23] px-2 py-2 text-[9px] text-slate-300"><option value="TECHNICIAN">{es ? "Técnico" : "Technician"}</option><option value="ADMIN">{es ? "Administrador" : "Administrator"}</option></select><button disabled={user.id===currentUserId} onClick={async()=>{try{await updateUser(user.id,{active:!user.active});}catch(cause){setError(cause instanceof Error?cause.message:(es ? "No se pudo actualizar la cuenta." : "Account update failed."));}}} className="rounded-lg border border-white/10 px-3 py-2 text-[9px] text-slate-300 hover:bg-white/[.06] disabled:cursor-not-allowed disabled:opacity-30">{user.active ? (es ? "Desactivar" : "Deactivate") : (es ? "Activar" : "Activate")}</button><button onClick={()=>{setResetId(resetId===user.id?"":user.id);setResetPassword("");}} className="flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-2 text-[9px] text-slate-300 hover:bg-white/[.06]"><KeyRound size={12}/>{es ? "Restablecer contraseña" : "Reset password"}</button></div></div>
      {resetId===user.id&&<form onSubmit={async(event)=>{event.preventDefault();try{await updateUser(user.id,{password:resetPassword});}catch(cause){setError(cause instanceof Error?cause.message:(es ? "No se pudo restablecer la contraseña." : "Password reset failed."));}}} className="mt-4 flex flex-col gap-2 rounded-xl border border-white/[.06] bg-black/20 p-3 sm:flex-row"><input required type="password" minLength={12} maxLength={128} autoComplete="new-password" value={resetPassword} onChange={(event)=>setResetPassword(event.target.value)} className="min-w-0 flex-1 rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-[10px] text-white outline-none focus:border-emerald-300/40" placeholder={es ? "Nueva contraseña segura (12+ caracteres)" : "New strong password (12+ characters)"}/><button className="rounded-lg bg-emerald-300 px-3 py-2 text-[9px] font-semibold text-[#07130f]">{es ? "Establecer nueva contraseña" : "Set new password"}</button></form>}
    </article>)}</div>}</section>
    <div className="mt-5 flex flex-wrap items-center justify-between gap-3 text-[9px] text-slate-600"><span>{es ? "CONTROL DE ADMINISTRACIÓN · LAS CONTRASEÑAS NUNCA SE MUESTRAN" : "ADMINISTRATOR CONTROL · PASSWORDS NEVER DISPLAYED"}</span><Link href="/audit" className="inline-flex items-center gap-2 text-slate-400 hover:text-white"><ShieldCheck size={12}/>{es ? "Ver auditoría de seguridad" : "View security audit"}</Link></div>
  </div></main>;
}
