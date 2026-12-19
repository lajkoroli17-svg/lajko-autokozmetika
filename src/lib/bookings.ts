import "server-only";
import { randomInt } from "node:crypto";
import { and, eq, inArray } from "drizzle-orm";
import { db, schema } from "@/db";
import type { I18n } from "@/db/schema";
import { availableSlots, slotFor } from "./availability";
import { sendBookingMail } from "./mail";

export type ItemInput = { serviceId: number; quantity: number };

export class BookingError extends Error { constructor(public code: "slot_taken" | "invalid" | "disabled") { super(code); } }

const ALPH = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const newCode = () => "LA-" + Array.from({ length: 6 }, () => ALPH[randomInt(ALPH.length)]).join("");
const isExclusionViolation = (e: unknown) => {
  const c = e as { code?: string; cause?: { code?: string } };
  return c?.code === "23P01" || c?.cause?.code === "23P01";
};

/** Kiválasztott tételek ellenőrzése és összesítése (csak aktív, foglalható, autókozmetikai szolgáltatás). */
export async function priceItems(items: ItemInput[]) {
  if (!items.length || items.length > 20) throw new BookingError("invalid");
  const ids = [...new Set(items.map((i) => i.serviceId))];
  const rows = await db.select({ s: schema.services, c: schema.serviceCategories }).from(schema.services)
    .innerJoin(schema.serviceCategories, eq(schema.serviceCategories.id, schema.services.categoryId))
    .where(and(inArray(schema.services.id, ids), eq(schema.services.active, true), eq(schema.services.bookable, true), eq(schema.serviceCategories.active, true)));
  const map = new Map(rows.map((r) => [r.s.id, r]));
  let duration = 0, total = 0, hasQuote = false;
  const lines: { serviceId: number; name: I18n; quantity: number; unitPrice: number | null; priceType: string; durationMin: number }[] = [];
  for (const it of items) {
    const r = map.get(it.serviceId);
    if (!r || r.c.module !== "cosmetics") throw new BookingError("invalid");
    const q = r.s.priceType === "per_unit" ? Math.min(Math.max(1, Math.floor(it.quantity)), 20) : 1;
    const d = r.s.priceType === "per_unit" ? r.s.durationMin * q : r.s.durationMin;
    duration += d;
    if (r.s.priceType === "quote" || r.s.price == null) hasQuote = true; else total += r.s.price * q;
    lines.push({ serviceId: r.s.id, name: r.s.name, quantity: q, unitPrice: r.s.price, priceType: r.s.priceType, durationMin: d });
  }
  return { lines, duration, total: lines.every((l) => l.priceType === "quote") ? null : total, hasQuote };
}

export type CreateInput = {
  items: ItemInput[]; date: string; start: string; locale: string;
  customerName: string; email: string; phone: string; carBrand: string; carModel: string; carYear?: number | null; plate?: string | null; notes?: string | null;
};

export async function createBookingRequest(input: CreateInput) {
  const priced = await priceItems(input.items);
  const slots = await availableSlots(input.date, priced.duration);
  const slot = slots.find((s) => s.start.toISOString() === input.start);
  if (!slot) throw new BookingError("slot_taken");
  try {
    const booking = await db.transaction(async (tx) => {
      const [b] = await tx.insert(schema.bookings).values({
        code: newCode(), status: "pending", startAt: slot.start, endAt: slot.end, blockEndAt: slot.blockEnd,
        customerName: input.customerName, email: input.email, phone: input.phone, locale: input.locale,
        carBrand: input.carBrand, carModel: input.carModel, carYear: input.carYear ?? null, plate: input.plate || null, notes: input.notes || null,
        estimateTotal: priced.total, hasQuoteItems: priced.hasQuote,
      }).returning();
      await tx.insert(schema.bookingItems).values(priced.lines.map((l) => ({ ...l, bookingId: b.id })));
      await tx.insert(schema.bookingEvents).values({ bookingId: b.id, fromStatus: null, toStatus: "pending", note: "Vendég foglalási igénye" });
      return b;
    });
    await sendBookingMail("pending", { ...booking, items: priced.lines }).catch((e) => console.error(e));
    return booking;
  } catch (e) {
    if (isExclusionViolation(e)) throw new BookingError("slot_taken");
    throw e;
  }
}

/** Engedélyezett státuszváltások. */
export const TRANSITIONS: Record<string, string[]> = {
  pending: ["confirmed", "rejected"],
  confirmed: ["in_progress", "cancelled", "no_show"],
  in_progress: ["completed"],
  completed: [], rejected: [], cancelled: [], no_show: [],
};

async function loadFull(id: number) {
  const b = await db.query.bookings.findFirst({ where: eq(schema.bookings.id, id) });
  if (!b) return null;
  const items = await db.select().from(schema.bookingItems).where(eq(schema.bookingItems.bookingId, id));
  return { ...b, items };
}

export async function changeStatus(id: number, to: string, userId: number, note?: string) {
  const b = await loadFull(id);
  if (!b || !TRANSITIONS[b.status]?.includes(to)) throw new BookingError("invalid");
  await db.transaction(async (tx) => {
    await tx.update(schema.bookings).set({ status: to, adminNote: note || b.adminNote, updatedAt: new Date() }).where(and(eq(schema.bookings.id, id), eq(schema.bookings.status, b.status)));
    await tx.insert(schema.bookingEvents).values({ bookingId: id, fromStatus: b.status, toStatus: to, note: note || null, userId });
  });
  const mailKind = ({ confirmed: "confirmed", rejected: "rejected", cancelled: "cancelled" } as const)[to as "confirmed"];
  if (mailKind) await sendBookingMail(mailKind, { ...b, adminNote: note || b.adminNote }).catch((e) => console.error(e));
}

/** Admin: időpont (és opcionálisan tételek) módosítása ütközésellenőrzéssel. */
export async function rescheduleBooking(id: number, date: string, startHHMM: string, userId: number, opts: { items?: ItemInput[]; note?: string; notify: boolean }) {
  const b = await loadFull(id);
  if (!b || !["pending", "confirmed"].includes(b.status)) throw new BookingError("invalid");
  const priced = opts.items ? await priceItems(opts.items) : null;
  const duration = priced ? priced.duration : b.items.reduce((a, i) => a + i.durationMin, 0);
  const slot = await slotFor(date, startHHMM, duration, id);
  if (!slot) throw new BookingError("slot_taken");
  try {
    await db.transaction(async (tx) => {
      await tx.update(schema.bookings).set({
        startAt: slot.start, endAt: slot.end, blockEndAt: slot.blockEnd, updatedAt: new Date(),
        ...(priced ? { estimateTotal: priced.total, hasQuoteItems: priced.hasQuote } : {}),
        ...(opts.note ? { adminNote: opts.note } : {}),
      }).where(eq(schema.bookings.id, id));
      if (priced) {
        await tx.delete(schema.bookingItems).where(eq(schema.bookingItems.bookingId, id));
        await tx.insert(schema.bookingItems).values(priced.lines.map((l) => ({ ...l, bookingId: id })));
      }
      await tx.insert(schema.bookingEvents).values({ bookingId: id, fromStatus: b.status, toStatus: b.status, note: `Módosítva: ${date} ${startHHMM}${opts.note ? " – " + opts.note : ""}`, userId });
    });
  } catch (e) { if (isExclusionViolation(e)) throw new BookingError("slot_taken"); throw e; }
  if (opts.notify) {
    const nb = await loadFull(id);
    if (nb) await sendBookingMail("modified", nb).catch((e) => console.error(e));
  }
}

/** Admin: folyamatban lévő munka várható befejezésének módosítása. Más foglalást nem módosít. */
export async function setEstimatedEnd(id: number, end: Date, bufferMin: number, userId: number) {
  const b = await loadFull(id);
  if (!b || b.status !== "in_progress" || end <= b.startAt) throw new BookingError("invalid");
  try {
    await db.update(schema.bookings).set({ estimatedEndAt: end, blockEndAt: new Date(end.getTime() + bufferMin * 60_000), updatedAt: new Date() }).where(eq(schema.bookings.id, id));
  } catch (e) { if (isExclusionViolation(e)) throw new BookingError("slot_taken"); throw e; }
  await db.insert(schema.bookingEvents).values({ bookingId: id, fromStatus: b.status, toStatus: b.status, note: `Várható befejezés módosítva`, userId });
}
