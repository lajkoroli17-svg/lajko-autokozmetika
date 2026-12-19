import { asc, gte } from "drizzle-orm";
import { db, schema } from "@/db";
import { getFlag, getSetting } from "@/lib/site";
import { todayLocal } from "@/lib/slots";
import { bookingSettingsAction, breakAddAction, breakDeleteAction, closureAddAction, closureDeleteAction, hoursSaveAction } from "../../actions";
import Flash from "@/components/admin/Flash";

const DAYS = ["Hétfő", "Kedd", "Szerda", "Csütörtök", "Péntek", "Szombat", "Vasárnap"];
export default async function Hours({ searchParams }: { searchParams: Promise<{ ok?: string; err?: string }> }) {
  const sp = await searchParams;
  const hours = await db.select().from(schema.businessHours).orderBy(asc(schema.businessHours.weekday));
  const brks = await db.select().from(schema.breaks).orderBy(asc(schema.breaks.weekday), asc(schema.breaks.start));
  const closures = await db.select().from(schema.closures).where(gte(schema.closures.endDate, todayLocal())).orderBy(asc(schema.closures.startDate));
  const cfg = await getSetting("booking");
  const confirmed = await getFlag("hours_confirmed");
  return (
    <>
      <div className="admin-top"><h1>Nyitvatartás és foglalás</h1></div>
      <Flash sp={sp} />
      {!confirmed && <p className="warn">⚠ A lenti nyitvatartás a specifikáció példája (H–P 08:00–20:00). Állítsd be a valósat, és mentsd el – a weboldal csak mentés után jeleníti meg.</p>}
      <div className="grid grid-2" style={{ gap: 20, alignItems: "start" }}>
        <form action={hoursSaveAction} className="card">
          <h2 style={{ fontSize: "1.25rem" }}>Nyitvatartás</h2>
          <table className="tbl"><tbody>{hours.map((h) => (
            <tr key={h.weekday}>
              <td><label className="checkbox"><input type="checkbox" name={`open_${h.weekday}`} defaultChecked={!h.closed} /> {DAYS[h.weekday - 1]}</label></td>
              <td><input type="time" name={`from_${h.weekday}`} defaultValue={h.open ?? "08:00"} className="input" style={{ padding: "6px 8px" }} /></td>
              <td><input type="time" name={`to_${h.weekday}`} defaultValue={h.close ?? "17:00"} className="input" style={{ padding: "6px 8px" }} /></td>
            </tr>
          ))}</tbody></table>
          <p className="small muted">Bepipálva = nyitva. Mentéskor a weboldalon és a Google-nek szóló adatokban is frissül.</p>
          <button className="btn btn-gold">Nyitvatartás mentése</button>
        </form>

        <div className="card">
          <h2 style={{ fontSize: "1.25rem" }}>Szünetek</h2>
          <table className="tbl"><tbody>{brks.length === 0 ? <tr><td className="muted">Nincs szünet.</td></tr> : brks.map((b) => (
            <tr key={b.id}><td>{DAYS[b.weekday - 1]}</td><td>{b.start}–{b.end}</td><td style={{ textAlign: "right" }}><form action={breakDeleteAction}><input type="hidden" name="id" value={b.id} /><button className="btn btn-ghost btn-sm">Törlés</button></form></td></tr>
          ))}</tbody></table>
          <form action={breakAddAction} style={{ marginTop: 12 }}>
            <div className="form-grid">{DAYS.map((d, i) => <label key={d} className="checkbox"><input type="checkbox" name="weekday" value={i + 1} defaultChecked={i < 5} /> {d}</label>)}</div>
            <div style={{ display: "flex", gap: 8, marginTop: 8 }}><input type="time" name="start" defaultValue="12:00" className="input" /><input type="time" name="end" defaultValue="12:30" className="input" /><button className="btn btn-outline btn-sm">Hozzáadás</button></div>
          </form>
        </div>

        <div className="card">
          <h2 style={{ fontSize: "1.25rem" }}>Szabadság, ünnep, időpont letiltása</h2>
          <table className="tbl"><tbody>{closures.length === 0 ? <tr><td className="muted">Nincs közelgő lezárás.</td></tr> : closures.map((c) => (
            <tr key={c.id}><td>{c.startDate}{c.endDate !== c.startDate ? ` – ${c.endDate}` : ""}<br /><span className="muted small">{c.startTime ? `${c.startTime}–${c.endTime}` : "egész nap"} · {c.reason ?? ""}</span></td>
              <td style={{ textAlign: "right" }}><form action={closureDeleteAction}><input type="hidden" name="id" value={c.id} /><button className="btn btn-ghost btn-sm">Törlés</button></form></td></tr>
          ))}</tbody></table>
          <form action={closureAddAction} style={{ marginTop: 12 }}>
            <div className="form-grid">
              <div className="field"><label>Első nap</label><input type="date" name="startDate" className="input" required /></div>
              <div className="field"><label>Utolsó nap</label><input type="date" name="endDate" className="input" /></div>
              <div className="field"><label>Ettől (üres = egész nap)</label><input type="time" name="startTime" className="input" /></div>
              <div className="field"><label>Eddig</label><input type="time" name="endTime" className="input" /></div>
            </div>
            <div className="field"><label>Ok (csak az adminban látszik)</label><input name="reason" className="input" placeholder="pl. szabadság" /></div>
            <button className="btn btn-outline btn-sm">Letiltás hozzáadása</button>
          </form>
          <p className="small muted">A meglévő foglalásokat a lezárás nem törli; azokat külön kell kezelni.</p>
        </div>

        <form action={bookingSettingsAction} className="card">
          <h2 style={{ fontSize: "1.25rem" }}>Foglalási beállítások</h2>
          <div className="form-grid">
            <div className="field"><label>Időpont-lépésköz</label><select name="slotStepMin" defaultValue={cfg.slotStepMin} className="input"><option value={15}>15 perc</option><option value={30}>30 perc</option><option value={60}>60 perc</option></select></div>
            <div className="field"><label>Pufferidő két munka között (perc)</label><input type="number" name="bufferMin" min={0} max={240} step={5} defaultValue={cfg.bufferMin} className="input" /></div>
            <div className="field"><label>Legkorábbi foglalás (óra múlva)</label><input type="number" name="minLeadHours" min={0} max={168} defaultValue={cfg.minLeadHours} className="input" /></div>
            <div className="field"><label>Legfeljebb ennyi nappal előre</label><input type="number" name="maxDaysAhead" min={1} max={365} defaultValue={cfg.maxDaysAhead} className="input" /></div>
          </div>
          <div className="field"><label>Szünet kezelése hosszú munkánál</label>
            <select name="breakMode" defaultValue={cfg.breakMode} className="input">
              <option value="pause">A munka a szünet alatt szünetel, a befejezés kitolódik</option>
              <option value="avoid">A munka nem nyúlhat át a szüneten</option>
            </select></div>
          <div className="field"><label>Új foglalási igényről értesítés erre az e-mail-címre</label><input type="email" name="adminNotifyEmail" defaultValue={cfg.adminNotifyEmail ?? ""} className="input" /></div>
          <button className="btn btn-gold">Mentés</button>
        </form>
      </div>
    </>
  );
}
