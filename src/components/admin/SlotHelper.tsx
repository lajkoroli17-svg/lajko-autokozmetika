"use client";
import { useEffect, useState } from "react";
/** Dátum + időpont mező, alatta az adott napon szabad kezdési időpontokkal (kattintásra kitölti). */
export default function SlotHelper({ defaultDate, defaultTime, duration, exclude }: { defaultDate: string; defaultTime?: string; duration: number; exclude?: number }) {
  const [date, setDate] = useState(defaultDate);
  const [time, setTime] = useState(defaultTime ?? "");
  const [slots, setSlots] = useState<{ label: string; end: string }[] | null>(null);
  useEffect(() => {
    if (!date || !duration) return;
    setSlots(null);
    fetch(`/api/admin/slots?date=${date}&duration=${duration}${exclude ? `&exclude=${exclude}` : ""}`).then((r) => r.json()).then((j) => setSlots(j.slots ?? [])).catch(() => setSlots([]));
  }, [date, duration, exclude]);
  return (
    <div>
      <div className="form-grid">
        <div className="field"><label>Dátum</label><input type="date" name="date" className="input" value={date} onChange={(e) => setDate(e.target.value)} required /></div>
        <div className="field"><label>Kezdés</label><input type="time" name="time" step={300} className="input" value={time} onChange={(e) => setTime(e.target.value)} required /></div>
      </div>
      <p className="small muted" style={{ margin: "0 0 6px" }}>Szabad kezdési időpontok ({duration} perces munkára):</p>
      {slots === null ? <p className="small muted">Betöltés…</p> : slots.length === 0 ? <p className="small muted">Ezen a napon nincs elég hosszú szabad sáv.</p> : (
        <div className="slots" style={{ marginBottom: 12 }}>{slots.map((s) => <button type="button" key={s.label} className={`slot${time === s.label ? " sel" : ""}`} onClick={() => setTime(s.label)} title={`vége: ${s.end}`}>{s.label}</button>)}</div>
      )}
    </div>
  );
}
