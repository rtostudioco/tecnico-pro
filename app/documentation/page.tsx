"use client";

import Link from "next/link";
import "./documentation.css";
import { ArrowDownToLine, ArrowLeft, ArrowUpRight, BookOpen, Code2, Database, Github, Smartphone, Terminal, Monitor, Languages } from "lucide-react";
import { useLocale } from "@/components/locale-provider";

export default function DocumentationPage() {
  const { locale, setLocale } = useLocale();
  const es = locale === "es";
  const branch = "feat/complete-bilingual-ui";
  const guides = [
    { icon: BookOpen, title: es ? "Guía de usuario" : "User guide", desc: es ? "Recorrido por los módulos, flujos de soporte y conceptos del producto." : "Tour of modules, service workflows and core product concepts.", href: `https://github.com/rtostudioco/tecnico-pro/blob/${branch}/docs/USER-GUIDE.md`, tag: "PRODUCT" },
    { icon: Terminal, title: es ? "Instalación local" : "Local installation", desc: es ? "Requisitos, variables de entorno, SQLite y arranque en desarrollo." : "Requirements, environment variables, SQLite and development startup.", href: `https://github.com/rtostudioco/tecnico-pro/blob/${branch}/docs/INSTALLATION.md`, tag: "SETUP" },
    { icon: Code2, title: es ? "Arquitectura" : "Architecture", desc: es ? "Stack, capas de aplicación, persistencia y límites de seguridad." : "Application stack, layers, persistence and security boundaries.", href: `https://github.com/rtostudioco/tecnico-pro/blob/${branch}/docs/ARCHITECTURE.md`, tag: "ENGINEERING" },
    { icon: Monitor, title: es ? "Plataformas y publicación" : "Platform & release plan", desc: es ? "Estado real de Windows, Linux, Android y estrategia de distribución." : "Current Windows, Linux and Android status and distribution strategy.", href: `https://github.com/rtostudioco/tecnico-pro/blob/${branch}/docs/RELEASE-PLAN.md`, tag: "DISTRIBUTION" },
  ];
  return <main className="docs-shell">
    <nav className="docs-nav"><Link href="/product" className="docs-brand"><span>TP</span>TÉCNICO<span>PRO</span></Link><div style={{display:"flex",alignItems:"center",gap:14}}><div aria-label={es ? "Idioma" : "Language"} style={{display:"flex",gap:4}}><Languages size={14}/><button type="button" onClick={()=>setLocale("es")} aria-pressed={es}>ES</button><button type="button" onClick={()=>setLocale("en")} aria-pressed={!es}>EN</button></div><Link href="/product"><ArrowLeft size={14}/> {es ? "Volver al producto" : "Back to product"}</Link></div></nav>
    <header className="docs-hero"><div className="product-kicker">RTO STUDIO / KNOWLEDGE CENTER</div><h1>{es ? "Documentación" : "Documentation"}<span>.</span></h1><p>{es ? "Guías para instalar, operar y comprender Técnico Pro. La documentación debe reflejar el estado real del repositorio y de cada plataforma." : "Guides to install, operate and understand Técnico Pro. Documentation should reflect the actual repository and platform status."}</p><div className="docs-meta"><span><BookOpen size={14}/> {es ? "CONOCIMIENTO DEL PRODUCTO" : "PRODUCT KNOWLEDGE"}</span><span><Database size={14}/> SQLITE / LOCAL-FIRST</span></div></header>
    <section className="docs-list">{guides.map((g,i)=>{const Icon=g.icon;return <a key={g.title} href={g.href} target="_blank" rel="noreferrer" className="docs-card"><span className="docs-index">0{i+1}</span><Icon size={21}/><span className="docs-card-copy"><small>{g.tag}</small><b>{g.title}</b><em>{g.desc}</em></span><ArrowUpRight size={17}/></a>})}</section>
    <section className="docs-platforms"><div><div className="product-kicker">{es ? "RUTAS DE INSTALACIÓN" : "INSTALLATION PATHS"}</div><h2>{es ? <>Elige tu<br/>entorno.</> : <>Choose your<br/>environment.</>}</h2></div><div className="docs-platform"><Monitor/><b>Windows</b><span>{es ? "Candidato de escritorio · CI" : "Desktop candidate · CI"}</span></div><div className="docs-platform"><Terminal/><b>Linux</b><span>{es ? "Candidatos AppImage / DEB · CI" : "AppImage / DEB candidates · CI"}</span></div><div className="docs-platform"><Smartphone/><b>Android</b><span>{es ? "Base PWA · APK no disponible" : "PWA foundation · no APK"}</span></div></section>
    <footer className="docs-footer"><span>© 2026 RTO STUDIO · TÉCNICO PRO</span><a href="https://github.com/rtostudioco/tecnico-pro" target="_blank" rel="noreferrer"><Github size={14}/> Repository</a><a href="https://github.com/rtostudioco/tecnico-pro/releases" target="_blank" rel="noreferrer"><ArrowDownToLine size={14}/> Releases</a></footer>
  </main>;
}
