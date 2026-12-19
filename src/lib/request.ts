import type { NextRequest } from "next/server";
export function clientIp(req: NextRequest) { return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local"; }
/** Csak a saját weboldalról érkező POST kérést engedjük (CSRF-védelem). */
export function sameOrigin(req: NextRequest) {
  const origin = req.headers.get("origin");
  if (!origin) return false;
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  try { return new URL(origin).host === host; } catch { return false; }
}
