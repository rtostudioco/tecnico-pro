"use client";

import { FormEvent, useState } from "react";
import { Activity, ArrowRight, Eye, EyeOff, LoaderCircle, ShieldCheck } from "lucide-react";

export default function DesktopAdminBootstrapForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const requirements = [
    { label: "12 caracteres mínimo", valid: password.length >= 12 },
    { label: "Mayúsculas y minúsculas", valid: /[a-z]/.test(password) && /[A-Z]/.test(password) },
    { label: "Al menos un número", valid: /[0-9]/.test(password) },
    { label: "Al menos un símbolo", valid: /[^A-Za-z0-9]/.test(password) },
  ];

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (password !== confirmation) {
      setError("Las contraseñas no coinciden.");
      return;
    }
    if (!requirements.every((item) => item.valid)) {
      setError("La contraseña todavía no cumple todos los requisitos.");
      return;
    }

    setBusy(true);
    try {
      const response = await fetch("/api/auth/bootstrap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ name, email, password }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.message ?? "No fue posible crear el administrador.");

      const sessionResponse = await fetch("/api/auth/session", {
        method: "GET",
        credentials: "same-origin",
        cache: "no-store",
        headers: { Accept: "application/json" },
      });
      if (!sessionResponse.ok) {
        throw new Error("La cuenta se creó, pero el navegador no conservó la sesión. Cierra y vuelve a abrir Técnico Pro; no elimines los datos de la aplicación.");
      }
      const sessionPayload = await sessionResponse.json().catch(() => ({}));
      if (!sessionPayload.user) throw new Error("No se pudo verificar la sesión del administrador.");

      // Only enter the workspace after the browser proves it retained the HttpOnly cookie.
      window.location.replace("/");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No fue posible completar la configuración.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#090b10] px-5 py-12 text-white">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -left-40 top-[-12rem] h-[34rem] w-[34rem] rounded-full bg-rose-500/[.08] blur-[130px]" />
        <div className="absolute -bottom-48 -right-40 h-[34rem] w-[34rem] rounded-full bg-emerald-400/[.07] blur-[140px]" />
        <div className="absolute inset-0 opacity-[.12]" style={{ backgroundImage: "linear-gradient(rgba(255,255,255,.08) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.08) 1px,transparent 1px)", backgroundSize: "64px 64px" }} />
      </div>
      <div className="relative grid w-full max-w-[980px] overflow-hidden rounded-[28px] border border-white/[.09] bg-[#10131a]/90 shadow-[0_35px_120px_rgba(0,0,0,.5)] md:grid-cols-[1.05fr_.95fr]">
        <section className="hidden flex-col justify-between border-r border-white/[.07] p-10 md:flex">
          <div>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-rose-300/20 bg-rose-300/[.08] text-rose-200"><Activity size={19} /></div>
              <div><div className="text-[13px] font-bold tracking-[.15em]">TÉCNICO<span className="text-rose-300">PRO</span></div><div className="mt-1 text-[8px] tracking-[.25em] text-slate-500">RTO STUDIO · INTELIGENCIA TI</div></div>
            </div>
            <div className="mt-24">
              <div className="mb-4 flex items-center gap-2 text-[9px] font-semibold tracking-[.25em] text-emerald-300"><span className="h-1.5 w-1.5 rounded-full bg-emerald-300 shadow-[0_0_12px_rgba(110,231,183,.8)]" /> SEGURIDAD INICIAL</div>
              <h1 className="max-w-[380px] text-[42px] font-semibold leading-[1.08] tracking-[-.045em]">Tu espacio. <span className="text-slate-500">Tu control.</span></h1>
              <p className="mt-5 max-w-[350px] text-[12px] leading-6 text-slate-400">Crea el primer administrador para proteger esta instalación local de Técnico Pro.</p>
            </div>
          </div>
          <div className="flex items-center justify-between border-t border-white/[.07] pt-5 text-[9px] text-slate-600"><span>© 2026 RTO Studio</span><span>CONFIGURACIÓN ÚNICA</span></div>
        </section>
        <section className="p-7 sm:p-10 md:p-12">
          <div className="mb-8 flex items-center gap-3 md:hidden">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-rose-300/20 bg-rose-300/[.08] text-rose-200"><Activity size={19} /></div>
            <div><div className="text-[13px] font-bold tracking-[.15em]">TÉCNICO<span className="text-rose-300">PRO</span></div><div className="mt-1 text-[8px] tracking-[.25em] text-slate-500">RTO STUDIO</div></div>
          </div>
          <div className="mb-8">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-emerald-300/15 bg-emerald-300/[.06] px-3 py-1.5 text-[9px] tracking-[.16em] text-emerald-200"><ShieldCheck size={12} /> ADMINISTRADOR INICIAL</div>
            <h2 className="text-[27px] font-semibold tracking-tight">Protege tu espacio de trabajo.</h2>
            <p className="mt-2 text-[11px] leading-5 text-slate-500">Esta configuración de un solo uso está disponible únicamente antes de crear una cuenta administradora en esta instalación.</p>
          </div>
          <form onSubmit={submit} className="space-y-4">
            <label className="block text-[10px] font-medium tracking-wide text-slate-400">NOMBRE COMPLETO
              <input required minLength={2} maxLength={120} autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} placeholder="Tu nombre" className="mt-2 w-full rounded-xl border border-white/10 bg-black/25 px-4 py-3.5 text-[12px] text-white outline-none transition focus:border-rose-300/50 focus:ring-2 focus:ring-rose-300/10" />
            </label>
            <label className="block text-[10px] font-medium tracking-wide text-slate-400">CORREO DEL ADMINISTRADOR
              <input required type="email" maxLength={160} autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="admin@empresa.com" className="mt-2 w-full rounded-xl border border-white/10 bg-black/25 px-4 py-3.5 text-[12px] text-white outline-none transition focus:border-rose-300/50 focus:ring-2 focus:ring-rose-300/10" />
            </label>
            <label className="block text-[10px] font-medium tracking-wide text-slate-400">CONTRASEÑA
              <div className="relative mt-2">
                <input required type={showPassword ? "text" : "password"} autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Crea una contraseña segura" className="w-full rounded-xl border border-white/10 bg-black/25 px-4 py-3.5 pr-12 text-[12px] text-white outline-none transition focus:border-rose-300/50 focus:ring-2 focus:ring-rose-300/10" />
                <button type="button" onClick={() => setShowPassword((value) => !value)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white" aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}>{showPassword ? <EyeOff size={16} /> : <Eye size={16} />}</button>
              </div>
            </label>
            <div className="grid grid-cols-2 gap-2 rounded-xl border border-white/[.07] bg-black/15 p-3">
              {requirements.map((item) => <div key={item.label} className={"flex items-center gap-2 text-[9px] " + (item.valid ? "text-emerald-300" : "text-slate-500")}><span className={"h-1.5 w-1.5 rounded-full " + (item.valid ? "bg-emerald-300" : "bg-slate-600")} />{item.label}</div>)}
            </div>
            <label className="block text-[10px] font-medium tracking-wide text-slate-400">CONFIRMAR CONTRASEÑA
              <input required type="password" autoComplete="new-password" value={confirmation} onChange={(event) => setConfirmation(event.target.value)} placeholder="Repite la contraseña" className="mt-2 w-full rounded-xl border border-white/10 bg-black/25 px-4 py-3.5 text-[12px] text-white outline-none transition focus:border-rose-300/50 focus:ring-2 focus:ring-rose-300/10" />
            </label>
            {error && <div role="alert" className="rounded-xl border border-rose-400/20 bg-rose-400/[.07] px-3 py-2.5 text-[10px] leading-5 text-rose-200">{error}</div>}
            <button disabled={busy} className="group flex w-full items-center justify-center gap-2 rounded-xl bg-rose-300 px-4 py-3.5 text-[11px] font-semibold text-[#171016] transition hover:bg-rose-200 disabled:cursor-not-allowed disabled:opacity-60">{busy ? <LoaderCircle size={15} className="animate-spin" /> : <ShieldCheck size={15} />}{busy ? "Creando cuenta..." : "Crear administrador"}{!busy && <ArrowRight size={14} className="transition group-hover:translate-x-1" />}</button>
          </form>
          <div className="mt-7 flex items-start gap-2 border-t border-white/[.07] pt-5 text-[9px] leading-5 text-slate-600"><ShieldCheck size={13} className="mt-0.5 shrink-0 text-emerald-300/60" />Configuración de un solo uso · Contraseña protegida con Scrypt · Sin credenciales predeterminadas</div>
        </section>
      </div>
    </main>
  );
}
