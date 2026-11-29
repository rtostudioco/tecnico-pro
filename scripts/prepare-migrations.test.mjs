import test from "node:test";
import assert from "node:assert/strict";
import { compareLegacySchema } from "./prepare-migrations.mjs";

const columns = {
  User: ["id","name","email","passwordHash","passwordUpdatedAt","role","active","createdAt","updatedAt"],
  Customer: ["id","name","email","phone","company","active","createdAt","updatedAt"],
  Asset: ["id","name","assetTag","category","manufacturer","model","serialNumber","status","customerId","createdAt","updatedAt"],
  MaintenanceRecord: ["id","assetId","title","description","performedAt","nextDueAt","performedBy","cost","createdAt"],
  Ticket: ["id","code","subject","description","status","priority","customerId","assetId","assigneeId","createdAt","updatedAt","firstResponseAt","resolvedAt","responseDueAt","resolutionDueAt"],
  Observation: ["id","content","visibility","ticketId","authorId","createdAt"],
  UserSession: ["id","tokenHash","userId","expiresAt","createdAt","lastSeenAt","userAgent"],
  AuthAttempt: ["key","failures","windowStartedAt","blockedUntil","updatedAt"],
  AuditLog: ["id","actorId","action","targetType","targetId","ipHash","metadata","createdAt"],
  WorkOrder: ["id","code","title","description","type","status","ticketId","assetId","assigneeId","createdById","scheduledAt","dueAt","completedAt","createdAt","updatedAt"],
  KnowledgeArticle: ["id","slug","title","summary","content","category","tags","status","authorId","publishedAt","createdAt","updatedAt"],
  Notification: ["id","userId","type","title","message","link","dedupeKey","readAt","createdAt"],
};

test("accepts a schema-compatible legacy database", () => {
  const result = compareLegacySchema(Object.keys(columns), columns);
  assert.equal(result.compatible, true);
});

test("rejects a database with a missing table", () => {
  const result = compareLegacySchema(Object.keys(columns).filter((name) => name !== "Notification"), columns);
  assert.equal(result.compatible, false);
  assert.match(result.reason, /table set/);
});

test("rejects schema drift rather than applying a baseline", () => {
  const drifted = { ...columns, Ticket: columns.Ticket.filter((name) => name !== "resolutionDueAt") };
  const result = compareLegacySchema(Object.keys(columns), drifted);
  assert.equal(result.compatible, false);
  assert.match(result.reason, /Ticket table/);
});

test("rejects unexpected application tables", () => {
  const result = compareLegacySchema([...Object.keys(columns), "LegacyData"], columns);
  assert.equal(result.compatible, false);
});
