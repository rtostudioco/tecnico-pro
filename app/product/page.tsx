"use client";

import Link from "next/link";
import "./product.css";
import { Activity, ArrowRight, ArrowUpRight, BookOpen, Boxes, CheckCircle2, Cpu, Database, Download, Github, Monitor, ShieldCheck, Smartphone, Workflow, Terminal, Languages } from "lucide-react";
import { useLocale } from "@/components/locale-provider";

export default function ProductPage() {
  const { locale, setLocale } = useLocale();
  const es = locale === "es";
  const modules = [
    { icon: Activity, title: "Service Desk", copy: es ? "Incidentes, solicitudes, prioridades, SLA y actividad técnica en un solo flujo." : "Incidents, requests, priorities, SLAs and technical activity in one workflow." },
    { icon: Boxes, title: es ? "Registro de activos TI" : "IT Asset Registry", copy: es ? "Inventario de equipos, identificación, clientes, estados y trazabilidad." : "Equipment inventory, identification, customers, status and traceability." },
    { icon: Workflow, title: es ? "Órdenes de trabajo" : "Work Orders", copy: es ? "Órdenes de trabajo y ejecución operativa conectadas al soporte." : "Work orders and operational execution connected to service support." },
    { icon: Cpu, title: "AI Intelligence", copy: es ? "Diagnóstico asistido con Dify. La decisión final siempre permanece en manos humanas." : "Dify-assisted diagnostics. Final decisions always remain under human control." },
    { icon: Database, title: es ? "Base de conocimiento" : "Knowledge Base", copy: es ? "Procedimientos y conocimiento técnico reutilizable para el equipo." : "Reusable technical procedures and knowledge for the team." },
    { icon: Activity, title: es ? "Informes y analítica" : "Reports & Analytics", copy: es ? "Indicadores operativos, tendencias y visibilidad del servicio." : "Operational indicators, trends and service visibility." },
  ];
  const platforms = [
    { icon: Monitor, name: "Windows", state: es ? "Candidato de escritorio validado en CI" : "Desktop candidate validated in CI", detail: es ? "Paquete NSIS generado y probado automáticamente. La aceptación en equipos físicos y la firma de código siguen pendientes." : "NSIS package generated and automatically smoke-tested. Physical-device acceptance and code signing are still pending." },
    { icon: Terminal, name: "Linux", state: es ? "Candidatos AppImage y DEB validados en CI" : "AppImage and DEB candidates validated in CI", detail: es ? "Extracción y arranque empaquetado comprobados en CI. La instalación física y la validación por distribución siguen pendientes." : "Package extraction and packaged launch checked in CI. Physical installation and distribution-specific validation remain pending." },
    { icon: Smartphone, name: "Android", state: es ? "Base PWA" : "PWA foundation", detail: es ? "Base instalable como aplicación web tras despliegue HTTPS. APK/AAB y operaciones completas aún no están disponibles." : "Installable web-app foundation after HTTPS deployment. APK/AAB and full operational support are not yet available." },
  ];
  return <main className="product-shell">
    <nav className="product-nav">
      <Link href="/product" className="product-brand"><span className="product-mark">TP</span><span>TÉCNICO<span className="brand-accent">PRO</span><small>RTO STUDIO / PRODUCT</small></span></Link>
      <div className="product-nav-links"><a href="#platform">{es ? "Plataformas" : "Platforms"}</a><a href="#modules">{es ? "Capacidades" : "Capabilities"}</a><Link href="/documentation">{es ? "Documentación" : "Documentation"}</Link></div>
      <div style={{display:"flex",alignItems:"center",gap:8}}><div aria-label={es ? "Idioma" : "Language"} style={{display:"flex",gap:4}}><Languages size={14}/><button type="button" onClick={()=>setLocale("es")} aria-pressed={es}>ES</button><button type="button" onClick={()=>setLocale("en")} aria-pressed={!es}>EN</button></div><Link className="product-nav-cta" href="/">{es ? "Abrir workspace" : "Open workspace"} <ArrowUpRight size={15}/></Link></div>
    </nav>
    <section className="product-hero">
      <div className="hero-orbit orbit-one"/><div className="hero-orbit orbit-two"/>
      <div className="hero-copy">
        <div className="product-kicker"><span className="status-pulse"/> RTO STUDIO · PRODUCT DEVELOPMENT</div>
        <h1>{es ? <>Tecnología<br/><em>bajo control.</em></> : <>Technology<br/><em>under control.</em></>}</h1>
        <p className="hero-lede">{es ? "El centro de operaciones para equipos de TI que necesitan claridad, trazabilidad y control sobre cada servicio, activo e incidencia." : "An operations center for IT teams that need clarity, traceability and control over every service, asset and incident."}</p>
        <div className="hero-actions"><Link className="hero-primary" href="/">{es ? "Entrar al workspace" : "Enter workspace"} <ArrowRight size={16}/></Link><Link className="hero-secondary" href="/documentation">{es ? "Explorar documentación" : "Explore documentation"} <BookOpen size={15}/></Link></div>
        <div className="hero-proof"><span><CheckCircle2 size={14}/> Local-first</span><span><CheckCircle2 size={14}/> SQLite</span><span><CheckCircle2 size={14}/> AI-assisted, human-led</span></div>
      </div>
      <div className="hero-visual" aria-label={es ? "Vista conceptual del centro de operaciones Técnico Pro" : "Conceptual view of Técnico Pro operations center"}>
        <div className="visual-top"><span>TP / COMMAND CENTER · CONCEPT UI</span><span className="visual-live"><i/> LOCAL SYSTEM</span></div>
        <div className="visual-heading"><div><small>OPERATIONAL OVERVIEW</small><strong>{es ? "Sala de control" : "Control room"}<span>.</span></strong></div><span className="visual-date">SYSTEM / 01</span></div>
        <div className="visual-metrics"><div><small>OPEN TICKETS</small><b>024</b><i className="metric-line line-wine"/></div><div><small>IN RESOLUTION</small><b>008</b><i className="metric-line line-blue"/></div><div><small>ACTIVE ASSETS</small><b>136</b><i className="metric-line line-green"/></div></div>
        <div className="visual-grid"><div className="visual-chart"><div className="chart-title">{es ? "ACTIVIDAD DEL SERVICIO" : "SERVICE ACTIVITY"} <span>{es ? "ÚLTIMOS 7 DÍAS" : "LAST 7 DAYS"}</span></div><div className="chart-bars">{[36,54,44,78,58,92,68,84,48,72,98,62,76,88,58,72].map((n,i)=><i key={i} style={{height:n+"%"}}/>)}</div><div className="chart-days"><span>MON</span><span>WED</span><span>FRI</span><span>SUN</span></div></div><div className="visual-feed"><div className="chart-title">{es ? "COLA EN VIVO" : "LIVE QUEUE"} <span>03 EVENTS</span></div><div className="feed-row"><i className="feed-dot dot-red"/><span><b>INC-1048</b><small>{es ? "Incidente crítico" : "Critical incident"}</small></span><em>NOW</em></div><div className="feed-row"><i className="feed-dot dot-blue"/><span><b>AST-0021</b><small>{es ? "Activo asignado" : "Asset assigned"}</small></span><em>2M</em></div><div className="feed-row"><i className="feed-dot dot-green"/><span><b>SLA-0092</b><small>{es ? "Dentro del objetivo" : "Within target"}</small></span><em>5M</em></div></div></div>
        <div className="visual-foot"><span>RTO STUDIO / SAMPLE DATA · CONCEPT VISUAL</span><span>01 — 04</span></div>
      </div>
      <div className="hero-index">01 <span>—</span> SYSTEM OVERVIEW</div>
    </section>
    <section className="product-strip"><span>{es ? "DISEÑADO PARA OPERACIONES TI" : "BUILT FOR IT OPERATIONS"}</span><strong>Service management</strong><i/><strong>Asset intelligence</strong><i/><strong>{es ? "Visibilidad operativa" : "Operational visibility"}</strong><i/><strong>Human-led AI</strong></section>
    <section className="product-section" id="modules"><div className="section-heading"><div><div className="product-kicker">01 / PLATFORM CAPABILITIES</div><h2>{es ? <>Un workspace.<br/><em>Operaciones conectadas.</em></> : <>One workspace.<br/><em>Connected operations.</em></>}</h2></div><p>{es ? "Desde la primera solicitud hasta el activo involucrado y su historial: cada módulo comparte contexto y reduce el trabajo fragmentado." : "From the first request to the related asset and its history: every module shares context and reduces fragmented work."}</p></div>
      <div className="module-grid">{modules.map((item,index)=>{const Icon=item.icon;return <article className="module-card" key={item.title}><div className="module-top"><span>0{index+1}</span><Icon size={20}/></div><h3>{item.title}</h3><p>{item.copy}</p><span className="module-arrow"><ArrowUpRight size={16}/></span></article>})}</div>
    </section>
    <section className="product-manifesto"><div className="manifesto-mark">“</div><p>{es ? <>La tecnología debe hacer las operaciones <em>visibles, responsables y más fáciles de mejorar.</em></> : <>Technology should make operations <em>visible, accountable and easier to improve.</em></>}</p><span>RTO STUDIO / PRODUCT PRINCIPLE 001</span></section>
    <section className="product-section platform-section" id="platform"><div className="section-heading"><div><div className="product-kicker">02 / DEPLOYMENT</div><h2>{es ? <>Tu entorno.<br/><em>Tu modelo operativo.</em></> : <>Your environment.<br/><em>Your operating model.</em></>}</h2></div><p>{es ? "La arquitectura prioriza el uso local y la propiedad de los datos. Los paquetes públicos llegarán después de completar las pruebas físicas, de persistencia y actualización." : "The architecture prioritizes local use and data ownership. Public packages will follow physical-device, persistence and upgrade validation."}</p></div>
      <div className="platform-grid">{platforms.map((item)=>{const Icon=item.icon;return <article className="platform-card" key={item.name}><Icon size={22}/><h3>{item.name}</h3><span className="platform-state">{item.state}</span><p>{item.detail}</p></article>})}</div>
      <div className="platform-note"><ShieldCheck size={17}/><p><b>{es ? "Transparencia de publicación." : "Release transparency."}</b> {es ? "No mostramos instaladores ficticios. Consulta el estado real de versiones y artefactos en GitHub Actions y Releases." : "We do not display fictional installers. Check the actual status of builds and artifacts in GitHub Actions and Releases."}</p><a href="https://github.com/rtostudioco/tecnico-pro/actions" target="_blank" rel="noreferrer">{es ? "Ver compilaciones" : "View builds"} <ArrowUpRight size={14}/></a></div>
    </section>
    <section className="product-download"><div><div className="product-kicker">03 / GET STARTED</div><h2>{es ? <>Comienza por el<br/><em>núcleo operativo.</em></> : <>Start with the<br/><em>operational core.</em></>}</h2><p>{es ? "Explora el código y consulta la guía para conocer los requisitos y el estado de cada plataforma." : "Explore the source and read the guide for platform requirements and current status."}</p></div><div className="download-links"><a href="https://github.com/rtostudioco/tecnico-pro" target="_blank" rel="noreferrer"><Github size={18}/><span><b>{es ? "Código fuente" : "Source code"}</b><small>{es ? "Repositorio del proyecto" : "Project repository"}</small></span><ArrowUpRight size={16}/></a><Link href="/documentation"><BookOpen size={18}/><span><b>{es ? "Documentación" : "Documentation"}</b><small>{es ? "Instalación, módulos y arquitectura" : "Installation, modules and architecture"}</small></span><ArrowUpRight size={16}/></Link><a href="https://github.com/rtostudioco/tecnico-pro/releases" target="_blank" rel="noreferrer"><Download size={18}/><span><b>Releases</b><small>{es ? "Versiones públicas y artefactos" : "Public versions and artifacts"}</small></span><ArrowUpRight size={16}/></a></div></section>
    <footer className="product-footer"><Link href="/product" className="product-brand"><span className="product-mark">TP</span><span>TÉCNICO<span className="brand-accent">PRO</span><small>RTO STUDIO</small></span></Link><span>IT OPERATIONS & INTELLIGENCE</span><span>© 2026 RTO STUDIO</span></footer>
  </main>;
}
