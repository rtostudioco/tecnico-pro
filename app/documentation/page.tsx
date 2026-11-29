import Link from "next/link";
import "./documentation.css";
import { ArrowDownToLine, ArrowLeft, ArrowUpRight, BookOpen, Code2, Database, Github, Smartphone, Terminal, Monitor } from "lucide-react";

const guides = [
  { icon: BookOpen, title: "User guide", desc: "Recorrido por los módulos, flujos de soporte y conceptos del producto.", href: "https://github.com/rtostudioco/tecnico-pro/blob/feature/itsm-ticket-asset-link-maintenance-1.4/docs/USER-GUIDE.md", tag: "PRODUCT" },
  { icon: Terminal, title: "Local installation", desc: "Requisitos, variables de entorno, SQLite y arranque en desarrollo.", href: "https://github.com/rtostudioco/tecnico-pro/blob/feature/itsm-ticket-asset-link-maintenance-1.4/docs/INSTALLATION.md", tag: "SETUP" },
  { icon: Code2, title: "Architecture", desc: "Stack, capas de aplicación, persistencia y límites de seguridad.", href: "https://github.com/rtostudioco/tecnico-pro/blob/feature/itsm-ticket-asset-link-maintenance-1.4/docs/ARCHITECTURE.md", tag: "ENGINEERING" },
  { icon: Monitor, title: "Platform & release plan", desc: "Estado real de Windows, Linux, Android y estrategia de distribución.", href: "https://github.com/rtostudioco/tecnico-pro/blob/feature/itsm-ticket-asset-link-maintenance-1.4/docs/RELEASE-PLAN.md", tag: "DISTRIBUTION" },
];
export default function DocumentationPage() {
  return <main className="docs-shell">
    <nav className="docs-nav"><Link href="/product" className="docs-brand"><span>TP</span>TÉCNICO<span>PRO</span></Link><Link href="/product"><ArrowLeft size={14}/> Volver al producto</Link></nav>
    <header className="docs-hero"><div className="product-kicker">RTO STUDIO / KNOWLEDGE CENTER</div><h1>Documentation<span>.</span></h1><p>La guía de referencia para instalar, operar y entender Técnico Pro. Documentación viva, alineada con el estado real del repositorio.</p><div className="docs-meta"><span><BookOpen size={14}/> PRODUCT KNOWLEDGE</span><span><Database size={14}/> SQLITE / LOCAL-FIRST</span></div></header>
    <section className="docs-list">{guides.map((g,i)=>{const Icon=g.icon;return <a key={g.title} href={g.href} target="_blank" rel="noreferrer" className="docs-card"><span className="docs-index">0{i+1}</span><Icon size={21}/><span className="docs-card-copy"><small>{g.tag}</small><b>{g.title}</b><em>{g.desc}</em></span><ArrowUpRight size={17}/></a>})}</section>
    <section className="docs-platforms"><div><div className="product-kicker">INSTALLATION PATHS</div><h2>Choose your<br/>environment.</h2></div><div className="docs-platform"><Monitor/><b>Windows</b><span>PowerShell · Node.js · SQLite</span></div><div className="docs-platform"><Terminal/><b>Linux</b><span>Shell · Node.js · SQLite</span></div><div className="docs-platform"><Smartphone/><b>Android</b><span>PWA from HTTPS deployment</span></div></section>
    <footer className="docs-footer"><span>© 2026 RTO STUDIO · TÉCNICO PRO</span><a href="https://github.com/rtostudioco/tecnico-pro" target="_blank" rel="noreferrer"><Github size={14}/> Repository</a><a href="https://github.com/rtostudioco/tecnico-pro/releases" target="_blank" rel="noreferrer"><ArrowDownToLine size={14}/> Releases</a></footer>
  </main>;
}