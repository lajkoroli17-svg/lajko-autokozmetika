import { formatInTimeZone } from "date-fns-tz";
import { TZ } from "./slots";
export const fdt = (d: Date) => formatInTimeZone(d, TZ, "yyyy.MM.dd. HH:mm");
export const fd = (d: Date) => formatInTimeZone(d, TZ, "yyyy.MM.dd.");
export const ft = (d: Date) => formatInTimeZone(d, TZ, "HH:mm");
export const huf = (n: number | null | undefined) => n == null ? "–" : new Intl.NumberFormat("hu-HU").format(n).replace(/\u00a0|\u202f/g, " ") + " Ft";
export const isoDate = (d: Date) => formatInTimeZone(d, TZ, "yyyy-MM-dd");
