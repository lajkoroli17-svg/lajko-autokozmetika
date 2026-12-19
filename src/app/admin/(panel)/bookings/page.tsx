import Link from "next/link";
import { and, asc, desc, eq, gte, ilike, lt, lte, or, inArray } from "drizzle-orm";
import { db, schema } from "@/db";
import { adminDict } from "@/lib/admin-i18n";
import { fdt, ft, huf, isoDate } from "@/lib/admin-format";
import { at, todayLocal } from "@/lib/slots";

type SP = { view?: string; date?: string; status?: string; q?: string };
const addDays = (d: string, n: number) => { const x = new Date(d + "T12:00:00Z"); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
const wdIdx = (d: string) => (new Date(d + "T12:00:00Z").getUTCDay() + 6) % 7;

export default async function Bookings({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const { a } = await adminDict();
  const view = ["list", "day", "week", "month"].includes(sp.view ?? "") ? sp.view! : "list";
  const date = /^\d{4}-\d{2}-\d{2}$/.test(sp.date ?? "") ? sp.date! : todayLocal();
  const status = sp.status && sp.status in a.status ? sp.status : "";
  const q = (sp.q ?? "").trim().slice(0, 80);
  const link = (o: Partial<SP>) => "/admin/bookings?" + new URLSearchParams(Object.entries({ view, date, status, q, ...o }).filter(([, v]) => v) as [string, string][]).toString();

  let from: string, to: string;
  if (view === "day") { from = date; to = addDays(date, 1); }
  else if (view === "week") { from = addDays(date, -wdIdx(date)); to = addDays(from, 7); }
  else if (view === "month") { const first = date.slice(0, 8) + "01"; from = addDays(first, -wdIdx(first)); const nm = new Date(first + "T12:00:00Z"); nm.setUTCMonth(nm.getUTCMonth() + 1); const last = nm.toISOString().slice(0, 10); to = addDays(last, (7 - wdIdx(last)) % 7); }
  else { from = ""; to = ""; }

  const conds = [];
  if (status) conds.push(eq(schema.bookings.status, status));
  if (q) conds.push(or(ilike(schema.bookings.customerName, `%${q}%`), ilike(schema.bookings.phone, `%${q}%`), ilike(schema.bookings.email, `%${q}%`), ilike(schema.bookings.code, `%${q}%`), ilike(schema.bookings.plate, `%${q}%`)));
  if (view !== "list") { conds.push(gte(schema.bookings.startAt, at(from, 0)), lt(schema.bookings.startAt, at(to, 0))); if (!status) conds.push(inArray(schema.bookings.status, ["pending", "confirmed", "in_progress", "completed", "no_show"])); }
  else if (!status && !q) conds.push(gte(schema.bookings.startAt, at(addDays(todayLocal(), -1), 0)));
  const rows = await db.select().from(schema.bookings).where(conds.length ? and(...conds) : undefined)
    .orderBy(view === "list" && (status === "completed" || q) ? desc(schema.bookings.startAt) : asc(schema.bookings.startAt)).limit(500);
  const closures = view !== "list" ? await db.select().from(schema.closures).where(and(lte(schema.closures.startDate, to), gte(schema.closures.endDate, from))) : [];
  const byDay = (d: string) => rows.filter((b) => isoDate(b.startAt) === d);
  const closureOn = (d: string) => closures.filter((c) => c.startDate <= d && c.endDate >= d);
  const shift = view === "day" ? 1 : view === "week" ? 7 : 30;
  const dayNames = ["H", "K", "Sze", "Cs", "P", "Szo", "V"];
  const Chip = ({ b }: { b: (typeof rows)[number] }) => <Link className={`chip ${b.status}`} href={`/admin/bookings/${b.id}`} title={`${b.customerName} – ${a.statusShort[b.status as keyof typeof a.statusShort]}`}>{ft(b.startAt)} {b.customerName}</Link>;

  return (
    <>
      <div className="admin-top"><h1>{a.nav.bookings}</h1><Link className="btn btn-gold btn-sm" href="/admin/bookings/new">+ {a.nav.newBooking}</Link></div>
      <div className="toolbar">
        {[["list", "Lista"], ["day", "Nap"], ["week", "Hét"], ["month", "Hónap"]].map(([v, l]) => <Link key={v} href={link({ view: v })} className={`btn btn-ghost btn-sm${view === v ? " on" : ""}`}>{l}</Link>)}
        {view !== "list" && <>
          <Link className="btn btn-ghost btn-sm" href={link({ date: addDays(date, -shift) })}>←</Link>
          <Link className="btn btn-ghost btn-sm" href={link({ date: todayLocal() })}>Ma</Link>
          <Link className="btn btn-ghost btn-sm" href={link({ date: addDays(date, shift) })}>→</Link>
          <strong style={{ marginLeft: 6 }}>{view === "month" ? date.slice(0, 7) : view === "week" ? `${from} – ${addDays(to, -1)}` : date}</strong>
        </>}
        <form style={{ display: "flex", gap: 6, marginLeft: "auto", flexWrap: "wrap" }}>
          <input type="hidden" name="view" value={view} /><input type="hidden" name="date" value={date} />
          <select name="status" defaultValue={status} className="input" style={{ width: "auto" }}><option value="">{a.common.all}</option>{Object.entries(a.statusShort).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
          <input name="q" defaultValue={q} placeholder="Név, telefon, e-mail, rendszám, azonosító" className="input" style={{ width: 260 }} />
          <button className="btn btn-outline btn-sm">{a.common.search}</button>
        </form>
      </div>

      {view === "list" && (
        <div className="tbl-wrap"><table className="tbl">
          <thead><tr><th>{a.common.time}</th><th>Vendég</th><th>Autó</th><th>Becsült ár</th><th>Állapot</th></tr></thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={5} className="muted">{a.common.none}</td></tr>}
            {rows.map((b) => (
              <tr key={b.id}>
                <td><Link href={`/admin/bookings/${b.id}`}>{fdt(b.startAt)}–{ft(b.estimatedEndAt ?? b.endAt)}</Link><br /><span className="muted small">{b.code}</span></td>
                <td>{b.customerName}<br /><span className="muted small">{b.phone}</span></td>
                <td>{b.carBrand} {b.carModel}{b.plate ? <><br /><span className="muted small">{b.plate}</span></> : null}</td>
                <td>{huf(b.estimateTotal)}{b.hasQuoteItems ? " +" : ""}</td>
                <td><span className={`badge ${b.status}`}>{a.statusShort[b.status as keyof typeof a.statusShort]}</span></td>
              </tr>
            ))}
          </tbody>
        </table></div>
      )}

      {view === "day" && (
        <div className="card">
          {closureOn(date).map((c) => <span key={c.id} className="chip closure">⛔ {c.startTime ? `${c.startTime}–${c.endTime}` : "Egész nap"} {c.reason ?? "Letiltva"}</span>)}
          {byDay(date).length === 0 ? <p className="muted">{a.common.none}</p> : (
            <table className="tbl"><tbody>{byDay(date).map((b) => (
              <tr key={b.id}><td style={{ width: 140 }}><b>{ft(b.startAt)}–{ft(b.estimatedEndAt ?? b.endAt)}</b></td>
                <td><Link href={`/admin/bookings/${b.id}`}>{b.customerName}</Link> · {b.carBrand} {b.carModel}<br /><span className="muted small">{b.phone}</span></td>
                <td><span className={`badge ${b.status}`}>{a.statusShort[b.status as keyof typeof a.statusShort]}</span></td></tr>
            ))}</tbody></table>
          )}
        </div>
      )}

      {view === "week" && (
        <div className="week">
          {Array.from({ length: 7 }, (_, i) => addDays(from, i)).map((d, i) => (
            <div key={d} className={`cal cell${d === todayLocal() ? " today" : ""}`} style={{ display: "block", minHeight: 220, background: "var(--panel)", border: "1px solid var(--line)", borderRadius: 10, padding: 8 }}>
              <Link href={link({ view: "day", date: d })}><b>{dayNames[i]}</b> {d.slice(5)}</Link>
              {closureOn(d).map((c) => <span key={c.id} className="chip closure">⛔ {c.startTime ? `${c.startTime}–${c.endTime}` : "Zárva"}</span>)}
              {byDay(d).map((b) => <Chip key={b.id} b={b} />)}
            </div>
          ))}
        </div>
      )}

      {view === "month" && (
        <div className="cal">
          {dayNames.map((n) => <div key={n} className="head">{n}</div>)}
          {Array.from({ length: Math.round((Date.parse(to) - Date.parse(from)) / 86400_000) }, (_, i) => addDays(from, i)).map((d) => (
            <div key={d} className={`cell${d === todayLocal() ? " today" : ""}${d.slice(0, 7) !== date.slice(0, 7) ? " out" : ""}`}>
              <Link href={link({ view: "day", date: d })}>{Number(d.slice(8))}</Link>
              {closureOn(d).length > 0 && <span className="chip closure">⛔</span>}
              {byDay(d).map((b) => <Chip key={b.id} b={b} />)}
            </div>
          ))}
        </div>
      )}
    </>
  );
}
