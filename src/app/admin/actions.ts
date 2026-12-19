"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { cookies, headers } from "next/headers";
import { and, eq, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import type { I18n } from "@/db/schema";
import { createSession, destroySession, hashPassword, requireAdmin, verifyPassword } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { rateLimit } from "@/lib/rate-limit";
import { BookingError, changeStatus, priceItems, rescheduleBooking, setEstimatedEnd } from "@/lib/bookings";
import { slotFor } from "@/lib/availability";
import { at, toMin } from "@/lib/slots";
import { getSetting, defaults } from "@/lib/site";
import { sendBookingMail } from "@/lib/mail";
import { saveImage } from "@/lib/upload";
import { deleteObject } from "@/lib/storage";
import { randomInt } from "node:crypto";
import { BUILT_MODULES, CONTENT_KEYS } from "@/lib/admin-const";

/* ---------- segédfüggvények ---------- */
const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const num = (f: FormData, k: string) => { const v = str(f, k); return v === "" ? null : Number(v); };
const bool = (f: FormData, k: string) => f.get(k) === "on" || f.get(k) === "true";
const i18n = (f: FormData, k: string): I18n => ({ hu: str(f, `${k}_hu`), de: str(f, `${k}_de`) || undefined, en: str(f, `${k}_en`) || undefined });
const back = (path: string, msg?: { ok?: boolean; err?: string }): never => {
  const q = msg?.err ? `?err=${encodeURIComponent(msg.err)}` : msg?.ok ? "?ok=1" : "";
  redirect(path + q);
};
const timeRe = /^([01]\d|2[0-3]):[0-5]\d$/;
const dateRe = /^\d{4}-\d{2}-\d{2}$/;
const slugify = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80);
function refreshSite() { revalidatePath("/", "layout"); }
async function setSetting(key: string, value: unknown) {
  await db.insert(schema.settings).values({ key, value }).onConflictDoUpdate({ target: schema.settings.key, set: { value, updatedAt: new Date() } });
}
const bookingErr = (e: unknown) => e instanceof BookingError
  ? (e.code === "slot_taken" ? "Ez az időpont ütközik egy másik foglalással, szünettel vagy a nyitvatartással." : "A művelet ebben az állapotban nem engedélyezett, vagy hibás adat.")
  : (console.error(e), "Váratlan hiba történt.");

/* ---------- belépés ---------- */
export async function loginAction(_: unknown, f: FormData) {
  const email = str(f, "email").toLowerCase(), password = String(f.get("password") ?? "");
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  if (!(await rateLimit(`login:${ip}`, 10, 900)) || !(await rateLimit(`login:${email}`, 8, 900))) return { error: "rate" };
  const u = await db.query.users.findFirst({ where: eq(schema.users.email, email) });
  // ugyanannyi ideig tartson akkor is, ha nincs ilyen felhasználó
  const ok = u ? await verifyPassword(u.passwordHash, password) : (await verifyPassword("$argon2id$v=19$m=19456,t=2,p=1$c29tZXNhbHRzb21lc2FsdA$J3k1Yg4cH1ZkPpS6bQmW2n6q9rTzH2b2tF2mH0rJb6A", password), false);
  if (!u || !ok || u.role !== "admin") { await audit(null, "login_failed", "user", null, { email }); return { error: "bad" }; }
  await createSession(u.id);
  await audit(u.id, "login", "user", u.id);
  redirect("/admin");
}
export async function logoutAction() { await destroySession(); redirect("/admin/login"); }
export async function setAdminLang(f: FormData) {
  const l = str(f, "lang");
  if (["hu", "de", "en"].includes(l)) (await cookies()).set("admin_lang", l, { path: "/admin", maxAge: 31536000, sameSite: "lax" });
  redirect(str(f, "back") || "/admin");
}

/* ---------- foglalások ---------- */
export async function bookingStatusAction(f: FormData) {
  const u = await requireAdmin();
  const id = Number(f.get("id")), to = str(f, "to"), note = str(f, "note").slice(0, 1000);
  try { await changeStatus(id, to, u.id, note || undefined); await audit(u.id, `booking_${to}`, "booking", id, { note }); }
  catch (e) { back(`/admin/bookings/${id}`, { err: bookingErr(e) }); }
  revalidatePath("/admin", "layout");
  back(`/admin/bookings/${id}`, { ok: true });
}

export async function bookingRescheduleAction(f: FormData) {
  const u = await requireAdmin();
  const id = Number(f.get("id")), date = str(f, "date"), time = str(f, "time");
  if (!dateRe.test(date) || !timeRe.test(time)) back(`/admin/bookings/${id}`, { err: "Hibás dátum vagy időpont." });
  const items = f.getAll("item").map(String).filter(Boolean).map((sid) => ({ serviceId: Number(sid), quantity: Number(f.get(`qty_${sid}`) ?? 1) || 1 }));
  try {
    await rescheduleBooking(id, date, time, u.id, { items: items.length ? items : undefined, note: str(f, "note") || undefined, notify: bool(f, "notify") });
    await audit(u.id, "booking_reschedule", "booking", id, { date, time, items });
  } catch (e) { back(`/admin/bookings/${id}`, { err: bookingErr(e) }); }
  revalidatePath("/admin", "layout");
  back(`/admin/bookings/${id}`, { ok: true });
}

export async function bookingEstimatedEndAction(f: FormData) {
  const u = await requireAdmin();
  const id = Number(f.get("id")), date = str(f, "date"), time = str(f, "time");
  if (!dateRe.test(date) || !timeRe.test(time)) back(`/admin/bookings/${id}`, { err: "Hibás időpont." });
  const cfg = await getSetting("booking");
  try { await setEstimatedEnd(id, at(date, toMin(time)), cfg.bufferMin, u.id); await audit(u.id, "booking_estimated_end", "booking", id, { date, time }); }
  catch (e) { back(`/admin/bookings/${id}`, { err: bookingErr(e) }); }
  revalidatePath("/admin", "layout");
  back(`/admin/bookings/${id}`, { ok: true });
}

export async function bookingAdminNoteAction(f: FormData) {
  const u = await requireAdmin();
  const id = Number(f.get("id"));
  await db.update(schema.bookings).set({ adminNote: str(f, "adminNote").slice(0, 2000) || null, updatedAt: new Date() }).where(eq(schema.bookings.id, id));
  await audit(u.id, "booking_note", "booking", id);
  back(`/admin/bookings/${id}`, { ok: true });
}

const ALPH = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
/** Admin által rögzített foglalás (pl. telefonos): azonnal megerősített. */
export async function bookingAdminCreateAction(f: FormData) {
  const u = await requireAdmin();
  const date = str(f, "date"), time = str(f, "time");
  const items = f.getAll("item").map(String).filter(Boolean).map((sid) => ({ serviceId: Number(sid), quantity: Number(f.get(`qty_${sid}`) ?? 1) || 1 }));
  const name = str(f, "customerName"), phone = str(f, "phone"), email = str(f, "email").toLowerCase();
  if (!dateRe.test(date) || !timeRe.test(time) || !items.length || name.length < 2 || phone.length < 6 || !str(f, "carBrand") || !str(f, "carModel"))
    back("/admin/bookings/new", { err: "Töltsd ki a kötelező mezőket (szolgáltatás, dátum, időpont, név, telefon, autó)." });
  let newId = 0;
  try {
    const priced = await priceItems(items);
    const slot = await slotFor(date, time, priced.duration);
    if (!slot) throw new BookingError("slot_taken");
    const locale = ["hu", "de", "en"].includes(str(f, "locale")) ? str(f, "locale") : "hu";
    const b = await db.transaction(async (tx) => {
      const [b] = await tx.insert(schema.bookings).values({
        code: "LA-" + Array.from({ length: 6 }, () => ALPH[randomInt(ALPH.length)]).join(""), status: "confirmed",
        startAt: slot.start, endAt: slot.end, blockEndAt: slot.blockEnd, customerName: name, email: email || "-", phone, locale,
        carBrand: str(f, "carBrand"), carModel: str(f, "carModel"), carYear: num(f, "carYear"), plate: str(f, "plate") || null,
        notes: str(f, "notes") || null, estimateTotal: priced.total, hasQuoteItems: priced.hasQuote,
      }).returning();
      await tx.insert(schema.bookingItems).values(priced.lines.map((l) => ({ ...l, bookingId: b.id })));
      await tx.insert(schema.bookingEvents).values({ bookingId: b.id, toStatus: "confirmed", note: "Admin által rögzítve", userId: u.id });
      return b;
    });
    newId = b.id;
    if (email && bool(f, "notify")) await sendBookingMail("confirmed", { ...b, items: priced.lines }).catch(console.error);
    await audit(u.id, "booking_admin_create", "booking", b.id);
  } catch (e) {
    const c = (e as { code?: string; cause?: { code?: string } });
    back("/admin/bookings/new", { err: c?.code === "23P01" || c?.cause?.code === "23P01" ? bookingErr(new BookingError("slot_taken")) : bookingErr(e) });
  }
  revalidatePath("/admin", "layout");
  back(`/admin/bookings/${newId}`, { ok: true });
}

/* ---------- szolgáltatások ---------- */
export async function serviceSaveAction(f: FormData) {
  const u = await requireAdmin();
  const id = num(f, "id");
  const name = i18n(f, "name");
  const priceType = str(f, "priceType");
  const values = {
    categoryId: Number(f.get("categoryId")), name, description: i18n(f, "description"),
    slug: slugify(str(f, "slug") || name.hu),
    priceType: ["fixed", "per_unit", "quote"].includes(priceType) ? priceType : "fixed",
    price: priceType === "quote" ? null : num(f, "price"),
    unit: str(f, "unit_hu") ? i18n(f, "unit") : null,
    durationMin: Math.max(5, Math.min(24 * 60, num(f, "durationMin") ?? 60)),
    bookable: bool(f, "bookable"), active: bool(f, "active"), featured: bool(f, "featured"), sort: num(f, "sort") ?? 0,
  };
  const path = id ? `/admin/services/${id}` : "/admin/services/new";
  if (!name.hu || !values.slug || !values.categoryId) back(path, { err: "A magyar név és a kategória kötelező." });
  if (values.priceType !== "quote" && (values.price == null || values.price < 0)) back(path, { err: "Adj meg árat, vagy válaszd az egyedi árajánlatot." });
  let sid = id;
  try {
    if (id) await db.update(schema.services).set(values).where(eq(schema.services.id, id));
    else sid = (await db.insert(schema.services).values(values).returning())[0].id;
  } catch (e) {
    if ((e as { code?: string; cause?: { code?: string } }).code === "23505" || (e as { cause?: { code?: string } }).cause?.code === "23505") back(path, { err: "Ez az URL-név (slug) már foglalt." });
    throw e;
  }
  const img = f.get("image") as File | null;
  if (img && img.size > 0) {
    try { const m = await saveImage(img, { isPublic: true }); await db.update(schema.services).set({ imageId: m.id }).where(eq(schema.services.id, sid!)); }
    catch (e) { back(`/admin/services/${sid}`, { err: (e as Error).message }); }
  }
  if (bool(f, "removeImage")) await db.update(schema.services).set({ imageId: null }).where(eq(schema.services.id, sid!));
  const rel = f.getAll("related").map(Number).filter((x) => x && x !== sid);
  await db.delete(schema.serviceRelations).where(eq(schema.serviceRelations.serviceId, sid!));
  if (rel.length) await db.insert(schema.serviceRelations).values(rel.map((r) => ({ serviceId: sid!, relatedId: r })));
  await audit(u.id, id ? "service_update" : "service_create", "service", sid, values);
  refreshSite();
  back(`/admin/services/${sid}`, { ok: true });
}

export async function serviceDeleteAction(f: FormData) {
  const u = await requireAdmin();
  const id = Number(f.get("id"));
  await db.delete(schema.services).where(eq(schema.services.id, id));
  await audit(u.id, "service_delete", "service", id);
  refreshSite();
  back("/admin/services", { ok: true });
}

export async function markSamplesReviewed() {
  const u = await requireAdmin();
  await setSetting("samples_reviewed", true);
  await audit(u.id, "samples_reviewed", "settings");
  back("/admin", { ok: true });
}

/* ---------- kategóriák ---------- */
export async function categorySaveAction(f: FormData) {
  const u = await requireAdmin();
  const id = num(f, "id");
  const name = i18n(f, "name");
  if (!name.hu) back("/admin/categories", { err: "A magyar név kötelező." });
  const values = { name, description: str(f, "description_hu") ? i18n(f, "description") : null, slug: slugify(str(f, "slug") || name.hu), module: str(f, "module") === "carservice" ? "carservice" : "cosmetics", sort: num(f, "sort") ?? 0, active: bool(f, "active") };
  try {
    if (id) await db.update(schema.serviceCategories).set(values).where(eq(schema.serviceCategories.id, id));
    else await db.insert(schema.serviceCategories).values(values);
  } catch { back("/admin/categories", { err: "Ez az URL-név (slug) már foglalt." }); }
  await audit(u.id, id ? "category_update" : "category_create", "category", id, values);
  refreshSite();
  back("/admin/categories", { ok: true });
}
export async function categoryDeleteAction(f: FormData) {
  const u = await requireAdmin();
  const id = Number(f.get("id"));
  const [{ c }] = await db.select({ c: sql<number>`count(*)` }).from(schema.services).where(eq(schema.services.categoryId, id));
  if (Number(c) > 0) back("/admin/categories", { err: "A kategóriában még vannak szolgáltatások. Előbb helyezd át vagy töröld őket." });
  await db.delete(schema.serviceCategories).where(eq(schema.serviceCategories.id, id));
  await audit(u.id, "category_delete", "category", id);
  refreshSite();
  back("/admin/categories", { ok: true });
}

/* ---------- nyitvatartás, szünetek, lezárások, foglalási beállítások ---------- */
export async function hoursSaveAction(f: FormData) {
  const u = await requireAdmin();
  for (let wd = 1; wd <= 7; wd++) {
    const closed = !bool(f, `open_${wd}`);
    const open = str(f, `from_${wd}`), close = str(f, `to_${wd}`);
    if (!closed && (!timeRe.test(open) || !timeRe.test(close) || close <= open)) back("/admin/hours", { err: `Hibás nyitvatartás: ${wd}. nap.` });
    await db.update(schema.businessHours).set({ closed, open: closed ? null : open, close: closed ? null : close }).where(eq(schema.businessHours.weekday, wd));
  }
  await setSetting("hours_confirmed", true);
  await audit(u.id, "hours_update", "business_hours");
  refreshSite();
  back("/admin/hours", { ok: true });
}
export async function breakAddAction(f: FormData) {
  const u = await requireAdmin();
  const start = str(f, "start"), end = str(f, "end");
  const days = f.getAll("weekday").map(Number).filter((d) => d >= 1 && d <= 7);
  if (!timeRe.test(start) || !timeRe.test(end) || end <= start || !days.length) back("/admin/hours", { err: "Hibás szünet." });
  await db.insert(schema.breaks).values(days.map((weekday) => ({ weekday, start, end })));
  await audit(u.id, "break_add", "breaks", null, { days, start, end });
  refreshSite();
  back("/admin/hours", { ok: true });
}
export async function breakDeleteAction(f: FormData) {
  const u = await requireAdmin();
  await db.delete(schema.breaks).where(eq(schema.breaks.id, Number(f.get("id"))));
  await audit(u.id, "break_delete", "breaks", str(f, "id"));
  refreshSite();
  back("/admin/hours", { ok: true });
}
export async function closureAddAction(f: FormData) {
  const u = await requireAdmin();
  const s = str(f, "startDate"), e = str(f, "endDate") || s, st = str(f, "startTime"), et = str(f, "endTime");
  if (!dateRe.test(s) || !dateRe.test(e) || e < s) back("/admin/hours", { err: "Hibás dátum." });
  if ((st || et) && (!timeRe.test(st) || !timeRe.test(et) || et <= st)) back("/admin/hours", { err: "Hibás idősáv." });
  await db.insert(schema.closures).values({ startDate: s, endDate: e, startTime: st || null, endTime: et || null, reason: str(f, "reason") || null });
  await audit(u.id, "closure_add", "closures", null, { s, e, st, et });
  refreshSite();
  back("/admin/hours", { ok: true });
}
export async function closureDeleteAction(f: FormData) {
  const u = await requireAdmin();
  await db.delete(schema.closures).where(eq(schema.closures.id, Number(f.get("id"))));
  await audit(u.id, "closure_delete", "closures", str(f, "id"));
  refreshSite();
  back("/admin/hours", { ok: true });
}
export async function bookingSettingsAction(f: FormData) {
  const u = await requireAdmin();
  const v = {
    slotStepMin: [15, 30, 60].includes(Number(f.get("slotStepMin"))) ? Number(f.get("slotStepMin")) : 30,
    bufferMin: Math.max(0, Math.min(240, num(f, "bufferMin") ?? 30)),
    breakMode: str(f, "breakMode") === "avoid" ? "avoid" : "pause",
    minLeadHours: Math.max(0, Math.min(168, num(f, "minLeadHours") ?? 2)),
    maxDaysAhead: Math.max(1, Math.min(365, num(f, "maxDaysAhead") ?? 60)),
    adminNotifyEmail: str(f, "adminNotifyEmail") || null,
  };
  await setSetting("booking", v);
  await audit(u.id, "booking_settings", "settings", null, v);
  back("/admin/hours", { ok: true });
}

/* ---------- modulok ---------- */
export async function moduleSaveAction(f: FormData) {
  const u = await requireAdmin();
  const key = str(f, "key");
  if (!BUILT_MODULES.includes(key)) back("/admin/modules", { err: "Ez a modul még fejlesztés alatt áll, ezért nem kapcsolható be." });
  const mode = str(f, "mode");
  const enabled = mode === "on";
  const finalMode = key === "carservice" && mode === "coming_soon" ? "coming_soon" : enabled ? "on" : "off";
  await db.update(schema.modules).set({ enabled, mode: finalMode }).where(eq(schema.modules.key, key));
  await audit(u.id, "module_update", "module", key, { enabled, mode: finalMode });
  refreshSite();
  back("/admin/modules", { ok: true });
}

/* ---------- tartalom és képek ---------- */
export async function contentSaveAction(f: FormData) {
  const u = await requireAdmin();
  const key = str(f, "key");
  if (!(CONTENT_KEYS as readonly string[]).includes(key)) back("/admin/content", { err: "Ismeretlen tartalom." });
  const v = i18n(f, "v");
  if (!v.hu && !v.de && !v.en) await db.delete(schema.contentBlocks).where(eq(schema.contentBlocks.key, key));
  else await db.insert(schema.contentBlocks).values({ key, value: v }).onConflictDoUpdate({ target: schema.contentBlocks.key, set: { value: v, updatedAt: new Date() } });
  await audit(u.id, "content_update", "content", key);
  refreshSite();
  back("/admin/content", { ok: true });
}
export async function imageUploadAction(f: FormData) {
  const u = await requireAdmin();
  const kind = str(f, "kind");
  const files = f.getAll("file").filter((x): x is File => x instanceof File && x.size > 0);
  if (!files.length) back("/admin/content", { err: "Válassz képet." });
  const images = await getSetting("images");
  try {
    for (const file of files) {
      const m = await saveImage(file, { isPublic: true });
      if (kind === "hero") images.heroId = m.id; else images.references = [...(images.references ?? []), m.id].slice(-24);
    }
  } catch (e) { back("/admin/content", { err: (e as Error).message }); }
  await setSetting("images", images);
  await audit(u.id, "image_upload", "media", null, { kind, count: files.length });
  refreshSite();
  back("/admin/content", { ok: true });
}
export async function imageRemoveAction(f: FormData) {
  const u = await requireAdmin();
  const id = Number(f.get("id"));
  const images = await getSetting("images");
  if (images.heroId === id) images.heroId = null;
  images.references = (images.references ?? []).filter((x) => x !== id);
  await setSetting("images", images);
  const m = await db.query.media.findFirst({ where: eq(schema.media.id, id) });
  if (m) { await db.delete(schema.media).where(eq(schema.media.id, id)).catch(() => {}); await deleteObject(m.storageKey); }
  await audit(u.id, "image_remove", "media", id);
  refreshSite();
  back("/admin/content", { ok: true });
}

/* ---------- partnerek ---------- */
export async function partnerSaveAction(f: FormData) {
  const u = await requireAdmin();
  const id = num(f, "id");
  const url = str(f, "url");
  if (url && !/^https?:\/\/[^\s]+\.[^\s]+$/.test(url)) back("/admin/partners", { err: "A weboldal címe http:// vagy https:// kezdetű legyen." });
  const values = { name: str(f, "name"), description: i18n(f, "description"), url: url || null, highlight: bool(f, "highlight"), active: bool(f, "active"), sort: num(f, "sort") ?? 0 };
  if (!values.name) back("/admin/partners", { err: "A név kötelező." });
  let pid = id;
  if (id) await db.update(schema.partners).set(values).where(eq(schema.partners.id, id));
  else pid = (await db.insert(schema.partners).values(values).returning())[0].id;
  const logo = f.get("logo") as File | null;
  if (logo && logo.size > 0) {
    try { const m = await saveImage(logo, { isPublic: true, maxWidth: 600 }); await db.update(schema.partners).set({ logoId: m.id }).where(eq(schema.partners.id, pid!)); }
    catch (e) { back("/admin/partners", { err: (e as Error).message }); }
  }
  await audit(u.id, id ? "partner_update" : "partner_create", "partner", pid, values);
  refreshSite();
  back("/admin/partners", { ok: true });
}
export async function partnerDeleteAction(f: FormData) {
  const u = await requireAdmin();
  const id = Number(f.get("id"));
  await db.delete(schema.partners).where(eq(schema.partners.id, id));
  await audit(u.id, "partner_delete", "partner", id);
  refreshSite();
  back("/admin/partners", { ok: true });
}

/* ---------- beállítások ---------- */
export async function businessSaveAction(f: FormData) {
  const u = await requireAdmin();
  const phone = str(f, "phone");
  const v = {
    ...defaults.business, name: str(f, "name") || defaults.business.name, street: str(f, "street"), postalCode: str(f, "postalCode"), city: str(f, "city"), country: "HU",
    phone, phoneIntl: str(f, "phoneIntl") || "+36" + phone.replace(/\D/g, "").replace(/^06/, ""), email: str(f, "email") || null,
    lat: num(f, "lat"), lng: num(f, "lng"),
  };
  await setSetting("business", v);
  await audit(u.id, "business_update", "settings", null, v);
  refreshSite();
  back("/admin/settings", { ok: true });
}
export async function seoSaveAction(f: FormData) {
  const u = await requireAdmin();
  const gaId = str(f, "gaId");
  if (gaId && !/^G-[A-Z0-9]{4,15}$/.test(gaId)) back("/admin/settings", { err: "A Google Analytics azonosító G-XXXXXXX formátumú." });
  const v = { gaId: gaId || null, gscVerification: str(f, "gscVerification").replace(/.*content="([^"]+)".*/, "$1") || null, googleBusinessUrl: str(f, "googleBusinessUrl") || null };
  await setSetting("seo", v);
  await audit(u.id, "seo_update", "settings", null, v);
  refreshSite();
  back("/admin/settings", { ok: true });
}
export async function socialAddAction(f: FormData) {
  const u = await requireAdmin();
  const url = str(f, "url"), platform = str(f, "platform");
  if (!platform || !/^https:\/\/[^\s]+$/.test(url)) back("/admin/settings", { err: "Add meg a platform nevét és a https:// kezdetű címet." });
  await db.insert(schema.socialLinks).values({ platform, url, sort: num(f, "sort") ?? 0 });
  await audit(u.id, "social_add", "social_links", null, { platform, url });
  refreshSite();
  back("/admin/settings", { ok: true });
}
export async function socialDeleteAction(f: FormData) {
  const u = await requireAdmin();
  await db.delete(schema.socialLinks).where(eq(schema.socialLinks.id, Number(f.get("id"))));
  await audit(u.id, "social_delete", "social_links", str(f, "id"));
  refreshSite();
  back("/admin/settings", { ok: true });
}
export async function passwordChangeAction(f: FormData) {
  const u = await requireAdmin();
  const cur = String(f.get("current") ?? ""), next = String(f.get("next") ?? ""), rep = String(f.get("repeat") ?? "");
  const row = await db.query.users.findFirst({ where: eq(schema.users.id, u.id) });
  if (!row || !(await verifyPassword(row.passwordHash, cur))) back("/admin/settings", { err: "A jelenlegi jelszó hibás." });
  if (next.length < 10 || next !== rep) back("/admin/settings", { err: "Az új jelszó legalább 10 karakter legyen, és a két mező egyezzen." });
  await db.update(schema.users).set({ passwordHash: await hashPassword(next) }).where(eq(schema.users.id, u.id));
  await db.delete(schema.sessions).where(and(eq(schema.sessions.userId, u.id)));
  await audit(u.id, "password_change", "user", u.id);
  await createSession(u.id);
  back("/admin/settings", { ok: true });
}
