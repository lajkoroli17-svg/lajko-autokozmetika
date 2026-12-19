import "server-only";
import { cache } from "react";
import { and, asc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { formatPrice, pick, type Locale } from "./i18n";
import { getDict } from "./dict";
import { getContent, getHours, getSetting, getSocialLinks, getFlag, siteUrl } from "./site";
import type { I18n } from "@/db/schema";

export type ServiceRow = typeof schema.services.$inferSelect;

export const getCatalog = cache(async (module = "cosmetics") => {
  const rows = await db.select({ s: schema.services, c: schema.serviceCategories }).from(schema.services)
    .innerJoin(schema.serviceCategories, eq(schema.serviceCategories.id, schema.services.categoryId))
    .where(and(eq(schema.services.active, true), eq(schema.serviceCategories.active, true), eq(schema.serviceCategories.module, module)))
    .orderBy(asc(schema.serviceCategories.sort), asc(schema.services.sort));
  const cats: { cat: typeof schema.serviceCategories.$inferSelect; services: ServiceRow[] }[] = [];
  for (const r of rows) {
    let g = cats.find((x) => x.cat.id === r.c.id);
    if (!g) cats.push((g = { cat: r.c, services: [] }));
    g.services.push(r.s);
  }
  return { cats, services: rows.map((r) => r.s) };
});

export function priceLabel(s: Pick<ServiceRow, "priceType" | "price" | "unit">, locale: Locale): string {
  const t = getDict(locale);
  if (s.priceType === "quote" || s.price == null) return t.common.quote;
  const u = pick(s.unit, locale);
  return formatPrice(s.price, locale) + (u ? ` / ${u}` : "");
}

/** Admin által felülírható szöveg; ha nincs felülírva, a szótár alapértelmezése. */
export async function contentText(key: string, locale: Locale, fallback: string) {
  const c = (await getContent()) as Record<string, I18n | undefined>;
  return pick(c[key], locale) || fallback;
}

export async function localBusinessLd(locale: Locale) {
  const biz = await getSetting("business");
  const seo = await getSetting("seo");
  const t = getDict(locale);
  const social = await getSocialLinks();
  const confirmed = await getFlag("hours_confirmed");
  const { hours, breaks } = await getHours();
  const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
  const spec = confirmed ? hours.filter((h) => !h.closed && h.open && h.close).flatMap((h) => {
    // szünetek mentén több sávra bontva
    const b = breaks.filter((x) => x.weekday === h.weekday).sort((a, c) => a.start.localeCompare(c.start));
    const ranges: [string, string][] = [];
    let cur = h.open!;
    for (const x of b) { if (x.start > cur && x.start < h.close!) ranges.push([cur, x.start]); cur = x.end > cur ? x.end : cur; }
    ranges.push([cur, h.close!]);
    return ranges.map(([o, c]) => ({ "@type": "OpeningHoursSpecification", dayOfWeek: `https://schema.org/${days[h.weekday - 1]}`, opens: o, closes: c }));
  }) : undefined;
  const { services } = await getCatalog();
  const base = siteUrl();
  return {
    "@context": "https://schema.org",
    "@type": "AutoWash",
    "@id": `${base}/#business`,
    name: biz.name,
    url: `${base}/${locale}`,
    telephone: biz.phoneIntl,
    email: biz.email ?? undefined,
    image: `${base}/og.png`,
    logo: `${base}/icon.svg`,
    description: t.seo.homeDescription,
    address: { "@type": "PostalAddress", streetAddress: biz.street, postalCode: biz.postalCode, addressLocality: biz.city, addressRegion: "Bács-Kiskun", addressCountry: biz.country },
    geo: biz.lat != null && biz.lng != null ? { "@type": "GeoCoordinates", latitude: biz.lat, longitude: biz.lng } : undefined,
    hasMap: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${biz.name}, ${biz.street}, ${biz.postalCode} ${biz.city}`)}`,
    areaServed: { "@type": "City", name: "Kalocsa" },
    paymentAccepted: "Cash",
    currenciesAccepted: "HUF",
    openingHoursSpecification: spec,
    sameAs: [...social.map((s) => s.url), ...(seo.googleBusinessUrl ? [seo.googleBusinessUrl] : [])],
    makesOffer: services.map((s) => ({
      "@type": "Offer",
      itemOffered: { "@type": "Service", name: pick(s.name, locale), url: `${base}/${locale}` },
      ...(s.priceType !== "quote" && s.price != null ? { price: s.price, priceCurrency: "HUF" } : {}),
    })),
  };
}
