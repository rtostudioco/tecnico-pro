"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Check, KeyRound, LoaderCircle, Plus, RefreshCw, ShieldCheck, UserRound, UserX, Users } from "lucide-react";

type Role = "ADMIN" | "TECHNICIAN";
type UserRecord = { id: string; name: string; email: string; role: Role; active: boolean; createdAt: string; passwordUpdatedAt: string | null; _count: { assignedTickets: number; sessions: number } };

const field = "mt-1.5 w-full rounded-xl border border-white/10 bg-black/20 px-3 py-2.5 text-[11px] text-white outline-none focus:border-emerald-300/40";
const roleName = (role: Role) => role === "ADMIN" ? "Administrator" : "Technician";

export default function UserManager() {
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
      if (!response.ok) throw new Error(response.status === 403 ? "Solo los administradores pueden gestionar usuarios." : payload.message ?? "No fue posible cargar los usuarios.");
      setUsers(payload.users ?? []); setCurrentUserId(payload.currentUserId ?? "");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Error de conexión."); }
    finally { setLoading(false); }
  }
  useEffect(() => { void load(); }, []);

  const filtered = useMemo(() => users.filter((user) => [user.name, user.email, user.role].join(" ").toLowerCase().includes(query.toLowerCase())), [users, query]);

  async function createUser(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/users", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.message ?? payload.error ?? "No fue posible crear el usuario.");
      setForm({ name: "", email: "", role: "TECHNICIAN", password: "" }); setShowCreate(false);
      setNotice("Cuenta creada correctamente. Entrega la contraseña inicial por un canal seguro.");
      await load();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Error al crear la cuenta."); }
    finally { setSaving(false); }
  }

  async function updateUser(id: string, changes: { active?: boolean; role?: Role; password?: string }) {
    setError(""); setNotice("");
    const response = await fetch("/api/users", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, ...changes }) });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(payload.message ?? payload.error ?? "No fue posible actualizar la cuenta.");
    if (id === currentUserId && changes.password) {
      await fetch("/api/auth/logout", { method: "POST" });
      window.location.assign("/login");
      return;
    }
    setNotice(changes.password ? "Contraseña restablecida. Se revocaron las sesiones anteriores." : "Cuenta actualizada.");
    setResetId(""); setResetPassword("");
    await load();
  }

  return <main className="min-h-screen bg-[#0b0e13] px-4 py-8 text-white sm:px-8"><div className="mx-auto max-w-5xl">
    <header className="mb-8 flex flex-wrap items-end justify-between gap-4"><div><Link href="/" className="mb-4 inline-flex items-center gap-2 text-[10px] text-slate-500 hover:text-white"><ArrowLeft size={13}/>Command Center</Link><div className="flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-xl border border-emerald-300/20 bg-emerald-300/[.07] text-emerald-200"><Users size={19}/></div><div><div className="text-[9px] tracking-[.2em] text-emerald-300">SECURITY / IDENTITY</div><h1 className="mt-1 text-[23px] font-semibold tracking-tight">User management</h1></div></div><p className="mt-3 text-[11px] text-slate-500">Provision accounts, assign roles and revoke access when needed.</p></div><div className="flex gap-2"><button onClick={()=>void load()} className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[.04] px-3 py-2.5 text-[10px] text-slate-300 hover:bg-white/[.08]"><RefreshCw size={13}/>Refresh</button><button onClick={()=>setShowCreate((value)=>!value)} className="flex items-center gap-2 rounded-xl bg-emerald-300 px-3 py-2.5 text-[10px] font-semibold text-[#07130f] hover:bg-emerald-200"><Plus size={14}/>New account</button></div></header>
    <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-3"><div className="rounded-2xl border border-white/[.07] bg-white/[.025] p-4"><div className="text-[9px] tracking-widest text-slate-500">TOTAL ACCOUNTS</div><div className="mt-2 text-2xl font-semibold">{users.length.toString().padStart(2,"0")}</div></div><div className="rounded-2xl border border-white/[.07] bg-white/[.025] p-4"><div className="text-[9px] tracking-widest text-slate-500">ACTIVE USERS</div><div className="mt-2 text-2xl font-semibold">{users.filter((user)=>user.active).length.toString().padStart(2,"0")}</div></div><div className="rounded-2xl border border-white/[.07] bg-white/[.025] p-4"><div className="text-[9px] tracking-widest text-slate-500">ADMINISTRATORS</div><div className="mt-2 text-2xl font-semibold">{users.filter((user)=>user.active&&user.role==="ADMIN").length.toString().padStart(2,"0")}</div></div></div>
    {notice&&<div className="mb-4 rounded-xl border border-emerald-400/20 bg-emerald-400/[.06] px-4 py-3 text-[10px] text-emerald-100">{notice}</div>}
    {error&&<div role="alert" className="mb-4 rounded-xl border border-rose-400/20 bg-rose-400/[.06] px-4 py-3 text-[10px] text-rose-200">{error}</div>}
    {showCreate&&<section className="mb-5 rounded-2xl border border-white/[.08] bg-[#11151c] p-5"><div className="mb-4"><div className="text-[9px] tracking-[.2em] text-emerald-300">ACCOUNT PROVISIONING</div><h2 className="mt-1 text-[14px] font-semibold">Create workspace user</h2></div><form onSubmit={createUser} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <label className="text-[9px] text-slate-400">FULL NAME<input required minLength={2} maxLength={120} value={form.name} onChange={(event)=>setForm({...form,name:event.target.value})} className={field} placeholder="Full name"/></label>
      <label className="text-[9px] text-slate-400">EMAIL ADDRESS<input required type="email" maxLength={160} value={form.email} onChange={(event)=>setForm({...form,email:event.target.value})} className={field} placeholder="user@company.com"/></label>
      <label className="text-[9px] text-slate-400">ROLE<select value={form.role} onChange={(event)=>setForm({...form,role:event.target.value as Role})} className={field}><option value="TECHNICIAN">Technician</option><option value="ADMIN">Administrator</option></select></label>
      <label className="text-[9px] text-slate-400">TEMPORARY PASSWORD<input required type="password" minLength={12} maxLength={128} autoComplete="new-password" value={form.password} onChange={(event)=>setForm({...form,password:event.target.value})} className={field} placeholder="12+ characters, upper/lower, number, symbol"/></label>
      <div className="flex items-center justify-between gap-3 sm:col-span-2"><p className="text-[9px] leading-4 text-slate-600">Deliver initial credentials through a separate secure channel. Users can change their password from the identity control after signing in.</p><button disabled={saving} className="flex shrink-0 items-center gap-2 rounded-xl bg-emerald-300 px-4 py-2.5 text-[10px] font-semibold text-[#07130f] disabled:opacity-50">{saving?<LoaderCircle size={13} className="animate-spin"/>:<Check size={13}/>}Create user</button></div>
    </form></section>}
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><div className="flex items-center gap-2 text-[11px] font-medium"><UserRound size={14} className="text-emerald-300"/>Workspace accounts <span className="text-slate-600">/ {filtered.length}</span></div><input value={query} onChange={(event)=>setQuery(event.target.value)} placeholder="Search users..." className="w-full max-w-xs rounded-xl border border-white/10 bg-black/20 px-3 py-2.5 text-[10px] text-white outline-none focus:border-emerald-300/40"/></div>
    <section className="overflow-hidden rounded-2xl border border-white/[.07] bg-[#11151c]">{loading?<div className="flex justify-center gap-2 py-16 text-[11px] text-slate-500"><LoaderCircle size={15} className="animate-spin"/>Loading users...</div>:filtered.length===0?<div className="py-16 text-center text-[11px] text-slate-500">No users found.</div>:<div className="divide-y divide-white/[.06]">{filtered.map((user)=><article key={user.id} className="px-4 py-4 sm:px-5"><div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"><div className="flex min-w-0 items-center gap-3"><div className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-white/10 bg-white/[.04] text-slate-300"><UserRound size={15}/></div><div className="min-w-0"><div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">{user.name}{user.id===currentUserId&&<span className="rounded bg-emerald-300/10 px-1.5 py-0.5 text-[8px] text-emerald-200">YOU</span>}</div><div className="mt-1 truncate text-[9px] text-slate-500">{user.email}</div><div className="mt-1 text-[8px] text-slate-600">{user._count.assignedTickets} assigned tickets · {user._count.sessions} sessions</div></div></div><div className="flex flex-wrap items-center gap-2"><span className={user.active?"rounded-md border border-emerald-300/20 bg-emerald-300/[.06] px-2 py-1 text-[8px] text-emerald-200":"rounded-md border border-slate-500/20 bg-slate-500/[.06] px-2 py-1 text-[8px] text-slate-400"}>{user.active?"ACTIVE":"DISABLED"}</span><select aria-label={`Role for ${user.name}`} value={user.role} onChange={async(event)=>{try{await updateUser(user.id,{role:event.target.value as Role});}catch(cause){setError(cause instanceof Error?cause.message:"Role update failed.");}}} className="rounded-lg border border-white/10 bg-[#171b23] px-2 py-2 text-[9px] text-slate-300"><option value="TECHNICIAN">Technician</option><option value="ADMIN">Administrator</option></select><button disabled={user.id===currentUserId} onClick={async()=>{try{await updateUser(user.id,{active:!user.active});}catch(cause){setError(cause instanceof Error?cause.message:"Account update failed.");}}} className="rounded-lg border border-white/10 px-3 py-2 text-[9px] text-slate-300 hover:bg-white/[.06] disabled:cursor-not-allowed disabled:opacity-30">{user.active?"Deactivate":"Activate"}</button><button onClick={()=>{setResetId(resetId===user.id?"":user.id);setResetPassword("");}} className="flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-2 text-[9px] text-slate-300 hover:bg-white/[.06]"><KeyRound size={12}/>Reset password</button></div></div>
      {resetId===user.id&&<form onSubmit={async(event)=>{event.preventDefault();try{await updateUser(user.id,{password:resetPassword});}catch(cause){setError(cause instanceof Error?cause.message:"Password reset failed.");}}} className="mt-4 flex flex-col gap-2 rounded-xl border border-white/[.06] bg-black/20 p-3 sm:flex-row"><input required type="password" minLength={12} maxLength={128} autoComplete="new-password" value={resetPassword} onChange={(event)=>setResetPassword(event.target.value)} className="min-w-0 flex-1 rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-[10px] text-white outline-none focus:border-emerald-300/40" placeholder="New strong password (12+ characters)"/><button className="rounded-lg bg-emerald-300 px-3 py-2 text-[9px] font-semibold text-[#07130f]">Set new password</button></form>}
    </article>)}</div>}</section>
    <div className="mt-5 flex flex-wrap items-center justify-between gap-3 text-[9px] text-slate-600"><span>ADMINISTRATOR CONTROL · PASSWORDS NEVER DISPLAYED</span><Link href="/audit" className="inline-flex items-center gap-2 text-slate-400 hover:text-white"><ShieldCheck size={12}/>View security audit</Link></div>
  </div></main>;
}
