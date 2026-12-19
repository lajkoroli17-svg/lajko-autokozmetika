import Link from "next/link";
import { and, asc, desc, eq, gte, inArray, lt, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { adminDict } from "@/lib/admin-i18n";
import { fdt, ft, huf } from "@/lib/admin-format";
import { at, todayLocal } from "@/lib/slots";
import { getFlag } from "@/lib/site";
import { pick } from "@/lib/i18n";
import { markSamplesReviewed } from "../actions";
import Flash from "@/components/admin/Flash";

function addDays(d: string, n: number) { const x = new Date(d + "T12:00:00Z"); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); }

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ ok?: string; err?: string }> }) {
  const sp = await searchParams;
  const { a } = await adminDict();
  const today = todayLocal();
  const dayStart = at(today, 0), dayEnd = at(addDays(today, 1), 0), weekEnd = at(addDays(today, 8), 0);
  const monday = (() => { const d = new Date(today + "T12:00:00Z"); const wd = (d.getUTCDay() + 6) % 7; return addDays(today, -wd); })();
  const monthStart = at(today.slice(0, 8) + "01", 0);
  const sumDone = async (from: Date) => Number((await db.select({ s: sql<number>`coalesce(sum(estimate_total),0)` }).from(schema.bookings)
    .where(and(eq(schema.bookings.status, "completed"), gte(schema.bookings.startAt, from), lt(schema.bookings.startAt, dayEnd))))[0].s);
  const [pending, todays, upcoming, expected, doneMonth, popular, revToday, revWeek, revMonth] = await Promise.all([
    db.select().from(schema.bookings).where(eq(schema.bookings.status, "pending")).orderBy(asc(schema.bookings.startAt)),
    db.select().from(schema.bookings).where(and(gte(schema.bookings.startAt, dayStart), lt(schema.bookings.startAt, dayEnd), inArray(schema.bookings.status, ["pending", "confirmed", "in_progress", "completed"]))).orderBy(asc(schema.bookings.startAt)),
    db.select({ c: sql<number>`count(*)` }).from(schema.bookings).where(and(gte(schema.bookings.startAt, dayStart), lt(schema.bookings.startAt, weekEnd), inArray(schema.bookings.status, ["confirmed", "in_progress"]))),
    db.select({ s: sql<number>`coalesce(sum(estimate_total),0)` }).from(schema.bookings).where(and(gte(schema.bookings.startAt, dayStart), lt(schema.bookings.startAt, weekEnd), inArray(schema.bookings.status, ["confirmed", "in_progress", "pending"]))),
    db.select({ c: sql<number>`count(*)` }).from(schema.bookings).where(and(eq(schema.bookings.status, "completed"), gte(schema.bookings.startAt, monthStart))),
    db.select({ name: schema.bookingItems.name, c: sql<number>`count(*)` }).from(schema.bookingItems).innerJoin(schema.bookings, eq(schema.bookings.id, schema.bookingItems.bookingId))
      .where(and(gte(schema.bookings.createdAt, new Date(Date.now() - 90 * 86400_000)), inArray(schema.bookings.status, ["confirmed", "in_progress", "completed"])))
      .groupBy(schema.bookingItems.name).orderBy(desc(sql`count(*)`)).limit(5),
    sumDone(dayStart), sumDone(at(monday, 0)), sumDone(monthStart),
  ]);
  const hoursOk = await getFlag("hours_confirmed");
  const samplesOk = await getFlag("samples_reviewed");
  return (
    <>
      <div className="admin-top"><h1>{a.dash.title}</h1><Link className="btn btn-gold btn-sm" href="/admin/bookings/new">+ {a.nav.newBooking}</Link></div>
      <Flash sp={sp} okText={a.common.saved} />
      {!hoursOk && <p className="warn">⚠ {a.dash.warnHours} <Link href="/admin/hours">→ {a.nav.hours}</Link></p>}
      {!samplesOk && <form action={markSamplesReviewed} className="warn">⚠ {a.dash.warnSamples} <Link href="/admin/services">→ {a.nav.services}</Link> <button className="btn btn-ghost btn-sm" style={{ marginLeft: 8 }}>Ellenőriztem ✓</button></form>}
      {!process.env.SMTP_HOST && <p className="warn">⚠ {a.dash.warnSmtp}</p>}
      {!process.env.SITE_URL && <p className="warn">⚠ {a.dash.warnUrl}</p>}
      <div className="stats">
        <div className="stat"><b>{pending.length}</b><span>{a.dash.pending}</span></div>
        <div className="stat"><b>{todays.length}</b><span>{a.dash.today}</span></div>
        <div className="stat"><b>{Number(upcoming[0].c)}</b><span>{a.dash.upcoming}</span></div>
        <div className="stat"><b>{huf(Number(expected[0].s))}</b><span>{a.dash.expected}</span></div>
        <div className="stat"><b>{huf(revToday)}</b><span>{a.dash.revenueToday}</span></div>
        <div className="stat"><b>{huf(revWeek)}</b><span>{a.dash.revenueWeek}</span></div>
        <div className="stat"><b>{huf(revMonth)}</b><span>{a.dash.revenueMonth}</span></div>
        <div className="stat"><b>{Number(doneMonth[0].c)}</b><span>{a.dash.doneMonth}</span></div>
      </div>
      <p className="muted small">{a.dash.revenueNote}</p>
      <div className="grid grid-2" style={{ gap: 20, marginTop: 16 }}>
        <div className="card">
          <h2 style={{ fontSize: "1.3rem" }}>{a.dash.pending}</h2>
          {pending.length === 0 ? <p className="muted">{a.common.none}</p> : (
            <table className="tbl"><tbody>{pending.map((b) => (
              <tr key={b.id}><td>{fdt(b.startAt)}–{ft(b.endAt)}<br /><span className="muted small">{b.customerName} · {b.carBrand} {b.carModel}</span></td>
                <td style={{ textAlign: "right" }}><Link className="btn btn-gold btn-sm" href={`/admin/bookings/${b.id}`}>{a.dash.open}</Link></td></tr>
            ))}</tbody></table>
          )}
        </div>
        <div className="card">
          <h2 style={{ fontSize: "1.3rem" }}>{a.dash.today}</h2>
          {todays.length === 0 ? <p className="muted">{a.common.none}</p> : (
            <table className="tbl"><tbody>{todays.map((b) => (
              <tr key={b.id}><td><Link href={`/admin/bookings/${b.id}`}>{ft(b.startAt)}–{ft(b.estimatedEndAt ?? b.endAt)}</Link><br /><span className="muted small">{b.customerName}</span></td>
                <td style={{ textAlign: "right" }}><span className={`badge ${b.status}`}>{a.statusShort[b.status as keyof typeof a.statusShort]}</span></td></tr>
            ))}</tbody></table>
          )}
        </div>
        <div className="card">
          <h2 style={{ fontSize: "1.3rem" }}>{a.dash.popular}</h2>
          {popular.length === 0 ? <p className="muted">{a.common.none}</p> : <ol>{popular.map((p, i) => <li key={i}>{pick(p.name, "hu")} – {Number(p.c)}</li>)}</ol>}
        </div>
      </div>
    </>
  );
}
