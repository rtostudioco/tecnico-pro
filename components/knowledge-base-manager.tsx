"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useLocale } from "./locale-provider";
import { ArrowLeft, BookOpen, Check, ChevronDown, ChevronUp, FilePenLine, LoaderCircle, Plus, RefreshCw, Search, ShieldCheck } from "lucide-react";

type Status = "DRAFT" | "PUBLISHED" | "ARCHIVED";
type Article = { id: string; slug: string; title: string; summary: string; content: string; category: string; tags: string | null; status: Status; publishedAt: string | null; createdAt: string; updatedAt: string; authorId: string; author: { id: string; name: string; role: string } };
type User = { id: string; name: string; role: string };
const statusNameEn: Record<Status,string> = { DRAFT:"Draft", PUBLISHED:"Published", ARCHIVED:"Archived" };
const statusNameEs: Record<Status,string> = { DRAFT:"Borrador", PUBLISHED:"Publicado", ARCHIVED:"Archivado" };
const field = "mt-1.5 w-full rounded-xl border border-white/10 bg-[#171b23] px-3 py-2.5 text-[10px] text-white outline-none focus:border-emerald-300/40";
const dateLabel = (value:string, locale: "es" | "en") => new Intl.DateTimeFormat(locale === "es" ? "es-CO" : "en-US",{dateStyle:"medium"}).format(new Date(value));

export default function KnowledgeBaseManager() {
  const { locale } = useLocale();
  const es = locale === "es";
  const statusName = es ? statusNameEs : statusNameEn;
  const [articles,setArticles] = useState<Article[]>([]);
  const [user,setUser] = useState<User|null>(null);
  const [loading,setLoading] = useState(true);
  const [saving,setSaving] = useState(false);
  const [showEditor,setShowEditor] = useState(false);
  const [editingId,setEditingId] = useState("");
  const [expandedId,setExpandedId] = useState("");
  const [query,setQuery] = useState("");
  const [category,setCategory] = useState("ALL");
  const [error,setError] = useState("");
  const [notice,setNotice] = useState("");
  const [form,setForm] = useState({title:"",summary:"",content:"",category:"General",tags:""});

  async function load() {
    setLoading(true);setError("");
    try {
      const response=await fetch("/api/knowledge-base",{cache:"no-store"});
      const payload=await response.json().catch(()=>({}));
      if(!response.ok) throw new Error(payload.message??payload.error??(es ? "No fue posible cargar la base de conocimiento." : "Could not load the knowledge base."));
      setArticles(payload.articles??[]);setUser(payload.currentUser??null);
    } catch(cause) {setError(cause instanceof Error?cause.message:(es ? "Error de conexión." : "Connection error."));}
    finally {setLoading(false);}
  }
  useEffect(()=>{void load();},[]);

  const categories=useMemo(()=>["ALL",...Array.from(new Set(articles.map(a=>a.category))).sort()],[articles]);
  const filtered=useMemo(()=>articles.filter(a=>(category==="ALL"||a.category===category)&&[a.title,a.summary,a.content,a.category,a.tags??""].join(" ").toLowerCase().includes(query.toLowerCase())),[articles,category,query]);
  const canEdit=(article:Article)=>user?.role==="ADMIN"||(article.authorId===user?.id&&article.status==="DRAFT");

  function startCreate(){setEditingId("");setForm({title:"",summary:"",content:"",category:"General",tags:""});setShowEditor(true);setError("");}
  function startEdit(article:Article){setEditingId(article.id);setForm({title:article.title,summary:article.summary,content:article.content,category:article.category,tags:article.tags??""});setShowEditor(true);setError("");}

  async function saveArticle(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();setSaving(true);setError("");setNotice("");
    try {
      const response=await fetch("/api/knowledge-base",{
        method:editingId?"PATCH":"POST",
        headers:{"Content-Type":"application/json"},
        body:JSON.stringify(editingId?{id:editingId,...form}:form),
      });
      const payload=await response.json().catch(()=>({}));
      if(!response.ok) throw new Error(payload.message??payload.error??(es ? "No fue posible guardar el artículo." : "Could not save the article."));
      setShowEditor(false);setEditingId("");setNotice(editingId?"Article updated.":"Draft article created.");await load();
    } catch(cause) {setError(cause instanceof Error?cause.message:(es ? "Error al guardar." : "Save failed."));}
    finally {setSaving(false);}
  }

  async function setStatus(article:Article,status:Status) {
    setError("");setNotice("");
    try {
      const response=await fetch("/api/knowledge-base",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({id:article.id,status})});
      const payload=await response.json().catch(()=>({}));
      if(!response.ok) throw new Error(payload.message??payload.error??(es ? "No fue posible cambiar el estado." : "Could not update the article status."));
      setNotice(status==="PUBLISHED"?"Article published.":"Article archived.");await load();
    } catch(cause) {setError(cause instanceof Error?cause.message:"Error al actualizar.");}
  }

  return <div className="min-h-screen bg-[#0b0e13] px-4 py-8 text-white sm:px-8"><div className="mx-auto max-w-6xl">
    <header className="mb-8 flex flex-wrap items-end justify-between gap-4"><div><Link href="/" className="mb-4 inline-flex items-center gap-2 text-[10px] text-slate-500 hover:text-white"><ArrowLeft size={13}/>{es ? "Centro de operaciones" : "Command Center"}</Link><div className="flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-xl border border-emerald-300/20 bg-emerald-300/[.07] text-emerald-200"><BookOpen size={19}/></div><div><div className="text-[9px] tracking-[.2em] text-emerald-300">INTELLIGENCE / KNOWLEDGE</div><h1 className="mt-1 text-[23px] font-semibold tracking-tight">{es ? "Base de conocimiento" : "Knowledge Base"}</h1></div></div><p className="mt-3 text-[11px] text-slate-500">{es ? "Documenta soluciones reutilizables, procedimientos operativos y conocimiento técnico." : "Capture repeatable fixes, operational procedures and technical knowledge."}</p></div><div className="flex gap-2"><button onClick={()=>void load()} className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[.04] px-3 py-2.5 text-[10px] text-slate-300 hover:bg-white/[.08]"><RefreshCw size={13}/>{es ? "Actualizar" : "Refresh"}</button><button onClick={startCreate} className="flex items-center gap-2 rounded-xl bg-emerald-300 px-3 py-2.5 text-[10px] font-semibold text-[#07130f] hover:bg-emerald-200"><Plus size={14}/>{es ? "Nuevo artículo" : "New article"}</button></div></header>
    <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-3"><div className="rounded-2xl border border-white/[.07] bg-white/[.025] p-4"><div className="text-[9px] tracking-widest text-slate-500">{es ? "ARTÍCULOS VISIBLES" : "VISIBLE ARTICLES"}</div><div className="mt-2 text-2xl font-semibold">{articles.length.toString().padStart(2,"0")}</div></div><div className="rounded-2xl border border-white/[.07] bg-white/[.025] p-4"><div className="text-[9px] tracking-widest text-slate-500">{es ? "PUBLICADOS" : "PUBLISHED"}</div><div className="mt-2 text-2xl font-semibold">{articles.filter(a=>a.status==="PUBLISHED").length.toString().padStart(2,"0")}</div></div><div className="rounded-2xl border border-white/[.07] bg-white/[.025] p-4"><div className="text-[9px] tracking-widest text-slate-500">{es ? "MIS BORRADORES" : "MY DRAFTS"}</div><div className="mt-2 text-2xl font-semibold">{articles.filter(a=>a.status==="DRAFT"&&a.authorId===user?.id).length.toString().padStart(2,"0")}</div></div></div>
    {notice&&<div className="mb-4 rounded-xl border border-emerald-400/20 bg-emerald-400/[.06] px-4 py-3 text-[10px] text-emerald-100">{notice}</div>}
    {error&&<div role="alert" className="mb-4 rounded-xl border border-rose-400/20 bg-rose-400/[.06] px-4 py-3 text-[10px] text-rose-200">{error}</div>}
    {showEditor&&<section className="mb-5 rounded-2xl border border-white/[.08] bg-[#11151c] p-5"><div className="mb-4 flex items-center justify-between"><div><div className="text-[9px] tracking-[.2em] text-emerald-300">{es ? "EDICIÓN DE CONOCIMIENTO" : "KNOWLEDGE AUTHORING"}</div><h2 className="mt-1 text-[14px] font-semibold">{editingId ? (es ? "Editar artículo" : "Edit article") : (es ? "Crear borrador de conocimiento" : "Create knowledge draft")}</h2></div><span className="rounded-md border border-amber-300/20 bg-amber-300/[.06] px-2 py-1 text-[8px] text-amber-200">{es ? "PRIMERO BORRADOR" : "DRAFT FIRST"}</span></div><form onSubmit={saveArticle} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <label className="text-[9px] text-slate-400 sm:col-span-2">{es ? "TÍTULO" : "TITLE"}<input required minLength={5} maxLength={180} value={form.title} onChange={e=>setForm({...form,title:e.target.value})} className={field} placeholder={es ? "p. ej., diagnosticar fallos de resolución DNS en Windows" : "e.g. Diagnose DNS resolution failures on Windows"}/></label>
      <label className="text-[9px] text-slate-400 sm:col-span-2">{es ? "RESUMEN" : "SUMMARY"}<input required minLength={10} maxLength={320} value={form.summary} onChange={e=>setForm({...form,summary:e.target.value})} className={field} placeholder={es ? "Descripción breve del problema y del resultado esperado." : "A concise description of the issue and expected outcome."}/></label>
      <label className="text-[9px] text-slate-400">{es ? "CATEGORÍA" : "CATEGORY"}<input required minLength={2} maxLength={80} value={form.category} onChange={e=>setForm({...form,category:e.target.value})} className={field} placeholder={es ? "Windows, Redes, Seguridad..." : "Windows, Networking, Security..."}/></label>
      <label className="text-[9px] text-slate-400">{es ? "ETIQUETAS" : "TAGS"}<input maxLength={300} value={form.tags} onChange={e=>setForm({...form,tags:e.target.value})} className={field} placeholder={es ? "dns, powershell, diagnóstico" : "dns, powershell, troubleshooting"}/></label>
      <label className="text-[9px] text-slate-400 sm:col-span-2">{es ? "PROCEDIMIENTO / SOLUCIÓN" : "PROCEDURE / SOLUTION"}<textarea required minLength={40} maxLength={20000} rows={8} value={form.content} onChange={e=>setForm({...form,content:e.target.value})} className={field+" leading-5"} placeholder={es ? "Síntomas, entorno, diagnóstico, comandos, solución, validación y reversión." : "Symptoms, environment, diagnosis, commands, remediation, validation and rollback steps."}/></label>
      <div className="flex justify-end gap-2 sm:col-span-2"><button type="button" onClick={()=>setShowEditor(false)} className="rounded-xl border border-white/10 px-4 py-2.5 text-[10px] text-slate-300">{es ? "Cancelar" : "Cancel"}</button><button disabled={saving} className="flex items-center gap-2 rounded-xl bg-emerald-300 px-4 py-2.5 text-[10px] font-semibold text-[#07130f] disabled:opacity-50">{saving?<LoaderCircle size={13} className="animate-spin"/>:<Check size={13}/>}{es ? "Guardar borrador" : "Save draft"}</button></div>
    </form></section>}
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><div className="flex items-center gap-2 text-[11px] font-medium"><Search size={14} className="text-emerald-300"/>{es ? "Biblioteca de artículos" : "Article library"} <span className="text-slate-600">/ {filtered.length}</span></div><div className="flex flex-wrap gap-2"><select value={category} onChange={e=>setCategory(e.target.value)} className="rounded-xl border border-white/10 bg-[#171b23] px-3 py-2.5 text-[9px] text-slate-300">{categories.map(value=><option key={value} value={value}>{value==="ALL"?(es ? "Todas las categorías" : "All categories"):value}</option>)}</select><input value={query} onChange={e=>setQuery(e.target.value)} placeholder={es ? "Buscar procedimientos..." : "Search procedures..."} className="w-full max-w-xs rounded-xl border border-white/10 bg-black/20 px-3 py-2.5 text-[10px] text-white outline-none focus:border-emerald-300/40"/></div></div>
    <section className="overflow-hidden rounded-2xl border border-white/[.07] bg-[#11151c]">{loading?<div className="flex justify-center gap-2 py-16 text-[11px] text-slate-500"><LoaderCircle size={15} className="animate-spin"/>{es ? "Cargando base de conocimiento..." : "Loading knowledge..."}</div>:filtered.length===0?<div className="py-16 text-center"><BookOpen size={24} className="mx-auto text-slate-600"/><p className="mt-3 text-[11px] text-slate-400">{es ? "No se encontraron artículos." : "No articles found."}</p><p className="mt-1 text-[9px] text-slate-600">{es ? "Crea un borrador para documentar una solución o procedimiento reutilizable." : "Create a draft to capture a repeatable fix or procedure."}</p></div>:<div className="divide-y divide-white/[.06]">{filtered.map(article=><article key={article.id} className="px-4 py-4 sm:px-5"><div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between"><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><span className="rounded-md border border-emerald-300/20 bg-emerald-300/[.06] px-2 py-0.5 text-[8px] text-emerald-200">{article.category}</span><span className={article.status==="PUBLISHED"?"rounded-md border border-emerald-300/20 bg-emerald-300/[.06] px-2 py-0.5 text-[8px] text-emerald-200":"rounded-md border border-amber-300/20 bg-amber-300/[.06] px-2 py-0.5 text-[8px] text-amber-200"}>{statusName[article.status]}</span></div><h3 className="mt-2 text-[13px] font-semibold">{article.title}</h3><p className="mt-1 text-[10px] leading-5 text-slate-400">{article.summary}</p><div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[8px] text-slate-600"><span>{es ? "Por" : "By"} {article.author.name}</span><span>{es ? "Actualizado" : "Updated"} {dateLabel(article.updatedAt, locale)}</span>{article.tags&&<span>#{article.tags.replace(/,/g," #")}</span>}</div></div><div className="flex flex-wrap items-center gap-2"><button onClick={()=>setExpandedId(expandedId===article.id?"":article.id)} className="flex items-center gap-1 rounded-lg border border-white/10 px-3 py-2 text-[9px] text-slate-300 hover:bg-white/[.06]">{expandedId===article.id ? (es ? "Ocultar" : "Hide") : (es ? "Leer" : "Read")}{expandedId===article.id?<ChevronUp size={12}/>:<ChevronDown size={12}/>}</button>{canEdit(article)&&<button onClick={()=>startEdit(article)} className="flex items-center gap-1 rounded-lg border border-white/10 px-3 py-2 text-[9px] text-slate-300 hover:bg-white/[.06]"><FilePenLine size={12}/>{es ? "Editar" : "Edit"}</button>}{user?.role==="ADMIN"&&article.status!=="PUBLISHED"&&<button onClick={()=>void setStatus(article,"PUBLISHED")} className="rounded-lg bg-emerald-300 px-3 py-2 text-[9px] font-semibold text-[#07130f]">{es ? "Publicar" : "Publish"}</button>}{user?.role==="ADMIN"&&article.status!=="ARCHIVED"&&<button onClick={()=>void setStatus(article,"ARCHIVED")} className="rounded-lg border border-white/10 px-3 py-2 text-[9px] text-slate-400 hover:bg-white/[.06]">{es ? "Archivar" : "Archive"}</button>}</div></div>{expandedId===article.id&&<div className="mt-4 rounded-xl border border-white/[.06] bg-black/20 p-4"><div className="whitespace-pre-wrap text-[10px] leading-6 text-slate-300">{article.content}</div></div>}</article>)}</div>}</section>
    <footer className="mt-5 flex flex-wrap items-center justify-between gap-3 text-[9px] text-slate-600"><span>{es ? "CONOCIMIENTO INTERNO · PUBLICACIÓN ADMINISTRADA" : "INTERNAL KNOWLEDGE · ADMIN PUBLISHING CONTROL"}</span><Link href="/audit" className="inline-flex items-center gap-2 text-slate-400 hover:text-white"><ShieldCheck size={12}/>{es ? "Auditoría de seguridad" : "Security audit"}</Link></footer>
  </div></div>;
}
