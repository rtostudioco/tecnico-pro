import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { KnowledgeArticleStatus } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApiUser, writeAuditEvent } from "@/lib/auth";

export const dynamic = "force-dynamic";

const articleFields = {
  title: z.string().trim().min(5).max(180),
  summary: z.string().trim().min(10).max(320),
  content: z.string().trim().min(40).max(20000),
  category: z.string().trim().min(2).max(80),
  tags: z.string().trim().max(300).optional().or(z.literal("")),
};

const createSchema = z.object(articleFields);
const updateSchema = z.object({
  id: z.string().min(1),
  title: articleFields.title.optional(),
  summary: articleFields.summary.optional(),
  content: articleFields.content.optional(),
  category: articleFields.category.optional(),
  tags: articleFields.tags.optional(),
  status: z.nativeEnum(KnowledgeArticleStatus).optional(),
}).refine((data) => Object.keys(data).some((key) => key !== "id"), {
  message: "Specify at least one article field to update.",
});

function makeSlug(title: string) {
  const base = title.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 90) || "knowledge";
  return `${base}-${randomUUID().slice(0, 6)}`;
}

export async function GET(request: NextRequest) {
  const auth = await requireApiUser(request);
  if (auth.response) return auth.response;
  const q = new URL(request.url).searchParams.get("q")?.trim();
  const category = new URL(request.url).searchParams.get("category")?.trim();
  const articles = await prisma.knowledgeArticle.findMany({
    where: {
      ...(auth.user!.role === "ADMIN" ? {} : { OR: [{ status: "PUBLISHED" }, { authorId: auth.user!.id }] }),
      ...(category ? { category } : {}),
      ...(q ? { AND: [{ OR: [
        { title: { contains: q } },
        { summary: { contains: q } },
        { content: { contains: q } },
        { category: { contains: q } },
        { tags: { contains: q } },
      ] }] } : {}),
    },
    include: { author: { select: { id: true, name: true, role: true } } },
    orderBy: [{ status: "asc" }, { updatedAt: "desc" }],
    take: 200,
  });
  return NextResponse.json({ articles, currentUser: auth.user });
}

export async function POST(request: NextRequest) {
  const auth = await requireApiUser(request, undefined, true);
  if (auth.response) return auth.response;
  const parsed = createSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "VALIDATION_ERROR", details: parsed.error.flatten() }, { status: 400 });
  const data = parsed.data;
  const article = await prisma.knowledgeArticle.create({
    data: {
      slug: makeSlug(data.title),
      title: data.title,
      summary: data.summary,
      content: data.content,
      category: data.category,
      tags: data.tags || null,
      authorId: auth.user!.id,
    },
    include: { author: { select: { id: true, name: true, role: true } } },
  });
  await writeAuditEvent({ actorId: auth.user!.id, action: "KNOWLEDGE_ARTICLE_CREATED", targetType: "KnowledgeArticle", targetId: article.id });
  return NextResponse.json({ article }, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  const auth = await requireApiUser(request, undefined, true);
  if (auth.response) return auth.response;
  const parsed = updateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "VALIDATION_ERROR", details: parsed.error.flatten() }, { status: 400 });
  const { id, ...changes } = parsed.data;
  const existing = await prisma.knowledgeArticle.findUnique({ where: { id }, select: { id: true, slug: true, authorId: true, status: true, publishedAt: true } });
  if (!existing) return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  const isAdmin = auth.user!.role === "ADMIN";
  if (!isAdmin && existing.authorId !== auth.user!.id) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  if (!isAdmin && existing.status !== "DRAFT") return NextResponse.json({ error: "PUBLISHED_ARTICLE_LOCKED", message: "Solo un administrador puede modificar artículos publicados o archivados." }, { status: 403 });
  if (!isAdmin && changes.status && changes.status !== "DRAFT") return NextResponse.json({ error: "PUBLISH_REQUIRES_ADMIN", message: "Solo un administrador puede publicar o archivar artículos." }, { status: 403 });

  const article = await prisma.knowledgeArticle.update({
    where: { id },
    data: {
      ...(changes.title !== undefined ? { title: changes.title, slug: makeSlug(changes.title) } : {}),
      ...(changes.summary !== undefined ? { summary: changes.summary } : {}),
      ...(changes.content !== undefined ? { content: changes.content } : {}),
      ...(changes.category !== undefined ? { category: changes.category } : {}),
      ...(changes.tags !== undefined ? { tags: changes.tags || null } : {}),
      ...(changes.status !== undefined ? {
        status: changes.status,
        publishedAt: changes.status === "PUBLISHED" ? existing.publishedAt ?? new Date() : changes.status === "DRAFT" ? null : existing.publishedAt,
      } : {}),
    },
    include: { author: { select: { id: true, name: true, role: true } } },
  });
  await writeAuditEvent({ actorId: auth.user!.id, action: "KNOWLEDGE_ARTICLE_UPDATED", targetType: "KnowledgeArticle", targetId: id, metadata: { status: article.status } });
  return NextResponse.json({ article });
}
