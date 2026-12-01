"use client";

import { FormEvent, useEffect, useState } from "react";
import { Bell, CheckCheck, KeyRound, Languages, LoaderCircle, LogOut, ShieldCheck, X } from "lucide-react";
import { useLocale } from "@/components/locale-provider";

type SessionUser = { id: string; name: string; email: string; role: string };
type UserNotification = { id: string; type: string; title: string; message: string; link: string | null; readAt: string | null; createdAt: string };

export default function AuthControls() {
  const { locale, setLocale } = useLocale();
  const es = locale === "es";
  const [user, setUser] = useState<SessionUser | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [notifications, setNotifications] = useState<UserNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showNotifications, setShowNotifications] = useState(false);

  useEffect(() => {
    fetch("/api/auth/session", { cache: "no-store" })
      .then((response) => {
        if (response.status === 401 && !["/login", "/product", "/documentation"].includes(window.location.pathname)) {
          window.location.assign("/login");
          return null;
        }
        return response.ok ? response.json() : null;
      })
      .then((payload) => setUser(payload?.user ?? null))
      .catch(() => setUser(null));
  }, []);

  useEffect(() => {
    if (!user) return;
    const loadNotifications = async () => {
      try {
        const response = await fetch("/api/notifications", { cache: "no-store" });
        if (!response.ok) return;
        const payload = await response.json();
        setNotifications(payload.notifications ?? []);
        setUnreadCount(payload.unreadCount ?? 0);
      } catch { /* Keep the account controls usable if notifications are temporarily unavailable. */ }
    };
    void loadNotifications();
    const interval = window.setInterval(() => void loadNotifications(), 60000);
    return () => window.clearInterval(interval);
  }, [user]);

  async function markAllNotificationsRead() {
    const response = await fetch("/api/notifications", {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ readAll: true }),
    });
    if (response.ok) {
      setNotifications((items) => items.map((item) => ({ ...item, readAt: item.readAt ?? new Date().toISOString() })));
      setUnreadCount(0);
    }
  }

  async function openNotification(item: UserNotification) {
    if (!item.readAt) {
      await fetch("/api/notifications", {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: item.id }),
      });
      setNotifications((items) => items.map((entry) => entry.id === item.id ? { ...entry, readAt: new Date().toISOString() } : entry));
      setUnreadCount((count) => Math.max(0, count - 1));
    }
    setShowNotifications(false);
    if (item.link?.startsWith("/")) {
      const target = new URL(item.link, window.location.origin);
      if (target.origin === window.location.origin) {
        window.location.assign(target.pathname + target.search + target.hash);
      }
    }
  }

  async function changePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(""); setNotice("");
    if (newPassword !== confirmPassword) {
      setError(es ? "Las contraseñas nuevas no coinciden." : "The new passwords do not match."); setBusy(false); return;
    }
    try {
      const response = await fetch("/api/auth/password", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.message ?? payload.error ?? (es ? "No fue posible cambiar la contraseña." : "Unable to change the password."));
      setCurrentPassword(""); setNewPassword(""); setConfirmPassword(""); setShowPassword(false);
      setNotice(es ? "Contraseña actualizada. Tus otras sesiones fueron revocadas." : "Password updated. Your other sessions have been revoked.");
      window.setTimeout(() => setNotice(""), 5000);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : (es ? "Error al cambiar la contraseña." : "Error changing the password."));
    } finally { setBusy(false); }
  }

  if (!user) return null;
  return <>
    <div className="fixed right-4 top-4 z-[90] flex items-center gap-1.5 rounded-full border border-white/10 bg-[#11151c]/95 py-1.5 pl-2.5 pr-2 shadow-xl backdrop-blur-xl sm:right-6 sm:top-5">
      <div className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-300/10 text-emerald-200"><ShieldCheck size={13}/></div>
      <div className="flex items-center gap-0.5 rounded-full border border-white/10 p-0.5"><Languages size={11} className="mx-1 text-slate-500"/><button type="button" onClick={()=>setLocale("es")} aria-pressed={es} className={es ? "rounded-full bg-rose-300 px-2 py-1 text-[8px] font-semibold text-[#171016]" : "rounded-full px-2 py-1 text-[8px] font-semibold text-slate-400"}>ES</button><button type="button" onClick={()=>setLocale("en")} aria-pressed={!es} className={!es ? "rounded-full bg-rose-300 px-2 py-1 text-[8px] font-semibold text-[#171016]" : "rounded-full px-2 py-1 text-[8px] font-semibold text-slate-400"}>EN</button></div>
      <div className="hidden min-w-0 sm:block"><div className="max-w-[130px] truncate text-[9px] font-semibold text-slate-200">{user.name}</div><div className="text-[8px] uppercase tracking-wider text-slate-500">{user.role}</div></div>
      <button onClick={()=>setShowNotifications((value)=>!value)} className="relative ml-1 flex h-7 w-7 items-center justify-center rounded-full text-slate-400 transition hover:bg-sky-300/10 hover:text-sky-200" title={es?"Notificaciones":"Notifications"} aria-label={es?"Notificaciones":"Notifications"}><Bell size={13}/>{unreadCount>0&&<span className="absolute -right-0.5 -top-0.5 grid h-3.5 min-w-3.5 place-items-center rounded-full bg-rose-300 px-0.5 text-[7px] font-bold text-[#180b10]">{unreadCount>9?"9+":unreadCount}</span>}</button><button onClick={()=>{setShowPassword(true);setError("");}} className="flex h-7 w-7 items-center justify-center rounded-full text-slate-400 transition hover:bg-emerald-300/10 hover:text-emerald-200" title={es?"Cambiar contraseña":"Change password"} aria-label={es?"Cambiar contraseña":"Change password"}><KeyRound size={13}/></button>
      <button onClick={async()=>{await fetch("/api/auth/logout",{method:"POST"});window.location.assign("/login");}} className="flex h-7 w-7 items-center justify-center rounded-full text-slate-400 transition hover:bg-rose-300/10 hover:text-rose-200" title={es?"Cerrar sesión":"Sign out"} aria-label={es?"Cerrar sesión":"Sign out"}><LogOut size={13}/></button>
    </div>
    {showNotifications&&<section className="fixed right-4 top-16 z-[110] w-[min(92vw,360px)] overflow-hidden rounded-2xl border border-white/10 bg-[#11151c] shadow-2xl sm:right-6"><div className="flex items-center justify-between border-b border-white/[.07] px-4 py-3"><div><div className="text-[10px] font-semibold text-white">{es ? "Notificaciones" : "Notifications"}</div><div className="mt-0.5 text-[8px] text-slate-500">{unreadCount} {es ? "sin leer" : "unread"}</div></div><button onClick={()=>void markAllNotificationsRead()} disabled={unreadCount===0} className="flex items-center gap-1 text-[8px] text-sky-200 disabled:opacity-40"><CheckCheck size={12}/>{es ? "Marcar todo como leído" : "Mark all read"}</button></div><div className="max-h-[55vh] overflow-y-auto">{notifications.length===0?<div className="px-4 py-10 text-center text-[9px] text-slate-500">{es ? "Estás al día." : "You are all caught up."}</div>:notifications.map((item)=><button key={item.id} onClick={()=>void openNotification(item)} className={`block w-full border-b border-white/[.05] px-4 py-3 text-left transition hover:bg-white/[.04] ${item.readAt?"opacity-60":""}`}><div className="flex items-start gap-2"><span className={`mt-1 h-1.5 w-1.5 shrink-0 rounded-full ${item.readAt?"bg-slate-600":"bg-sky-300"}`}/><span className="min-w-0"><span className="block text-[9px] font-semibold text-slate-200">{item.title}</span><span className="mt-1 block text-[9px] leading-4 text-slate-400">{item.message}</span><span className="mt-1 block text-[8px] text-slate-600">{new Intl.DateTimeFormat(es ? "es-CO" : "en-US",{dateStyle:"short",timeStyle:"short"}).format(new Date(item.createdAt))}</span></span></div></button>)}</div></section>}
    {notice&&<div className="fixed right-4 top-16 z-[100] rounded-xl border border-emerald-300/20 bg-[#111a17] px-4 py-3 text-[10px] text-emerald-200 shadow-xl sm:right-6">{notice}</div>}
    {showPassword&&<div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"><section role="dialog" aria-modal="true" aria-labelledby="change-password-title" className="w-full max-w-md rounded-2xl border border-white/10 bg-[#11151c] p-5 shadow-2xl sm:p-6"><div className="mb-5 flex items-start justify-between"><div><div className="text-[9px] tracking-[.2em] text-emerald-300">{es ? "SEGURIDAD DE LA CUENTA" : "ACCOUNT SECURITY"}</div><h2 id="change-password-title" className="mt-1 text-[17px] font-semibold">{es ? "Cambiar contraseña" : "Change password"}</h2><p className="mt-1 text-[10px] text-slate-500">{es ? "Al cambiar tu contraseña se revocarán las demás sesiones activas." : "Changing your password revokes your other active sessions."}</p></div><button onClick={()=>setShowPassword(false)} className="rounded-lg p-2 text-slate-500 hover:bg-white/[.06] hover:text-white" aria-label={es ? "Cerrar" : "Close"}><X size={15}/></button></div><form onSubmit={changePassword} className="space-y-3"><label className="block text-[9px] text-slate-400">{es ? "CONTRASEÑA ACTUAL" : "CURRENT PASSWORD"}<input required type="password" autoComplete="current-password" value={currentPassword} onChange={(event)=>setCurrentPassword(event.target.value)} className="mt-1.5 w-full rounded-xl border border-white/10 bg-black/20 px-3 py-3 text-[11px] text-white outline-none focus:border-emerald-300/40"/></label><label className="block text-[9px] text-slate-400">{es ? "NUEVA CONTRASEÑA" : "NEW PASSWORD"}<input required type="password" minLength={12} maxLength={128} autoComplete="new-password" value={newPassword} onChange={(event)=>setNewPassword(event.target.value)} className="mt-1.5 w-full rounded-xl border border-white/10 bg-black/20 px-3 py-3 text-[11px] text-white outline-none focus:border-emerald-300/40"/></label><label className="block text-[9px] text-slate-400">{es ? "CONFIRMAR NUEVA CONTRASEÑA" : "CONFIRM NEW PASSWORD"}<input required type="password" minLength={12} maxLength={128} autoComplete="new-password" value={confirmPassword} onChange={(event)=>setConfirmPassword(event.target.value)} className="mt-1.5 w-full rounded-xl border border-white/10 bg-black/20 px-3 py-3 text-[11px] text-white outline-none focus:border-emerald-300/40"/></label><p className="text-[9px] leading-4 text-slate-600">{es ? "Mínimo 12 caracteres, con mayúsculas, minúsculas, número y símbolo." : "At least 12 characters with uppercase, lowercase, number and symbol."}</p>{error&&<div role="alert" className="rounded-lg border border-rose-400/20 bg-rose-400/[.06] px-3 py-2 text-[9px] text-rose-200">{error}</div>}<div className="flex justify-end gap-2 pt-2"><button type="button" onClick={()=>setShowPassword(false)} className="rounded-xl border border-white/10 px-4 py-2.5 text-[10px] text-slate-300">{es ? "Cancelar" : "Cancel"}</button><button disabled={busy} className="flex items-center gap-2 rounded-xl bg-emerald-300 px-4 py-2.5 text-[10px] font-semibold text-[#07130f] disabled:opacity-50">{busy?<LoaderCircle size={13} className="animate-spin"/>:<KeyRound size={13}/>}{es ? "Actualizar contraseña" : "Update password"}</button></div></form></section></div>}
  </>;
}
