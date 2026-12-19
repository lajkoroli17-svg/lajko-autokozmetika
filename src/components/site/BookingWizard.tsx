"use client";
import { useEffect, useMemo, useState } from "react";
import type { Dict } from "@/i18n/hu";
import { formatDuration, formatPrice, htmlLang, type Locale } from "@/lib/i18n";

type Svc = { id: number; name: string; desc: string; priceType: string; price: number | null; unit: string; durationMin: number; priceLabel: string };
type Props = {
  locale: Locale; t: Dict["booking"]; common: { cashOnly: string; quote: string; weekdays: string[]; privacy: string };
  privacyHref: string; services: Svc[]; preselect: number | null; openWeekdays: number[]; closures: [string, string][]; today: string; maxDays: number;
};
type SlotT = { start: string; label: string; end: string };

const addDays = (d: string, n: number) => { const x = new Date(d + "T12:00:00Z"); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
const wd = (d: string) => { const g = new Date(d + "T12:00:00Z").getUTCDay(); return g === 0 ? 7 : g; };

export default function BookingWizard(p: Props) {
  const { t } = p;
  const [step, setStep] = useState(1);
  const [sel, setSel] = useState<Record<number, number>>(() => (p.preselect && p.services.some((s) => s.id === p.preselect) ? { [p.preselect]: 1 } : {}));
  const [car, setCar] = useState({ carBrand: "", carModel: "", carYear: "", plate: "" });
  const [date, setDate] = useState<string | null>(null);
  const [slots, setSlots] = useState<SlotT[] | null>(null);
  const [slot, setSlot] = useState<SlotT | null>(null);
  const [form, setForm] = useState({ customerName: "", email: "", phone: "", notes: "", privacy: false, website: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [nonce, setNonce] = useState(0);

  const chosen = p.services.filter((s) => sel[s.id]);
  const itemsParam = chosen.map((s) => `${s.id}:${sel[s.id]}`).join(",");
  const totals = useMemo(() => {
    let dur = 0, price = 0, quote = false;
    for (const s of chosen) {
      const q = s.priceType === "per_unit" ? sel[s.id] : 1;
      dur += s.priceType === "per_unit" ? s.durationMin * q : s.durationMin;
      if (s.priceType === "quote" || s.price == null) quote = true; else price += s.price * q;
    }
    return { dur, price, quote };
  }, [chosen, sel]);

  const days = useMemo(() => Array.from({ length: p.maxDays + 1 }, (_, i) => addDays(p.today, i)).map((d) => ({
    d, disabled: !p.openWeekdays.includes(wd(d)) || p.closures.some(([a, b]) => d >= a && d <= b),
  })), [p.today, p.maxDays, p.openWeekdays, p.closures]);

  useEffect(() => {
    if (!date || !itemsParam) return;
    setSlots(null); setSlot(null);
    const ctrl = new AbortController();
    fetch(`/api/slots?date=${date}&items=${encodeURIComponent(itemsParam)}`, { signal: ctrl.signal })
      .then((r) => r.json()).then((j) => setSlots(j.slots ?? [])).catch(() => {});
    return () => ctrl.abort();
  }, [date, itemsParam, nonce]);

  const toggle = (id: number) => setSel((s) => { const n = { ...s }; if (n[id]) delete n[id]; else n[id] = 1; return n; });
  const qty = (id: number, d: number) => setSel((s) => ({ ...s, [id]: Math.min(20, Math.max(1, (s[id] ?? 1) + d)) }));
  const carOk = car.carBrand.trim() && car.carModel.trim() && (!car.carYear || /^\d{4}$/.test(car.carYear));
  const formOk = form.customerName.trim().length >= 2 && /\S+@\S+\.\S+/.test(form.email) && /^[+0-9 ()\/-]{6,25}$/.test(form.phone.trim()) && form.privacy;

  async function submit() {
    if (!slot || !date) return;
    setBusy(true); setError(null);
    try {
      const r = await fetch("/api/bookings", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: chosen.map((s) => ({ serviceId: s.id, quantity: sel[s.id] })), date, start: slot.start, locale: p.locale,
          customerName: form.customerName, email: form.email, phone: form.phone, notes: form.notes || null,
          carBrand: car.carBrand, carModel: car.carModel, carYear: car.carYear ? Number(car.carYear) : null, plate: car.plate || null,
          privacy: form.privacy, website: form.website,
        }),
      });
      const j = await r.json();
      if (r.ok) { setDone(j.code); window.scrollTo({ top: 0, behavior: "smooth" }); return; }
      if (j.error === "slot_taken") { setError(t.errSlotTaken); setStep(3); setNonce((n) => n + 1); }
      else if (j.error === "rate") setError(t.errRate);
      else if (j.error === "invalid") setError(t.errValidation);
      else setError(t.errGeneric);
    } catch { setError(t.errGeneric); } finally { setBusy(false); }
  }

  if (done) return (
    <div className="card success reveal">
      <h2>{t.successTitle}</h2>
      <p>{t.successText}</p>
      <p className="code">{done}</p>
      <p className="muted">{t.pendingNote}</p>
      <p className="cash-badge">💵 {p.common.cashOnly}</p>
    </div>
  );

  const dayLabel = (d: string) => new Intl.DateTimeFormat(htmlLang[p.locale], { month: "short", day: "numeric", timeZone: "UTC" }).format(new Date(d + "T12:00:00Z"));
  const longDate = (d: string) => new Intl.DateTimeFormat(htmlLang[p.locale], { year: "numeric", month: "long", day: "numeric", weekday: "long", timeZone: "UTC" }).format(new Date(d + "T12:00:00Z"));

  return (
    <div className="wizard">
      <div>
        <ol className="steps" aria-label="Lépések">
          {[t.step1, t.step2, t.step3, t.step4].map((s, i) => <li key={s} className={step === i + 1 ? "on" : step > i + 1 ? "done" : ""} aria-current={step === i + 1 ? "step" : undefined}>{i + 1}. {s}</li>)}
        </ol>
        {error && <p className="notice" role="alert" style={{ color: "var(--danger)", borderColor: "var(--danger)" }}>{error}</p>}

        {step === 1 && (
          <div>
            <h2>{t.chooseServices}</h2>
            {p.services.map((s) => (
              <div key={s.id} className={`svc-pick${sel[s.id] ? " sel" : ""}`} onClick={() => toggle(s.id)}>
                <label style={{ display: "flex", gap: 12, alignItems: "flex-start", cursor: "pointer", flex: 1 }} onClick={(e) => e.stopPropagation()}>
                  <input type="checkbox" checked={!!sel[s.id]} onChange={() => toggle(s.id)} />
                  <span><strong>{s.name}</strong><br /><span className="muted small">{s.priceLabel} · {formatDuration(s.durationMin, p.locale)}{s.priceType === "per_unit" ? ` / ${s.unit}` : ""}</span></span>
                </label>
                {sel[s.id] && s.priceType === "per_unit" && (
                  <span className="qty" onClick={(e) => e.stopPropagation()} aria-label={t.quantity}>
                    <button type="button" onClick={() => qty(s.id, -1)} aria-label="−">−</button><b>{sel[s.id]}</b><button type="button" onClick={() => qty(s.id, 1)} aria-label="+">+</button>
                  </span>
                )}
              </div>
            ))}
            <button className="btn btn-gold" disabled={!chosen.length} onClick={() => setStep(2)}>{t.next}</button>
          </div>
        )}

        {step === 2 && (
          <div>
            <h2>{t.step2}</h2>
            <div className="grid grid-2" style={{ gap: 0, columnGap: 16 }}>
              <div className="field"><label htmlFor="b">{t.carBrand} *</label><input id="b" className="input" value={car.carBrand} maxLength={60} autoComplete="off" onChange={(e) => setCar({ ...car, carBrand: e.target.value })} /></div>
              <div className="field"><label htmlFor="m">{t.carModel} *</label><input id="m" className="input" value={car.carModel} maxLength={80} onChange={(e) => setCar({ ...car, carModel: e.target.value })} /></div>
              <div className="field"><label htmlFor="y">{t.carYear}</label><input id="y" className="input" inputMode="numeric" maxLength={4} value={car.carYear} onChange={(e) => setCar({ ...car, carYear: e.target.value.replace(/\D/g, "") })} /></div>
              <div className="field"><label htmlFor="pl">{t.plate}</label><input id="pl" className="input" maxLength={15} value={car.plate} onChange={(e) => setCar({ ...car, plate: e.target.value.toUpperCase() })} /></div>
            </div>
            <div className="btn-row"><button className="btn btn-ghost" onClick={() => setStep(1)}>{t.back}</button><button className="btn btn-gold" disabled={!carOk} onClick={() => setStep(3)}>{t.next}</button></div>
          </div>
        )}

        {step === 3 && (
          <div>
            <h2>{t.chooseDay}</h2>
            <div className="days" role="listbox" aria-label={t.chooseDay}>
              {days.map(({ d, disabled }) => (
                <button key={d} type="button" className={`day${date === d ? " sel" : ""}`} disabled={disabled} onClick={() => setDate(d)} role="option" aria-selected={date === d}>
                  <small>{p.common.weekdays[wd(d) - 1].slice(0, 3)}</small>{dayLabel(d)}
                </button>
              ))}
            </div>
            {date && (
              <div style={{ marginTop: 24 }}>
                <h3>{t.chooseTime} – {longDate(date)}</h3>
                {slots === null ? <p className="muted">{t.loadingSlots}</p> : slots.length === 0 ? <p className="muted">{t.noSlots}</p> : (
                  <div className="slots">{slots.map((s) => <button key={s.start} type="button" className={`slot${slot?.start === s.start ? " sel" : ""}`} onClick={() => setSlot(s)} title={`${s.label}–${s.end}`}>{s.label}</button>)}</div>
                )}
              </div>
            )}
            <div className="btn-row" style={{ marginTop: 20 }}><button className="btn btn-ghost" onClick={() => setStep(2)}>{t.back}</button><button className="btn btn-gold" disabled={!slot} onClick={() => setStep(4)}>{t.next}</button></div>
          </div>
        )}

        {step === 4 && (
          <form onSubmit={(e) => { e.preventDefault(); if (formOk) submit(); }} noValidate>
            <h2>{t.step4}</h2>
            <div className="field"><label htmlFor="n">{t.name} *</label><input id="n" className="input" autoComplete="name" maxLength={100} value={form.customerName} onChange={(e) => setForm({ ...form, customerName: e.target.value })} /></div>
            <div className="grid grid-2" style={{ gap: 0, columnGap: 16 }}>
              <div className="field"><label htmlFor="e">{t.email} *</label><input id="e" type="email" className="input" autoComplete="email" maxLength={200} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
              <div className="field"><label htmlFor="ph">{t.phone} *</label><input id="ph" type="tel" className="input" autoComplete="tel" maxLength={25} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
            </div>
            <div className="field"><label htmlFor="no">{t.notes}</label><textarea id="no" className="input" rows={3} maxLength={1000} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
            <div className="hp" aria-hidden><label>Website<input tabIndex={-1} autoComplete="off" value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} /></label></div>
            <label className="checkbox"><input type="checkbox" checked={form.privacy} onChange={(e) => setForm({ ...form, privacy: e.target.checked })} /><span>{t.privacyConsent} <a href={p.privacyHref} target="_blank" rel="noopener">{p.common.privacy}</a></span></label>
            <p className="cash-badge">💵 {p.common.cashOnly}</p>
            <div className="btn-row" style={{ marginTop: 10 }}><button type="button" className="btn btn-ghost" onClick={() => setStep(3)}>{t.back}</button><button className="btn btn-gold" type="submit" disabled={!formOk || busy}>{busy ? t.sending : t.submit}</button></div>
          </form>
        )}
      </div>

      <aside className="card summary-box" aria-live="polite">
        <h3>{t.summary}</h3>
        {chosen.length === 0 ? <p className="muted small">—</p> : (
          <ul style={{ paddingLeft: 18, margin: "0 0 12px" }}>{chosen.map((s) => <li key={s.id}>{s.name}{s.priceType === "per_unit" ? ` × ${sel[s.id]}` : ""}</li>)}</ul>
        )}
        {chosen.length > 0 && <>
          <p className="small" style={{ margin: 0 }}>{t.totalDuration}: <b>{formatDuration(totals.dur, p.locale)}</b></p>
          <p className="small">{t.totalPrice}: <b className="price" style={{ fontSize: "1.2rem" }}>{totals.price || !totals.quote ? formatPrice(totals.price, p.locale) : p.common.quote}</b>{totals.quote && totals.price > 0 ? <span className="muted"> {t.quoteIncluded}</span> : null}</p>
        </>}
        {car.carBrand && <p className="small muted">{car.carBrand} {car.carModel} {car.carYear}</p>}
        {date && slot && <p className="small">{longDate(date)}<br /><b>{slot.label}–{slot.end}</b></p>}
        <p className="small" style={{ color: "var(--gold-2)" }}>{p.common.cashOnly}</p>
      </aside>
    </div>
  );
}
