import "server-only";
import { and, eq, gt, inArray, lt, lte, gte, ne, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { at, computeSlots, isoWeekday, toMin, type Slot } from "./slots";
import { getSetting } from "./site";

export const BLOCKING = ["pending", "confirmed", "in_progress"] as const;

export async function loadDay(date: string, excludeBookingId?: number) {
  const wd = isoWeekday(date);
  const [hours] = await db.select().from(schema.businessHours).where(eq(schema.businessHours.weekday, wd));
  const brks = await db.select().from(schema.breaks).where(eq(schema.breaks.weekday, wd));
  const closureRows = await db.select().from(schema.closures)
    .where(and(lte(schema.closures.startDate, date), gte(schema.closures.endDate, date)));
  const fullClosure = closureRows.some((c) => !c.startTime || !c.endTime);
  const partial = closureRows.filter((c) => c.startTime && c.endTime).map((c) => ({ start: at(date, toMin(c.startTime!)), end: at(date, toMin(c.endTime!)) }));
  const dayStart = at(date, 0), dayEnd = at(date, 24 * 60);
  const conds = [inArray(schema.bookings.status, [...BLOCKING]), lt(schema.bookings.startAt, dayEnd), gt(schema.bookings.blockEndAt, dayStart)];
  if (excludeBookingId) conds.push(ne(schema.bookings.id, excludeBookingId));
  const busy = await db.select({ start: schema.bookings.startAt, end: schema.bookings.blockEndAt }).from(schema.bookings).where(and(...conds));
  return {
    rules: { open: hours?.open ?? null, close: hours?.close ?? null, closed: hours?.closed ?? true, breaks: brks.map((b) => ({ start: b.start, end: b.end })) },
    isClosure: fullClosure,
    busy: [...busy, ...partial],
  };
}

export async function availableSlots(date: string, durationMin: number, opts: { excludeBookingId?: number; ignoreLead?: boolean } = {}): Promise<Slot[]> {
  const cfg = await getSetting("booking");
  const day = await loadDay(date, opts.excludeBookingId);
  return computeSlots({
    date, ...day, durationMin, bufferMin: cfg.bufferMin, stepMin: cfg.slotStepMin, breakMode: cfg.breakMode,
    notBefore: opts.ignoreLead ? new Date(0) : new Date(Date.now() + cfg.minLeadHours * 3600_000),
  });
}

/** Egy adott kezdéshez tartozó munkavég kiszámítása (admin módosításhoz, puffer és szünet figyelembevételével). */
export async function slotFor(date: string, startHHMM: string, durationMin: number, excludeBookingId?: number) {
  const slots = await availableSlots(date, durationMin, { excludeBookingId, ignoreLead: true });
  return slots.find((s) => s.start.getTime() === at(date, Number(startHHMM.slice(0, 2)) * 60 + Number(startHHMM.slice(3, 5))).getTime()) ?? null;
}

export { sql };
