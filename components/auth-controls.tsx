"use client";

import { useEffect, useState } from "react";
import { LogOut, ShieldCheck } from "lucide-react";

type SessionUser = { id: string; name: string; email: string; role: string };

export default function AuthControls() {
  const [user, setUser] = useState<SessionUser | null>(null);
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
  if (!user) return null;
  return <div className="fixed right-4 top-4 z-[90] flex items-center gap-2 rounded-full border border-white/10 bg-[#11151c]/95 py-1.5 pl-2.5 pr-2 shadow-xl backdrop-blur-xl sm:right-6 sm:top-5">
    <div className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-300/10 text-emerald-200"><ShieldCheck size={13}/></div>
    <div className="hidden min-w-0 sm:block"><div className="max-w-[130px] truncate text-[9px] font-semibold text-slate-200">{user.name}</div><div className="text-[8px] uppercase tracking-wider text-slate-500">{user.role}</div></div>
    <button onClick={async()=>{await fetch("/api/auth/logout",{method:"POST"});window.location.assign("/login");}} className="ml-1 flex h-7 w-7 items-center justify-center rounded-full text-slate-400 transition hover:bg-rose-300/10 hover:text-rose-200" title="Cerrar sesión" aria-label="Cerrar sesión"><LogOut size={13}/></button>
  </div>;
}
