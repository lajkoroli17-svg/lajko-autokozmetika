"use client";
import { useMemo, useState } from "react";
import SlotHelper from "./SlotHelper";
type Svc = { id: number; name: string; priceType: string; durationMin: number };
/** Szolgáltatásválasztó; a kiválasztás alapján számolja az időtartamot a szabad időpontokhoz. */
export default function ServicePicker({ services, initial, defaultDate, defaultTime, exclude }: { services: Svc[]; initial: Record<number, number>; defaultDate: string; defaultTime?: string; exclude?: number }) {
  const [sel, setSel] = useState<Record<number, number>>(initial);
  const duration = useMemo(() => services.reduce((a, s) => a + (sel[s.id] ? (s.priceType === "per_unit" ? s.durationMin * sel[s.id] : s.durationMin) : 0), 0), [sel, services]);
  return (
    <>
      <div style={{ marginBottom: 12 }}>
        {services.map((s) => (
          <label key={s.id} className="checkbox" style={{ marginBottom: 6 }}>
            <input type="checkbox" name="item" value={s.id} checked={!!sel[s.id]} onChange={(e) => setSel((x) => { const n = { ...x }; if (e.target.checked) n[s.id] = 1; else delete n[s.id]; return n; })} />
            <span style={{ flex: 1 }}>{s.name} <span className="muted small">({s.durationMin} perc{s.priceType === "per_unit" ? " / db" : ""})</span></span>
            {s.priceType === "per_unit" && sel[s.id] ? <input type="number" min={1} max={20} name={`qty_${s.id}`} value={sel[s.id]} onChange={(e) => setSel((x) => ({ ...x, [s.id]: Math.max(1, Math.min(20, Number(e.target.value) || 1)) }))} className="input" style={{ width: 70, padding: "4px 8px" }} /> : null}
          </label>
        ))}
      </div>
      <p className="small">Becsült időtartam: <b>{duration} perc</b></p>
      <SlotHelper defaultDate={defaultDate} defaultTime={defaultTime} duration={duration} exclude={exclude} />
    </>
  );
}
