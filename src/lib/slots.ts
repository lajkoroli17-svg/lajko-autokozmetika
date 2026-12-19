import { fromZonedTime, toZonedTime, formatInTimeZone } from "date-fns-tz";

export const TZ = "Europe/Budapest";
export type Interval = { start: Date; end: Date };
export type DayRules = {
  open: string | null; close: string | null; closed: boolean;
  breaks: { start: string; end: string }[];
};
export type SlotParams = {
  date: string; // YYYY-MM-DD (budapesti idő)
  rules: DayRules;
  isClosure: boolean;
  busy: Interval[]; // foglalt sávok (pufferrel együtt)
  durationMin: number;
  bufferMin: number;
  stepMin: number;
  breakMode: "pause" | "avoid";
  notBefore: Date; // most + minimális előfutási idő
};
export type Slot = { start: Date; end: Date; blockEnd: Date };

export const toMin = (hhmm: string) => { const [h, m] = hhmm.split(":").map(Number); return h * 60 + m; };
const nextDate = (date: string) => { const d = new Date(date + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + 1); return d.toISOString().slice(0, 10); };
/** Budapesti helyi idő (dátum + percek éjféltől) → időpont. 1440 perc = másnap 00:00. */
export const at = (date: string, min: number): Date => {
  if (min >= 1440) return at(nextDate(date), min - 1440);
  return fromZonedTime(`${date}T${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}:00`, TZ);
};
export const isoWeekday = (date: string) => { const d = toZonedTime(fromZonedTime(`${date}T12:00:00`, TZ), TZ).getDay(); return d === 0 ? 7 : d; };
export const fmtTime = (d: Date) => formatInTimeZone(d, TZ, "HH:mm");
export const todayLocal = () => formatInTimeZone(new Date(), TZ, "yyyy-MM-dd");

/**
 * Szabad kezdési időpontok egy napra.
 * - Csak olyan kezdést ad vissza, amelynél a teljes munka a nyitvatartáson belül elvégezhető.
 * - breakMode "pause": a munka a szünet alatt szünetel, a befejezés kitolódik.
 *   breakMode "avoid": a munka nem nyúlhat át szüneten.
 * - A munka végét követő pufferidő nem eshet más foglalásra.
 */
export function computeSlots(p: SlotParams): Slot[] {
  const { rules } = p;
  if (p.isClosure || rules.closed || !rules.open || !rules.close || p.durationMin <= 0) return [];
  const open = toMin(rules.open), close = toMin(rules.close);
  const brks = rules.breaks.map((b) => [toMin(b.start), toMin(b.end)] as const).filter(([a, b]) => b > a).sort((a, b) => a[0] - b[0]);
  const inBreak = (m: number) => brks.some(([a, b]) => m >= a && m < b);
  const out: Slot[] = [];
  for (let s = open; s + p.durationMin <= close; s += p.stepMin) {
    if (inBreak(s)) continue;
    let end: number;
    if (p.breakMode === "avoid") {
      end = s + p.durationMin;
      if (brks.some(([a, b]) => s < b && end > a)) continue;
    } else {
      // a munkaperceket számoljuk, a szünetek percei nem számítanak bele
      let remaining = p.durationMin, m = s;
      for (const [a, b] of brks) {
        if (b <= m) continue;
        if (a >= m + remaining) break;
        remaining -= a - m; m = b;
      }
      end = m + remaining;
    }
    if (end > close) continue;
    const start = at(p.date, s), jobEnd = at(p.date, end);
    const blockEnd = new Date(jobEnd.getTime() + p.bufferMin * 60_000);
    if (start < p.notBefore) continue;
    if (p.busy.some((b) => start < b.end && blockEnd > b.start)) continue;
    out.push({ start, end: jobEnd, blockEnd });
  }
  return out;
}
