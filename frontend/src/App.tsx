import { Activity, Bot, Boxes, ClipboardList, HardDrive, LayoutDashboard, Settings, ShieldCheck, Wrench } from "lucide-react";

const navigation = [
  { label: "Panel general", icon: LayoutDashboard, active: true },
  { label: "Solicitudes", icon: ClipboardList },
  { label: "Activos TI", icon: HardDrive },
  { label: "Inventario", icon: Boxes },
  { label: "Mantenimiento", icon: Wrench },
  { label: "Seguridad", icon: ShieldCheck },
];

function App() {
  return (
    <main className="app-shell">
      <aside className="sidebar">
        <div className="brand"><span className="brand-mark">TP</span><div><strong>TÉCNICO PRO</strong><small>RTO STUDIO / IT OPERATIONS</small></div></div>
        <div className="workspace-label">WORKSPACE</div>
        <nav>{navigation.map(({ label, icon: Icon, active }) => <a className={active ? "nav-item active" : "nav-item"} href="#" key={label}><Icon size={17} />{label}</a>)}</nav>
        <div className="sidebar-bottom"><a className="nav-item" href="#"><Settings size={17}/>Configuración</a><div className="profile"><div className="avatar">RTO</div><div><strong>RTO Studio</strong><small>Administrador</small></div></div></div>
      </aside>
      <section className="main-area">
        <header className="topbar"><div><span className="eyebrow">IT SERVICE MANAGEMENT</span><h1>Panel general</h1></div><div className="topbar-right"><span className="system-status"><i/>Sistema local</span><button className="icon-button" aria-label="Asistente IA"><Bot size={19}/></button></div></header>
        <div className="content">
          <section className="welcome"><div><span className="eyebrow green">CONTROL CENTER / 001</span><h2>La operación, <em>bajo control.</em></h2><p>Centraliza soporte, infraestructura y operaciones TI desde un solo espacio.</p></div><div className="welcome-art"><Activity size={76} strokeWidth={1}/><span>RTO / SYSTEMS</span></div></section>
          <div className="section-heading"><div><span className="eyebrow">OVERVIEW</span><h3>Estado operativo</h3></div><span className="muted">Vista inicial · Datos de demostración no conectados</span></div>
          <div className="metric-grid"><article className="metric"><span>Solicitudes abiertas</span><strong>—</strong><small>Conecta el módulo de solicitudes</small></article><article className="metric"><span>Activos registrados</span><strong>—</strong><small>Inventario pendiente de configurar</small></article><article className="metric"><span>Mantenimientos</span><strong>—</strong><small>Planificación pendiente</small></article><article className="metric"><span>Alertas críticas</span><strong>—</strong><small>Sin fuentes conectadas</small></article></div>
          <div className="lower-grid"><article className="panel"><div className="panel-heading"><div><span className="eyebrow">WORK QUEUE</span><h3>Actividad reciente</h3></div><ClipboardList size={18}/></div><div className="empty-state"><div className="empty-icon"><ClipboardList size={22}/></div><strong>Tu operación comienza aquí</strong><p>Cuando habilitemos solicitudes e incidencias, aparecerán aquí.</p></div></article><article className="panel assistant-panel"><div className="panel-heading"><div><span className="eyebrow green">DIFY AI CONNECTOR</span><h3>Asistente Técnico</h3></div><Bot size={20}/></div><p>Consulta procedimientos, analiza errores y recibe orientación técnica con supervisión humana.</p><div className="connector-state"><span className="status-dot"/>Integración pendiente de configurar</div><button className="primary-button" disabled>Configurar asistente próximamente</button></article></div>
          <footer>© 2026 RTO STUDIO <span>LOCAL-FIRST · HUMAN-APPROVED · AI-ASSISTED</span></footer>
        </div>
      </section>
    </main>
  );
}

export default App;
