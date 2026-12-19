import "server-only";
import nodemailer, { type Transporter } from "nodemailer";
import { formatInTimeZone } from "date-fns-tz";
import { db, schema } from "@/db";
import type { Locale } from "./i18n";
import { pick, formatPrice } from "./i18n";
import type { I18n } from "@/db/schema";
import { TZ } from "./slots";
import { getSetting, siteUrl } from "./site";

let transporter: Transporter | null | undefined;
function getTransport() {
  if (transporter !== undefined) return transporter;
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env;
  transporter = SMTP_HOST ? nodemailer.createTransport({
    host: SMTP_HOST, port: Number(SMTP_PORT ?? 587), secure: Number(SMTP_PORT) === 465,
    auth: SMTP_USER ? { user: SMTP_USER, pass: SMTP_PASS } : undefined,
  }) : null;
  return transporter;
}

export async function sendMail(opts: { to: string; subject: string; text: string; html: string; template: string; locale: string; bookingId?: number }) {
  const t = getTransport();
  let status = "logged", error: string | null = null;
  if (t) {
    try {
      await t.sendMail({ from: process.env.MAIL_FROM ?? process.env.SMTP_USER, to: opts.to, subject: opts.subject, text: opts.text, html: opts.html });
      status = "sent";
    } catch (e) { status = "failed"; error = (e as Error).message.slice(0, 500); console.error("[mail]", e); }
  } else {
    console.log(`[mail – SMTP nincs beállítva] ${opts.to}: ${opts.subject}`);
  }
  await db.insert(schema.notificationLog).values({ channel: "email", template: opts.template, recipient: opts.to, locale: opts.locale, bookingId: opts.bookingId ?? null, status, error });
  return status;
}

type BookingForMail = {
  id: number; code: string; customerName: string; email: string; phone: string; locale: string; startAt: Date; endAt: Date;
  carBrand: string; carModel: string; estimateTotal: number | null; hasQuoteItems: boolean; adminNote?: string | null;
  items: { name: I18n; quantity: number }[];
};

const T = {
  hu: {
    pending: ["Foglalási igényét megkaptuk – jóváhagyásra vár", "Köszönjük foglalási igényét! Az időpont még jóváhagyásra vár; amint jóváhagyjuk, újabb e-mailben értesítjük."],
    confirmed: ["Foglalását jóváhagytuk", "Örömmel értesítjük, hogy foglalását jóváhagytuk. Várjuk a megadott időpontban!"],
    rejected: ["Foglalási igényét nem tudjuk elfogadni", "Sajnáljuk, a kért időpontot nem tudjuk vállalni. Kérjük, válasszon másik időpontot, vagy hívjon minket."],
    modified: ["Foglalása módosult", "Foglalását módosítottuk. Az új adatok alább láthatók. Kérdés esetén hívjon minket."],
    cancelled: ["Foglalását lemondtuk", "Foglalását lemondtuk. Kérdés esetén hívjon minket."],
    labels: { code: "Foglalási azonosító", time: "Időpont", car: "Autó", services: "Szolgáltatások", total: "Becsült ár", note: "Megjegyzés", cash: "Fizetés kizárólag készpénzben, személyesen.", quote: "egyedi árajánlattal", hello: "Kedves", bye: "Üdvözlettel:" },
  },
  de: {
    pending: ["Wir haben Ihre Buchungsanfrage erhalten – wartet auf Bestätigung", "Vielen Dank für Ihre Anfrage! Der Termin wartet noch auf Bestätigung; sobald wir ihn freigeben, erhalten Sie eine weitere E-Mail."],
    confirmed: ["Ihre Buchung ist bestätigt", "Wir freuen uns, Ihnen mitzuteilen, dass Ihre Buchung bestätigt ist. Wir erwarten Sie zum angegebenen Termin!"],
    rejected: ["Ihre Buchungsanfrage können wir leider nicht annehmen", "Leider können wir den gewünschten Termin nicht übernehmen. Bitte wählen Sie einen anderen Termin oder rufen Sie uns an."],
    modified: ["Ihre Buchung wurde geändert", "Wir haben Ihre Buchung geändert. Die neuen Daten finden Sie unten. Bei Fragen rufen Sie uns an."],
    cancelled: ["Ihre Buchung wurde storniert", "Ihre Buchung wurde storniert. Bei Fragen rufen Sie uns an."],
    labels: { code: "Buchungsnummer", time: "Termin", car: "Auto", services: "Leistungen", total: "Geschätzter Preis", note: "Anmerkung", cash: "Zahlung ausschließlich in bar, vor Ort.", quote: "nach individuellem Angebot", hello: "Hallo", bye: "Mit freundlichen Grüßen" },
  },
  en: {
    pending: ["We have received your booking request – awaiting approval", "Thank you for your request! The appointment is awaiting approval; we will e-mail you again as soon as it is approved."],
    confirmed: ["Your booking is confirmed", "We are happy to let you know that your booking has been approved. See you at the scheduled time!"],
    rejected: ["We cannot accept your booking request", "Unfortunately we cannot take the requested time. Please choose another slot or give us a call."],
    modified: ["Your booking has been changed", "We have changed your booking. The new details are below. Please call us with any questions."],
    cancelled: ["Your booking has been cancelled", "Your booking has been cancelled. Please call us with any questions."],
    labels: { code: "Booking reference", time: "Time", car: "Car", services: "Services", total: "Estimated price", note: "Note", cash: "Payment in cash only, in person.", quote: "with custom quote", hello: "Dear", bye: "Kind regards," },
  },
} as const;

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

export async function sendBookingMail(kind: "pending" | "confirmed" | "rejected" | "modified" | "cancelled", b: BookingForMail) {
  const loc = (["hu", "de", "en"].includes(b.locale) ? b.locale : "hu") as Locale;
  const tt = T[loc], L = tt.labels;
  const biz = await getSetting("business");
  const when = `${formatInTimeZone(b.startAt, TZ, { hu: "yyyy.MM.dd. HH:mm", de: "dd.MM.yyyy HH:mm", en: "dd/MM/yyyy HH:mm" }[loc])} – ${formatInTimeZone(b.endAt, TZ, "HH:mm")}`;
  const services = b.items.map((i) => `${pick(i.name, loc)}${i.quantity > 1 ? ` × ${i.quantity}` : ""}`).join(", ");
  const total = b.estimateTotal != null ? formatPrice(b.estimateTotal, loc) + (b.hasQuoteItems ? ` + ${L.quote}` : "") : L.quote;
  const rows: [string, string][] = [[L.code, b.code], [L.time, when], [L.car, `${b.carBrand} ${b.carModel}`], [L.services, services], [L.total, total]];
  if (b.adminNote && kind !== "pending") rows.push([L.note, b.adminNote]);
  const [subject, intro] = tt[kind];
  const sig = `${biz.name}\n${biz.postalCode} ${biz.city}, ${biz.street}\n${biz.phone}\n${siteUrl()}/${loc}`;
  const text = `${L.hello} ${b.customerName}!\n\n${intro}\n\n${rows.map(([k, v]) => `${k}: ${v}`).join("\n")}\n\n${L.cash}\n\n${L.bye}\n${sig}`;
  const html = `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#111">
<div style="background:#0b0b0c;color:#d4af37;padding:18px 24px;font-size:20px;font-weight:bold;letter-spacing:.5px">${esc(biz.name)}</div>
<div style="padding:24px;border:1px solid #eee">
<p>${esc(L.hello)} ${esc(b.customerName)}!</p><p>${esc(intro)}</p>
<table style="border-collapse:collapse;width:100%">${rows.map(([k, v]) => `<tr><td style="padding:6px 8px;color:#666;border-bottom:1px solid #eee">${esc(k)}</td><td style="padding:6px 8px;border-bottom:1px solid #eee"><b>${esc(v)}</b></td></tr>`).join("")}</table>
<p style="margin-top:18px;color:#8a6d1d"><b>${esc(L.cash)}</b></p>
<p>${esc(L.bye)}<br>${esc(sig).replace(/\n/g, "<br>")}</p></div></div>`;
  await sendMail({ to: b.email, subject: `${subject} – ${biz.name}`, text, html, template: `booking_${kind}`, locale: loc, bookingId: b.id });

  if (kind === "pending") {
    const cfg = await getSetting("booking");
    const to = cfg.adminNotifyEmail ?? process.env.ADMIN_NOTIFY_EMAIL;
    if (to) {
      const whenHu = `${formatInTimeZone(b.startAt, TZ, "yyyy.MM.dd. HH:mm")} – ${formatInTimeZone(b.endAt, TZ, "HH:mm")}`;
      const svcHu = b.items.map((i) => `${pick(i.name, "hu")}${i.quantity > 1 ? ` × ${i.quantity}` : ""}`).join(", ");
      const atext = `Új foglalási igény érkezett (jóváhagyásra vár).\n\nVendég: ${b.customerName}, ${b.phone}, ${b.email}\nIdőpont: ${whenHu}\nAutó: ${b.carBrand} ${b.carModel}\nSzolgáltatások: ${svcHu}\nBecsült ár: ${b.estimateTotal != null ? formatPrice(b.estimateTotal, "hu") : "egyedi árajánlat"}\nAzonosító: ${b.code}\nVendég nyelve: ${loc.toUpperCase()}\n\nJóváhagyás: ${siteUrl()}/admin/bookings/${b.id}`;
      await sendMail({ to, subject: `Új foglalási igény: ${whenHu}`, text: atext, html: `<pre style="font-family:Arial">${esc(atext)}</pre>`, template: "admin_new_booking", locale: "hu", bookingId: b.id });
    }
  }
}
