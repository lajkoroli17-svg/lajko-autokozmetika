import "server-only";
import { headers } from "next/headers";
import { db, schema } from "@/db";
export async function audit(userId: number | null, action: string, entity: string, entityId?: string | number | null, details?: unknown) {
  let ip: string | null = null;
  try { const h = await headers(); ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null; } catch {}
  await db.insert(schema.auditLogs).values({ userId, action, entity, entityId: entityId == null ? null : String(entityId), details: details ?? null, ip });
}
