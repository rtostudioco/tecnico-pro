import Link from "next/link";
import "./product.css";
import { Activity, ArrowRight, ArrowUpRight, BookOpen, Boxes, CheckCircle2, Cpu, Database, Download, Github, Monitor, ShieldCheck, Smartphone, Workflow, Terminal } from "lucide-react";

const modules = [
  { icon: Activity, title: "Service Desk", copy: "Incidentes, solicitudes, prioridades, SLA y actividad técnica en un solo flujo." },
  { icon: Boxes, title: "IT Asset Registry", copy: "Inventario de equipos, identificación, clientes, estados y trazabilidad." },
  { icon: Workflow, title: "Work Orders", copy: "Órdenes de trabajo y ejecución operativa conectadas al soporte." },
  { icon: Cpu, title: "AI Intelligence", copy: "Diagnóstico asistido con Dify. La decisión final siempre permanece en manos humanas." },
  { icon: Database, title: "Knowledge Base", copy: "Procedimientos y conocimiento técnico reutilizable para el equipo." },
  { icon: Activity, title: "Reports & Analytics", copy: "Indicadores operativos, tendencias y visibilidad del servicio." },
];
const platforms = [
  { icon: Monitor, name: "Windows", state: "Local runtime available", detail: "Ejecuta el workspace con Node.js y SQLite. Instalador nativo en preparación." },
  { icon: Terminal, name: "Linux", state: "Local runtime available", detail: "Compatible con entornos Linux que soporten Node.js. Paquete nativo en preparación." },
  { icon: Smartphone, name: "Android", state: "PWA shell foundation", detail: "Base instalable como web app tras despliegue HTTPS; operaciones completas pendientes de autenticación de producción. APK/AAB aún no disponible." },
];

export default function ProductPage() {
  return <main className="product-shell">
    <nav className="product-nav">
      <Link href="/product" className="product-brand"><span className="product-mark">TP</span><span>TÉCNICO<span className="brand-accent">PRO</span><small>RTO STUDIO / PRODUCT</small></span></Link>
      <div className="product-nav-links"><a href="#platform">Plataformas</a><a href="#modules">Capacidades</a><Link href="/documentation">Documentación</Link></div>
      <Link className="product-nav-cta" href="/">Abrir workspace <ArrowUpRight size={15}/></Link>
    </nav>
    <section className="product-hero">
      <div className="hero-orbit orbit-one"/><div className="hero-orbit orbit-two"/>
      <div className="hero-copy">
        <div className="product-kicker"><span className="status-pulse"/> RTO STUDIO · PRODUCT DEVELOPMENT</div>
        <h1>Technology<br/><em>under control.</em></h1>
        <p className="hero-lede">El centro de operaciones para equipos de TI que necesitan claridad, trazabilidad y control sobre cada servicio, activo e incidencia.</p>
        <div className="hero-actions"><Link className="hero-primary" href="/">Entrar al workspace <ArrowRight size={16}/></Link><Link className="hero-secondary" href="/documentation">Explorar documentación <BookOpen size={15}/></Link></div>
        <div className="hero-proof"><span><CheckCircle2 size={14}/> Local-first</span><span><CheckCircle2 size={14}/> SQLite</span><span><CheckCircle2 size={14}/> AI-assisted, human-led</span></div>
      </div>
      <div className="hero-visual" aria-label="Vista conceptual del centro de operaciones Técnico Pro">
        <div className="visual-top"><span>TP / COMMAND CENTER · CONCEPT UI</span><span className="visual-live"><i/> LOCAL SYSTEM</span></div>
        <div className="visual-heading"><div><small>OPERATIONAL OVERVIEW</small><strong>Control room<span>.</span></strong></div><span className="visual-date">SYSTEM / 01</span></div>
        <div className="visual-metrics"><div><small>OPEN TICKETS</small><b>024</b><i className="metric-line line-wine"/></div><div><small>IN RESOLUTION</small><b>008</b><i className="metric-line line-blue"/></div><div><small>ACTIVE ASSETS</small><b>136</b><i className="metric-line line-green"/></div></div>
        <div className="visual-grid">
          <div className="visual-chart"><div className="chart-title">SERVICE ACTIVITY <span>LAST 7 DAYS</span></div><div className="chart-bars">{[36,54,44,78,58,92,68,84,48,72,98,62,76,88,58,72].map((n,i)=><i key={i} style={{height:n+"%"}}/>)}</div><div className="chart-days"><span>MON</span><span>WED</span><span>FRI</span><span>SUN</span></div></div>
          <div className="visual-feed"><div className="chart-title">LIVE QUEUE <span>03 EVENTS</span></div><div className="feed-row"><i className="feed-dot dot-red"/><span><b>INC-1048</b><small>Critical incident</small></span><em>NOW</em></div><div className="feed-row"><i className="feed-dot dot-blue"/><span><b>AST-0021</b><small>Asset assigned</small></span><em>2M</em></div><div className="feed-row"><i className="feed-dot dot-green"/><span><b>SLA-0092</b><small>Within target</small></span><em>5M</em></div></div>
        </div>
        <div className="visual-foot"><span>RTO STUDIO / SAMPLE DATA · CONCEPT VISUAL</span><span>01 — 04</span></div>
      </div>
      <div className="hero-index">01 <span>—</span> SYSTEM OVERVIEW</div>
    </section>
    <section className="product-strip"><span>BUILT FOR IT OPERATIONS</span><strong>Service management</strong><i/><strong>Asset intelligence</strong><i/><strong>Operational visibility</strong><i/><strong>Human-led AI</strong></section>
    <section className="product-section" id="modules">
      <div className="section-heading"><div><div className="product-kicker">01 / PLATFORM CAPABILITIES</div><h2>One workspace.<br/><em>Connected operations.</em></h2></div><p>De la primera solicitud hasta el activo involucrado y su historial: cada módulo debe compartir contexto y reducir el trabajo fragmentado.</p></div>
      <div className="module-grid">{modules.map((item,index)=>{const Icon=item.icon;return <article className="module-card" key={item.title}><div className="module-top"><span>0{index+1}</span><Icon size={20}/></div><h3>{item.title}</h3><p>{item.copy}</p><span className="module-arrow"><ArrowUpRight size={16}/></span></article>})}</div>
    </section>
    <section className="product-manifesto"><div className="manifesto-mark">“</div><p>Technology should make operations <em>visible, accountable and easier to improve.</em></p><span>RTO STUDIO / PRODUCT PRINCIPLE 001</span></section>
    <section className="product-section platform-section" id="platform">
      <div className="section-heading"><div><div className="product-kicker">02 / DEPLOYMENT</div><h2>Your environment.<br/><em>Your operating model.</em></h2></div><p>La arquitectura prioriza el uso local y la propiedad de los datos. La distribución nativa se publicará después de validar empaquetado, persistencia y actualizaciones.</p></div>
      <div className="platform-grid">{platforms.map((item)=>{const Icon=item.icon;return <article className="platform-card" key={item.name}><Icon size={22}/><h3>{item.name}</h3><span className="platform-state">{item.state}</span><p>{item.detail}</p></article>})}</div>
      <div className="platform-note"><ShieldCheck size={17}/><p><b>Release transparency.</b> No mostramos instaladores ficticios. Consulta el estado real de compilaciones y versiones en GitHub Releases.</p><a href="https://github.com/rtostudioco/tecnico-pro/releases" target="_blank" rel="noreferrer">Ver releases <ArrowUpRight size={14}/></a></div>
    </section>
    <section className="product-download">
      <div><div className="product-kicker">03 / GET STARTED</div><h2>Start with the<br/><em>operational core.</em></h2><p>Explora el código, prepara tu entorno local y consulta la guía para conocer los requisitos y el estado de cada plataforma.</p></div>
      <div className="download-links"><a href="https://github.com/rtostudioco/tecnico-pro" target="_blank" rel="noreferrer"><Github size={18}/><span><b>Source code</b><small>Repositorio público</small></span><ArrowUpRight size={16}/></a><Link href="/documentation"><BookOpen size={18}/><span><b>Documentation</b><small>Instalación, módulos y arquitectura</small></span><ArrowUpRight size={16}/></Link><a href="https://github.com/rtostudioco/tecnico-pro/releases" target="_blank" rel="noreferrer"><Download size={18}/><span><b>Releases</b><small>Versiones y artefactos publicados</small></span><ArrowUpRight size={16}/></a></div>
    </section>
    <footer className="product-footer"><Link href="/product" className="product-brand"><span className="product-mark">TP</span><span>TÉCNICO<span className="brand-accent">PRO</span><small>RTO STUDIO</small></span></Link><span>IT OPERATIONS & INTELLIGENCE</span><span>© 2026 RTO STUDIO</span></footer>
  </main>;
}
