"use client";

import { useEffect, useState } from "react";
import { Activity, AlertTriangle, Gauge, Headphones, RefreshCw } from "lucide-react";
import { useLocale } from "@/components/locale-provider";

type Metrics = {
  openTickets: number;
  inProgressTickets: number;
  criticalTickets: number;
  overdueTickets: number;
  activeAssets: number;
  totalTickets: number;
  resolvedTickets: number;
  slaCompliance: number | null;
};

const initialMetrics: Metrics = {
  openTickets: 0,
  inProgressTickets: 0,
  criticalTickets: 0,
  overdueTickets: 0,
  activeAssets: 0,
  totalTickets: 0,
  resolvedTickets: 0,
  slaCompliance: null,
};

export default function LiveMetrics() {
  const { locale } = useLocale();
  const es = locale === "es";
  const [metrics, setMetrics] = useState<Metrics>(initialMetrics);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadMetrics() {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/dashboard/metrics", { cache: "no-store" });
      if (!response.ok) throw new Error(es ? "No se pudieron cargar las métricas." : "Unable to load metrics.");
      const payload = await response.json();
      setMetrics(payload.metrics);
    } catch {
      setError(es ? "Métricas temporalmente no disponibles" : "Metrics temporarily unavailable");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadMetrics();
  }, []);

  const cards = [
    { label: es ? "Tickets abiertos" : "Open tickets", value: String(metrics.openTickets), detail: es ? "Pendientes de atención" : "Awaiting attention", icon: Headphones, glow: "rgba(139,49,82,.17)" },
    { label: es ? "En resolución" : "In progress", value: String(metrics.inProgressTickets), detail: es ? "Trabajo en curso" : "Active work", icon: Activity, glow: "rgba(36,117,185,.16)" },
    { label: es ? "Tickets críticos" : "Critical tickets", value: String(metrics.criticalTickets), detail: metrics.overdueTickets + (es ? " fuera de SLA" : " overdue against SLA"), icon: AlertTriangle, glow: "rgba(190,55,70,.17)" },
    { label: es ? "Cumplimiento SLA" : "SLA compliance", value: metrics.slaCompliance === null ? "—" : metrics.slaCompliance + "%", detail: metrics.resolvedTickets + (es ? " tickets resueltos evaluados" : " resolved tickets evaluated"), icon: Gauge, glow: "rgba(22,134,90,.15)" },
  ];

  return (
    <section className="mb-5">
      <div className="mb-2 flex items-center justify-between">
        <span className="eyebrow">LIVE OPERATIONS · SQLITE</span>
        <button className="action flex items-center gap-2" onClick={() => void loadMetrics()} disabled={loading}>
          <RefreshCw size={12} className={loading ? "animate-spin" : ""} />
          {es ? "Actualizar" : "Refresh"}
        </button>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-live="polite">
        {cards.map(({ label, value, detail, icon: Icon, glow }) => (
          <div className="panel metric reveal" key={label} style={{ "--glow": glow } as React.CSSProperties}>
            <div className="relative z-10 flex items-center justify-between">
              <span className="eyebrow">{label}</span>
              <span className="grid h-8 w-8 place-items-center rounded-lg border border-white/[.07] bg-white/[.035]"><Icon size={15} /></span>
            </div>
            <div className="relative z-10 mt-4 text-[27px] font-semibold tracking-tight">{loading ? "…" : value}</div>
            <div className="relative z-10 mt-1 text-[10px] text-slate-500">{loading ? (es ? "Consultando base de datos" : "Querying database") : detail}</div>
          </div>
        ))}
      </div>
      {error && <p className="mt-2 text-[10px] text-rose-300">{error}</p>}
      <p className="mt-2 text-[9px] text-slate-600">{es ? "Datos operativos en vivo. El SLA actual usa minutos corridos, no horario laboral." : "Live operational data. Current SLA calculations use elapsed minutes, not business hours."}</p>
    </section>
  );
}
