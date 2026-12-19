import type { I18n } from "@/db/schema";

export const locales = ["hu", "de", "en"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "hu";
export const localeNames: Record<Locale, string> = { hu: "Magyar", de: "Deutsch", en: "English" };
export const localeFlags: Record<Locale, string> = { hu: "🇭🇺", de: "🇩🇪", en: "🇬🇧" };
export const htmlLang: Record<Locale, string> = { hu: "hu-HU", de: "de-DE", en: "en-GB" };

export function isLocale(x: string | undefined | null): x is Locale {
  return !!x && (locales as readonly string[]).includes(x);
}

/** Belső útvonal (mappanév) → nyelvenkénti URL-szegmens. */
export const routes = {
  home: { hu: "", de: "", en: "" },
  services: { hu: "szolgaltatasok", de: "leistungen", en: "services" },
  booking: { hu: "idopontfoglalas", de: "terminbuchung", en: "booking" },
  partners: { hu: "partnereink", de: "partner", en: "partners" },
  reviews: { hu: "ertekeleseink", de: "bewertungen", en: "reviews" },
  contact: { hu: "kapcsolat", de: "kontakt", en: "contact" },
  privacy: { hu: "adatkezeles", de: "datenschutz", en: "privacy" },
  "car-service": { hu: "autoszerviz", de: "autoservice", en: "car-service" },
  "car-products": { hu: "autos-termekek", de: "autoprodukte", en: "car-products" },
} as const satisfies Record<string, Record<Locale, string>>;
export type RouteKey = keyof typeof routes;

/** Lokalizált URL: href("de","services","belso-takaritas") → /de/leistungen/belso-takaritas */
export function href(locale: Locale, route: RouteKey, ...rest: string[]): string {
  const seg = routes[route][locale];
  return "/" + [locale, seg, ...rest].filter(Boolean).join("/");
}

/** URL-szegmens → belső útvonal (a middleware használja). */
export function internalFromSegment(locale: Locale, segment: string): RouteKey | null {
  for (const [key, map] of Object.entries(routes)) if (map[locale] === segment && segment) return key as RouteKey;
  return null;
}

/** Ugyanannak az oldalnak a megfelelője egy másik nyelven (nyelvváltóhoz). */
export function switchLocalePath(pathname: string, to: Locale): string {
  const parts = pathname.split("/").filter(Boolean);
  const from = isLocale(parts[0]) ? parts[0] : defaultLocale;
  if (!isLocale(parts[0])) return `/${to}`;
  const seg = parts[1];
  if (!seg) return `/${to}`;
  const key = internalFromSegment(from, seg) ?? (seg in routes ? (seg as RouteKey) : null);
  if (!key) return `/${to}`;
  return href(to, key, ...parts.slice(2));
}

/** Háromnyelvű mező kiolvasása magyar tartalékkal. */
export function pick(v: I18n | null | undefined, locale: Locale): string {
  if (!v) return "";
  const s = v[locale];
  return s && s.trim() ? s : v.hu ?? "";
}

export function formatPrice(n: number | null | undefined, locale: Locale): string {
  if (n == null) return "";
  return new Intl.NumberFormat(htmlLang[locale], { maximumFractionDigits: 0 }).format(n).replace(/\u202f|\u00a0/g, " ") + " Ft";
}

export function formatDuration(min: number, locale: Locale): string {
  const h = Math.floor(min / 60), m = min % 60;
  const u = { hu: ["óra", "perc"], de: ["Std.", "Min."], en: ["h", "min"] }[locale];
  return [h ? `${h} ${u[0]}` : "", m ? `${m} ${u[1]}` : ""].filter(Boolean).join(" ");
}
