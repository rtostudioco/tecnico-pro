"use client";

import { FormEvent, useState } from "react";
import { Activity, ArrowRight, Eye, EyeOff, LoaderCircle, ShieldCheck, Languages } from "lucide-react";
import { useLocale } from "@/components/locale-provider";

export default function DesktopAdminBootstrapForm() {
  const { locale, setLocale } = useLocale();
  const es = locale === "es";
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const requirements = [
    { label: es ? "12 caracteres mínimo" : "At least 12 characters", valid: password.length >= 12 },
    { label: es ? "Mayúsculas y minúsculas" : "Uppercase and lowercase", valid: /[a-z]/.test(password) && /[A-Z]/.test(password) },
    { label: es ? "Al menos un número" : "At least one number", valid: /[0-9]/.test(password) },
    { label: es ? "Al menos un símbolo" : "At least one symbol", valid: /[^A-Za-z0-9]/.test(password) },
  ];

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError("");
    if (password !== confirmation) { setError(es ? "Las contraseñas no coinciden." : "Passwords do not match."); return; }
    if (!requirements.every((item) => item.valid)) { setError(es ? "La contraseña todavía no cumple todos los requisitos." : "The password does not meet all requirements yet."); return; }
    setBusy(true);
    try {
      const response = await fetch("/api/auth/bootstrap", {
        method: "POST", headers: { "Content-Type": "application/json" },
        credentials: "same-origin", body: JSON.stringify({ name, email, password }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        const messages: Record<string, { es: string; en: string }> = {
          VALIDATION_ERROR: { es: "Completa los campos y utiliza una contraseña que cumpla todos los requisitos.", en: "Complete all fields and use a password that meets every requirement." },
          ALREADY_INITIALIZED: { es: "La configuración inicial ya fue completada. Inicia sesión con tu cuenta administradora.", en: "Initial setup is already complete. Sign in with your administrator account." },
          BOOTSTRAP_FAILED: { es: "No fue posible completar la configuración inicial. Reinicia Técnico Pro e inténtalo de nuevo.", en: "Initial setup could not be completed. Restart Técnico Pro and try again." },
        };
        const code = typeof payload.error === "string" ? payload.error : "";
        throw new Error(messages[code]?.[es ? "es" : "en"] ?? (es ? "No fue posible crear el administrador." : "Unable to create the administrator."));
      }
      const sessionResponse = await fetch("/api/auth/session", {
        method: "GET", credentials: "same-origin", cache: "no-store",
        headers: { Accept: "application/json" },
      });
      if (!sessionResponse.ok) throw new Error(es
        ? "La cuenta se creó, pero el navegador no conservó la sesión. Cierra y vuelve a abrir Técnico Pro; no elimines los datos de la aplicación."
        : "The account was created, but the browser did not retain the session. Close and reopen Técnico Pro; do not delete application data.");
      const sessionPayload = await sessionResponse.json().catch(() => ({}));
      if (!sessionPayload.user) throw new Error(es ? "No se pudo verificar la sesión del administrador." : "The administrator session could not be verified.");
      window.location.replace("/");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : (es ? "No fue posible completar la configuración." : "Unable to complete setup."));
    } finally { setBusy(false); }
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#090b10] px-5 py-12 text-white">
      <div className="pointer-events-none absolute inset-0"><div className="absolute -left-40 top-[-12rem] h-[34rem] w-[34rem] rounded-full bg-rose-500/[.08] blur-[130px]" /><div className="absolute -bottom-48 -right-40 h-[34rem] w-[34rem] rounded-full bg-emerald-400/[.07] blur-[140px]" /><div className="absolute inset-0 opacity-[.12]" style={{ backgroundImage: "linear-gradient(rgba(255,255,255,.08) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.08) 1px,transparent 1px)", backgroundSize: "64px 64px" }} /></div>
      <div className="relative grid w-full max-w-[980px] overflow-hidden rounded-[28px] border border-white/[.09] bg-[#10131a]/90 shadow-[0_35px_120px_rgba(0,0,0,.5)] md:grid-cols-[1.05fr_.95fr]">
        <section className="hidden flex-col justify-between border-r border-white/[.07] p-10 md:flex">
          <div>
            <div className="flex items-center gap-3"><div className="flex h-10 w-10 items-center justify-center rounded-xl border border-rose-300/20 bg-rose-300/[.08] text-rose-200"><Activity size={19} /></div><div><div className="text-[13px] font-bold tracking-[.15em]">TÉCNICO<span className="text-rose-300">PRO</span></div><div className="mt-1 text-[8px] tracking-[.25em] text-slate-500">RTO STUDIO · {es ? "INTELIGENCIA TI" : "IT INTELLIGENCE"}</div></div></div>
            <div className="mt-24"><div className="mb-4 flex items-center gap-2 text-[9px] font-semibold tracking-[.25em] text-emerald-300"><span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />{es ? "SEGURIDAD INICIAL" : "INITIAL SECURITY"}</div><h1 className="max-w-[380px] text-[42px] font-semibold leading-[1.08] tracking-[-.045em]">{es ? <>Tu espacio. <span className="text-slate-500">Tu control.</span></> : <>Your workspace. <span className="text-slate-500">Your control.</span></>}</h1><p className="mt-5 max-w-[350px] text-[12px] leading-6 text-slate-400">{es ? "Crea el primer administrador para proteger esta instalación local de Técnico Pro." : "Create the first administrator to secure this local Técnico Pro installation."}</p></div>
          </div>
          <div className="flex items-center justify-between border-t border-white/[.07] pt-5 text-[9px] text-slate-600"><span>© 2026 RTO Studio</span><span>{es ? "CONFIGURACIÓN ÚNICA" : "ONE-TIME SETUP"}</span></div>
        </section>
        <section className="p-7 sm:p-10 md:p-12">
          <div className="mb-7 flex items-center justify-between">
            <div className="flex items-center gap-3 md:hidden"><div className="flex h-10 w-10 items-center justify-center rounded-xl border border-rose-300/20 bg-rose-300/[.08] text-rose-200"><Activity size={19} /></div><div><div className="text-[13px] font-bold tracking-[.15em]">TÉCNICO<span className="text-rose-300">PRO</span></div><div className="mt-1 text-[8px] tracking-[.25em] text-slate-500">RTO STUDIO</div></div></div>
            <div className="ml-auto flex items-center gap-1 rounded-full border border-white/10 bg-black/20 p-1"><Languages size={13} className="mx-2 text-slate-500" /><button type="button" onClick={() => setLocale("es")} aria-pressed={es} className={`rounded-full px-3 py-1.5 text-[9px] font-semibold ${es ? "bg-rose-300 text-[#171016]" : "text-slate-400"}`}>ES</button><button type="button" onClick={() => setLocale("en")} aria-pressed={!es} className={`rounded-full px-3 py-1.5 text-[9px] font-semibold ${!es ? "bg-rose-300 text-[#171016]" : "text-slate-400"}`}>EN</button></div>
          </div>
          <div className="mb-8"><div className="mb-3 inline-flex items-center gap-2 rounded-full border border-emerald-300/15 bg-emerald-300/[.06] px-3 py-1.5 text-[9px] tracking-[.16em] text-emerald-200"><ShieldCheck size={12} />{es ? "ADMINISTRADOR INICIAL" : "INITIAL ADMINISTRATOR"}</div><h2 className="text-[27px] font-semibold tracking-tight">{es ? "Protege tu espacio de trabajo." : "Secure your workspace."}</h2><p className="mt-2 text-[11px] leading-5 text-slate-500">{es ? "Esta configuración de un solo uso está disponible únicamente antes de crear una cuenta administradora en esta instalación." : "This one-time setup is available only before an administrator account exists on this installation."}</p></div>
          <form onSubmit={submit} className="space-y-4">
            <label className="block text-[10px] font-medium tracking-wide text-slate-400">{es ? "NOMBRE COMPLETO" : "FULL NAME"}<input required minLength={2} maxLength={120} autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} placeholder={es ? "Tu nombre" : "Your name"} className="mt-2 w-full rounded-xl border border-white/10 bg-black/25 px-4 py-3.5 text-[12px] text-white outline-none transition focus:border-rose-300/50 focus:ring-2 focus:ring-rose-300/10" /></label>
            <label className="block text-[10px] font-medium tracking-wide text-slate-400">{es ? "CORREO DEL ADMINISTRADOR" : "ADMINISTRATOR EMAIL"}<input required type="email" maxLength={160} autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="admin@company.com" className="mt-2 w-full rounded-xl border border-white/10 bg-black/25 px-4 py-3.5 text-[12px] text-white outline-none transition focus:border-rose-300/50 focus:ring-2 focus:ring-rose-300/10" /></label>
            <label className="block text-[10px] font-medium tracking-wide text-slate-400">{es ? "CONTRASEÑA" : "PASSWORD"}<div className="relative mt-2"><input required type={showPassword ? "text" : "password"} autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder={es ? "Crea una contraseña segura" : "Create a strong password"} className="w-full rounded-xl border border-white/10 bg-black/25 px-4 py-3.5 pr-12 text-[12px] text-white outline-none transition focus:border-rose-300/50 focus:ring-2 focus:ring-rose-300/10" /><button type="button" onClick={() => setShowPassword((value) => !value)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white" aria-label={showPassword ? (es ? "Ocultar contraseña" : "Hide password") : (es ? "Mostrar contraseña" : "Show password")}>{showPassword ? <EyeOff size={16} /> : <Eye size={16} />}</button></div></label>
            <div className="grid grid-cols-2 gap-2 rounded-xl border border-white/[.07] bg-black/15 p-3">{requirements.map((item) => <div key={item.label} className={"flex items-center gap-2 text-[9px] " + (item.valid ? "text-emerald-300" : "text-slate-500")}><span className={"h-1.5 w-1.5 rounded-full " + (item.valid ? "bg-emerald-300" : "bg-slate-600")} />{item.label}</div>)}</div>
            <label className="block text-[10px] font-medium tracking-wide text-slate-400">{es ? "CONFIRMAR CONTRASEÑA" : "CONFIRM PASSWORD"}<input required type="password" autoComplete="new-password" value={confirmation} onChange={(event) => setConfirmation(event.target.value)} placeholder={es ? "Repite la contraseña" : "Re-enter your password"} className="mt-2 w-full rounded-xl border border-white/10 bg-black/25 px-4 py-3.5 text-[12px] text-white outline-none transition focus:border-rose-300/50 focus:ring-2 focus:ring-rose-300/10" /></label>
            {error && <div role="alert" className="rounded-xl border border-rose-400/20 bg-rose-400/[.07] px-3 py-2.5 text-[10px] leading-5 text-rose-200">{error}</div>}
            <button disabled={busy} className="group flex w-full items-center justify-center gap-2 rounded-xl bg-rose-300 px-4 py-3.5 text-[11px] font-semibold text-[#171016] transition hover:bg-rose-200 disabled:cursor-not-allowed disabled:opacity-60">{busy ? <LoaderCircle size={15} className="animate-spin" /> : <ShieldCheck size={15} />}{busy ? (es ? "Creando cuenta..." : "Creating account...") : (es ? "Crear administrador" : "Create administrator")}{!busy && <ArrowRight size={14} className="transition group-hover:translate-x-1" />}</button>
          </form>
          <div className="mt-7 flex items-start gap-2 border-t border-white/[.07] pt-5 text-[9px] leading-5 text-slate-600"><ShieldCheck size={13} className="mt-0.5 shrink-0 text-emerald-300/60" />{es ? "Configuración de un solo uso · Contraseña protegida con Scrypt · Sin credenciales predeterminadas" : "One-time setup · Scrypt-protected password · No default credentials"}</div>
        </section>
      </div>
    </main>
  );
}
