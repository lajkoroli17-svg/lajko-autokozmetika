import Link from "next/link";
import { notFound } from "next/navigation";
import { asc, desc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { adminDict } from "@/lib/admin-i18n";
import { fdt, ft, huf, isoDate } from "@/lib/admin-format";
import { TRANSITIONS } from "@/lib/bookings";
import { bookableServices } from "@/lib/admin-data";
import { pick } from "@/lib/i18n";
import { bookingAdminNoteAction, bookingEstimatedEndAction, bookingRescheduleAction } from "../../../actions";
import StatusButtons from "@/components/admin/StatusButtons";
import Flash from "@/components/admin/Flash";
import ServicePicker from "@/components/admin/ServicePicker";

export default async function BookingDetail({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; err?: string }> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const sp = await searchParams;
  const { a } = await adminDict();
  const b = await db.query.bookings.findFirst({ where: eq(schema.bookings.id, id) });
  if (!b) notFound();
  const items = await db.select().from(schema.bookingItems).where(eq(schema.bookingItems.bookingId, id));
  const events = await db.select().from(schema.bookingEvents).where(eq(schema.bookingEvents.bookingId, id)).orderBy(desc(schema.bookingEvents.createdAt));
  const mails = await db.select().from(schema.notificationLog).where(eq(schema.notificationLog.bookingId, id)).orderBy(asc(schema.notificationLog.createdAt));
  const services = await bookableServices();
  const next = TRANSITIONS[b.status] ?? [];
  const st = (s: string) => a.statusShort[s as keyof typeof a.statusShort] ?? s;
  const danger = (to: string) => ["rejected", "cancelled", "no_show"].includes(to);
  return (
    <>
      <div className="admin-top">
        <h1>{b.customerName} <span className={`badge ${b.status}`} style={{ verticalAlign: "middle", fontSize: ".8rem" }}>{a.status[b.status as keyof typeof a.status]}</span></h1>
        <Link className="btn btn-ghost btn-sm" href="/admin/bookings">← {a.common.back}</Link>
      </div>
      <Flash sp={sp} okText={a.common.saved} />
      <div className="grid grid-2" style={{ gap: 20, alignItems: "start" }}>
        <div className="card">
          <table className="tbl"><tbody>
            <tr><td className="muted">Azonosító</td><td><b>{b.code}</b></td></tr>
            <tr><td className="muted">{a.common.time}</td><td><b>{fdt(b.startAt)}–{ft(b.endAt)}</b>{b.estimatedEndAt && <><br />Várható befejezés (módosítva): <b>{ft(b.estimatedEndAt)}</b></>}<br /><span className="muted small">Lefoglalt sáv pufferrel: {ft(b.startAt)}–{ft(b.blockEndAt)}</span></td></tr>
            <tr><td className="muted">Telefon</td><td><a href={`tel:${b.phone}`}>{b.phone}</a></td></tr>
            <tr><td className="muted">E-mail</td><td>{b.email !== "-" ? <a href={`mailto:${b.email}`}>{b.email}</a> : "–"}</td></tr>
            <tr><td className="muted">Autó</td><td>{b.carBrand} {b.carModel} {b.carYear ?? ""} {b.plate ? `· ${b.plate}` : ""}</td></tr>
            <tr><td className="muted">Szolgáltatások</td><td>{items.map((i) => <div key={i.id}>{pick(i.name, "hu")}{i.quantity > 1 ? ` × ${i.quantity}` : ""} <span className="muted small">({i.durationMin} perc)</span></div>)}</td></tr>
            <tr><td className="muted">Becsült ár</td><td><b>{huf(b.estimateTotal)}</b>{b.hasQuoteItems ? " + egyedi árajánlatos tétel" : ""} <span className="muted small">· készpénz</span></td></tr>
            <tr><td className="muted">Vendég megjegyzése</td><td style={{ whiteSpace: "pre-line" }}>{b.notes || "–"}</td></tr>
            <tr><td className="muted">Nyelv</td><td>{b.locale.toUpperCase()} (az e-mailek ezen a nyelven mennek)</td></tr>
          </tbody></table>
        </div>

        <div className="card">
          <h2 style={{ fontSize: "1.25rem" }}>Állapot módosítása</h2>
          {next.length === 0 ? <p className="muted">Ez a foglalás lezárt állapotban van.</p> : (
            <>
              <StatusButtons id={b.id} options={next.map((to) => ({ to, label: a.action[to as keyof typeof a.action], kind: to === "confirmed" ? "gold" : danger(to) ? "ghost" : "outline", confirm: danger(to) ? `Biztosan: ${a.action[to as keyof typeof a.action]}?` : undefined }))} />
              <p className="small muted" style={{ marginTop: 10 }}>Jóváhagyáskor, elutasításkor és lemondáskor a vendég e-mailt kap.</p>
            </>
          )}
          {b.status === "in_progress" && (
            <form action={bookingEstimatedEndAction} style={{ marginTop: 18, borderTop: "1px solid var(--line)", paddingTop: 14 }}>
              <h3 style={{ fontSize: "1.05rem" }}>Várható befejezés módosítása</h3>
              <input type="hidden" name="id" value={b.id} /><input type="hidden" name="date" value={isoDate(b.startAt)} />
              <div style={{ display: "flex", gap: 8 }}><input type="time" name="time" className="input" defaultValue={ft(b.estimatedEndAt ?? b.endAt)} required style={{ maxWidth: 160 }} /><button className="btn btn-outline btn-sm">{a.common.save}</button></div>
              <p className="small muted">A szabad időpontok azonnal újraszámolódnak. Más foglalás nem változik automatikusan.</p>
            </form>
          )}
        </div>

        {["pending", "confirmed"].includes(b.status) && (
          <div className="card">
            <h2 style={{ fontSize: "1.25rem" }}>Foglalás módosítása</h2>
            <form action={bookingRescheduleAction}>
              <input type="hidden" name="id" value={b.id} />
              <ServicePicker services={services} initial={Object.fromEntries(items.filter((i) => i.serviceId).map((i) => [i.serviceId!, i.quantity]))} defaultDate={isoDate(b.startAt)} defaultTime={ft(b.startAt)} exclude={b.id} />
              <div className="field"><label htmlFor="rnote">Megjegyzés a vendégnek</label><input id="rnote" name="note" className="input" maxLength={500} /></div>
              <label className="checkbox" style={{ marginBottom: 12 }}><input type="checkbox" name="notify" defaultChecked /> E-mail értesítés a vendégnek a módosításról</label>
              <button className="btn btn-outline">Módosítás mentése</button>
            </form>
          </div>
        )}

        <div className="card">
          <h2 style={{ fontSize: "1.25rem" }}>Belső megjegyzés</h2>
          <form action={bookingAdminNoteAction}>
            <input type="hidden" name="id" value={b.id} />
            <textarea name="adminNote" rows={3} className="input" defaultValue={b.adminNote ?? ""} maxLength={2000} />
            <button className="btn btn-ghost btn-sm" style={{ marginTop: 8 }}>{a.common.save}</button>
          </form>
          <h3 style={{ fontSize: "1.05rem", marginTop: 18 }}>Előzmények</h3>
          <ul className="small" style={{ paddingLeft: 18 }}>{events.map((e) => <li key={e.id}>{fdt(e.createdAt)} – {e.fromStatus ? `${st(e.fromStatus)} → ` : ""}{st(e.toStatus)}{e.note ? `: ${e.note}` : ""}</li>)}</ul>
          <h3 style={{ fontSize: "1.05rem" }}>Értesítések</h3>
          {mails.length === 0 ? <p className="small muted">–</p> : <ul className="small" style={{ paddingLeft: 18 }}>{mails.map((m) => <li key={m.id}>{fdt(m.createdAt)} – {m.template} → {m.recipient} ({m.status === "sent" ? "elküldve" : m.status === "logged" ? "csak naplózva, nincs SMTP" : "hiba"})</li>)}</ul>}
        </div>
      </div>
    </>
  );
}
