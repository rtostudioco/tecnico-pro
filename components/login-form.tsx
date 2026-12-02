"use client";

import { FormEvent, useState } from "react";
import { Activity, ArrowRight, Eye, EyeOff, Fingerprint, LoaderCircle, ShieldCheck, Languages } from "lucide-react";
import { useLocale } from "@/components/locale-provider";

export default function LoginForm() {
  const { locale, setLocale } = useLocale();
  const es = locale === "es";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError("");
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST", headers: { "Content-Type": "application/json" },
        credentials: "same-origin", body: JSON.stringify({ email, password }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        const messages: Record<string, { es: string; en: string }> = {
          INVALID_CREDENTIALS: { es: "Correo o contraseña incorrectos.", en: "Incorrect email or password." },
          LOGIN_TEMPORARILY_BLOCKED: { es: "Demasiados intentos. Espera 15 minutos e inténtalo de nuevo.", en: "Too many attempts. Wait 15 minutes and try again." },
          AUTH_CONFIGURATION_ERROR: { es: "La autenticación no está configurada. Revisa la configuración de Técnico Pro.", en: "Authentication is not configured. Check the Técnico Pro configuration." },
        };
        const code = typeof payload.error === "string" ? payload.error : "";
        throw new Error(messages[code]?.[es ? "es" : "en"] ?? (es ? "No fue posible iniciar sesión." : "Unable to sign in."));
      }

      const sessionResponse = await fetch("/api/auth/session", {
        method: "GET", credentials: "same-origin", cache: "no-store",
        headers: { Accept: "application/json" },
      });
      if (!sessionResponse.ok) {
        throw new Error(es
          ? "La contraseña fue aceptada, pero el navegador no conservó la sesión. Cierra y vuelve a abrir Técnico Pro; si persiste, contacta soporte."
          : "The password was accepted, but the browser did not retain the session. Close and reopen Técnico Pro; contact support if the issue persists.");
      }
      const sessionPayload = await sessionResponse.json().catch(() => ({}));
      if (!sessionPayload.user) throw new Error(es ? "No se pudo verificar la sesión. Inténtalo de nuevo." : "The session could not be verified. Please try again.");

      const params = new URLSearchParams(window.location.search);
      const next = params.get("next") ?? "/";
      const destination = new URL(next, window.location.origin);
      window.location.assign(destination.origin === window.location.origin ? destination.pathname + destination.search + destination.hash : "/");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : (es ? "Error de autenticación." : "Authentication error."));
    } finally { setBusy(false); }
  }

  return <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#090b10] px-5 py-12 text-white">
    <div className="pointer-events-none absolute inset-0"><div className="absolute -left-40 top-[-12rem] h-[34rem] w-[34rem] rounded-full bg-rose-500/[.08] blur-[130px]"/><div className="absolute -bottom-48 -right-40 h-[34rem] w-[34rem] rounded-full bg-emerald-400/[.07] blur-[140px]"/><div className="absolute inset-0 opacity-[.12]" style={{backgroundImage:"linear-gradient(rgba(255,255,255,.08) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.08) 1px,transparent 1px)",backgroundSize:"64px 64px"}}/></div>
    <div className="relative grid w-full max-w-[980px] overflow-hidden rounded-[28px] border border-white/[.09] bg-[#10131a]/90 shadow-[0_35px_120px_rgba(0,0,0,.5)] md:grid-cols-[1.05fr_.95fr]">
      <section className="hidden flex-col justify-between border-r border-white/[.07] p-10 md:flex">
        <div><div className="flex items-center gap-3"><div className="flex h-10 w-10 items-center justify-center rounded-xl border border-rose-300/20 bg-rose-300/[.08] text-rose-200"><Activity size={19}/></div><div><div className="text-[13px] font-bold tracking-[.15em]">TÉCNICO<span className="text-rose-300">PRO</span></div><div className="mt-1 text-[8px] tracking-[.25em] text-slate-500">RTO STUDIO · IT INTELLIGENCE</div></div></div>
          <div className="mt-24"><div className="mb-4 flex items-center gap-2 text-[9px] font-semibold tracking-[.25em] text-emerald-300"><span className="h-1.5 w-1.5 rounded-full bg-emerald-300 shadow-[0_0_12px_rgba(110,231,183,.8)]"/>{es ? "ESPACIO DE TRABAJO SEGURO" : "SECURE WORKSPACE"}</div><h1 className="max-w-[380px] text-[42px] font-semibold leading-[1.08] tracking-[-.045em]">{es ? <>Operaciones tecnológicas. <span className="text-slate-500">Bajo control.</span></> : <>Technology operations. <span className="text-slate-500">Under control.</span></>}</h1><p className="mt-5 max-w-[350px] text-[12px] leading-6 text-slate-400">{es ? "Un espacio centralizado para la gestión de servicios, inteligencia de activos y operaciones TI." : "A single workspace for service management, asset intelligence and IT operations."}</p></div>
        </div>
        <div className="flex items-center justify-between border-t border-white/[.07] pt-5 text-[9px] text-slate-600"><span>© 2026 RTO Studio</span><span>IDENTITY LAYER / 1.6</span></div>
      </section>
      <section className="p-7 sm:p-10 md:p-12">
        <div className="mb-6 flex items-center justify-between">
          <div className="flex items-center gap-3 md:hidden"><div className="flex h-10 w-10 items-center justify-center rounded-xl border border-rose-300/20 bg-rose-300/[.08] text-rose-200"><Activity size={19}/></div><div><div className="text-[13px] font-bold tracking-[.15em]">TÉCNICO<span className="text-rose-300">PRO</span></div><div className="mt-1 text-[8px] tracking-[.25em] text-slate-500">RTO STUDIO</div></div></div>
          <div className="ml-auto flex items-center gap-1 rounded-full border border-white/10 bg-black/20 p-1" aria-label={es ? "Idioma" : "Language"}>
            <Languages size={13} className="mx-2 text-slate-500"/>
            <button type="button" onClick={()=>setLocale("es")} aria-pressed={es} className={`rounded-full px-3 py-1.5 text-[9px] font-semibold transition ${es ? "bg-rose-300 text-[#171016]" : "text-slate-400 hover:text-white"}`}>ES</button>
            <button type="button" onClick={()=>setLocale("en")} aria-pressed={!es} className={`rounded-full px-3 py-1.5 text-[9px] font-semibold transition ${!es ? "bg-rose-300 text-[#171016]" : "text-slate-400 hover:text-white"}`}>EN</button>
          </div>
        </div>
        <div className="mb-9"><div className="mb-3 inline-flex items-center gap-2 rounded-full border border-emerald-300/15 bg-emerald-300/[.06] px-3 py-1.5 text-[9px] tracking-[.16em] text-emerald-200"><ShieldCheck size={12}/> {es ? "ACCESO AUTENTICADO" : "AUTHENTICATED ACCESS"}</div><h2 className="text-[27px] font-semibold tracking-tight">{es ? "Bienvenido de nuevo." : "Welcome back."}</h2><p className="mt-2 text-[11px] leading-5 text-slate-500">{es ? "Inicia sesión con tu cuenta de administrador o técnico de Técnico Pro." : "Sign in with your Técnico Pro administrator or technician account."}</p></div>
        <form onSubmit={submit} className="space-y-5">
          <label className="block text-[10px] font-medium tracking-wide text-slate-400">{es ? "CORREO ELECTRÓNICO" : "EMAIL ADDRESS"}<input required type="email" autoComplete="username" value={email} onChange={(event)=>setEmail(event.target.value)} placeholder="admin@company.com" className="mt-2 w-full rounded-xl border border-white/10 bg-black/25 px-4 py-3.5 text-[12px] text-white outline-none transition focus:border-rose-300/50 focus:ring-2 focus:ring-rose-300/10"/></label>
          <label className="block text-[10px] font-medium tracking-wide text-slate-400">{es ? "CONTRASEÑA" : "PASSWORD"}<div className="relative mt-2"><input required type={showPassword?"text":"password"} autoComplete="current-password" value={password} onChange={(event)=>setPassword(event.target.value)} placeholder={es ? "Introduce tu contraseña" : "Enter your password"} className="w-full rounded-xl border border-white/10 bg-black/25 px-4 py-3.5 pr-12 text-[12px] text-white outline-none transition focus:border-rose-300/50 focus:ring-2 focus:ring-rose-300/10"/><button type="button" onClick={()=>setShowPassword(v=>!v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white" aria-label={showPassword ? (es ? "Ocultar contraseña" : "Hide password") : (es ? "Mostrar contraseña" : "Show password")}>{showPassword?<EyeOff size={16}/>:<Eye size={16}/>}</button></div></label>
          {error&&<div role="alert" className="rounded-xl border border-rose-400/20 bg-rose-400/[.07] px-3 py-2.5 text-[10px] leading-5 text-rose-200">{error}</div>}
          <button disabled={busy} className="group flex w-full items-center justify-center gap-2 rounded-xl bg-rose-300 px-4 py-3.5 text-[11px] font-semibold text-[#171016] transition hover:bg-rose-200 disabled:cursor-not-allowed disabled:opacity-60">{busy?<LoaderCircle size={15} className="animate-spin"/>:<Fingerprint size={15}/>} {busy ? (es ? "Verificando..." : "Verifying...") : (es ? "Iniciar sesión de forma segura" : "Sign in securely")}{!busy&&<ArrowRight size={14} className="transition group-hover:translate-x-1"/>}</button>
        </form>
        <div className="mt-8 flex items-start gap-2 border-t border-white/[.07] pt-5 text-[9px] leading-5 text-slate-600"><ShieldCheck size={13} className="mt-0.5 shrink-0 text-emerald-300/60"/>{es ? "Sesión protegida · Cookie HttpOnly · Caducidad automática" : "Protected session · HttpOnly cookie · Automatic session expiry"}</div>
      </section>
    </div>
  </main>;
}
