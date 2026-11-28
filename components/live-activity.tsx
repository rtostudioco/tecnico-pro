"use client";

import { useEffect, useState } from "react";
import { Activity, RefreshCw } from "lucide-react";

type ActivityDay = { date: string; count: number; label: string };
type ActivityPayload = { days: ActivityDay[]; total: number; generatedAt: string; metric: string };

export default function LiveActivity() {
  const [data, setData] = useState<ActivityPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadActivity() {
    setError("");
    try {
      const response = await fetch("/api/dashboard/activity", { cache: "no-store" });
      if (!response.ok) throw new Error("No se pudo cargar la actividad.");
      setData(await response.json());
    } catch {
      setError("Actividad temporalmente no disponible");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadActivity();
    const interval = window.setInterval(() => void loadActivity(), 60_000);
    return () => window.clearInterval(interval);
  }, []);

  const max = Math.max(1, ...(data?.days ?? []).map((day) => day.count));

  return (
    <div className="panel reveal p-5">
      <div className="mb-5 flex items-center justify-between gap-3">
        <div>
          <div className="eyebrow">SERVICE PERFORMANCE</div>
          <h3 className="mt-1 text-[14px] font-semibold">Actividad de soporte</h3>
          <p className="mt-1 text-[9px] text-slate-500">Tickets registrados · últimos 7 días</p>
        </div>
        <button className="action flex items-center gap-1.5" onClick={() => void loadActivity()} aria-label="Actualizar actividad">
          <RefreshCw size={12} /> Actualizar
        </button>
      </div>
      <div className="flex h-40 items-end gap-3 border-b border-white/[.07] px-1 pb-2">
        {(data?.days ?? []).map((day) => (
          <div key={day.date} className="group flex h-full flex-1 flex-col items-center justify-end gap-2" title={`${day.count} tickets · ${day.date}`}>
            <span className="text-[9px] tabular-nums text-slate-400">{day.count}</span>
            <div className="flex w-full flex-1 items-end">
              <div className="bar w-full rounded-t-sm transition-all duration-500" style={{ height: `${day.count === 0 ? 3 : Math.max(8, (day.count / max) * 100)}%`, opacity: day.count === 0 ? 0.18 : 0.48 + (day.count / max) * 0.5 }} />
            </div>
            <span className="text-[9px] text-slate-500">{day.label}</span>
          </div>
        ))}
        {!data && loading && <div className="m-auto flex items-center gap-2 text-[10px] text-slate-500"><Activity size={13} className="animate-pulse" />Cargando actividad…</div>}
      </div>
      <div className="mt-4 flex items-center justify-between gap-3 text-[10px]">
        {error ? <span className="text-rose-300">{error}</span> : <span className="text-slate-400">Total del periodo: <strong className="text-slate-200">{data?.total ?? "—"}</strong> tickets</span>}
        <span className="text-slate-600">{data ? "SQLite · En vivo" : "Esperando datos"}</span>
      </div>
    </div>
  );
}
