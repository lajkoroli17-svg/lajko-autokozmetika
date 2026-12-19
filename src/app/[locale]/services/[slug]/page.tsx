import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { and, eq, inArray } from "drizzle-orm";
import { db, schema } from "@/db";
import { formatDuration, href, isLocale, pick, type Locale } from "@/lib/i18n";
import { fill, getDict } from "@/lib/dict";
import { pageMetadata, JsonLd } from "@/lib/seo";
import { priceLabel } from "@/lib/catalog";
import { getModules, getSetting, siteUrl } from "@/lib/site";
import PageHero from "@/components/site/PageHero";
import ServiceCard from "@/components/site/ServiceCard";

type P = { params: Promise<{ locale: string; slug: string }> };
async function load(slug: string) {
  const [r] = await db.select({ s: schema.services, c: schema.serviceCategories }).from(schema.services)
    .innerJoin(schema.serviceCategories, eq(schema.serviceCategories.id, schema.services.categoryId))
    .where(and(eq(schema.services.slug, slug), eq(schema.services.active, true), eq(schema.serviceCategories.active, true))).limit(1);
  if (!r) return null;
  const mods = await getModules();
  const modKey = r.c.module === "carservice" ? "carservice" : "cosmetics";
  if (!mods[modKey]?.enabled) return null;
  return r;
}
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { locale, slug } = await params; if (!isLocale(locale)) return {};
  const r = await load(slug); if (!r) return {};
  const t = getDict(locale);
  const name = pick(r.s.name, locale);
  const price = r.s.priceType === "quote" ? "" : `${t.common.price}: ${priceLabel(r.s, locale)}.`;
  return pageMetadata({ locale, route: "services", rest: [slug], title: fill(t.seo.serviceTitle, { name }), description: fill(t.seo.serviceDescription, { name, price }) });
}
export default async function ServicePage({ params }: P) {
  const { locale: l, slug } = await params; const locale = l as Locale;
  const r = await load(slug); if (!r) notFound();
  const t = getDict(locale);
  const mods = await getModules();
  const biz = await getSetting("business");
  const name = pick(r.s.name, locale);
  const rel = await db.select({ id: schema.serviceRelations.relatedId }).from(schema.serviceRelations).where(eq(schema.serviceRelations.serviceId, r.s.id));
  const related = rel.length ? await db.select().from(schema.services).where(and(inArray(schema.services.id, rel.map((x) => x.id)), eq(schema.services.active, true))) : [];
  const bookingOn = !!mods.booking?.enabled;
  const base = siteUrl();
  return (
    <>
      <JsonLd data={{
        "@context": "https://schema.org", "@type": "Service", name, description: pick(r.s.description, locale), serviceType: pick(r.c.name, locale),
        areaServed: { "@type": "City", name: "Kalocsa" }, provider: { "@id": `${base}/#business`, "@type": "AutoWash", name: biz.name, telephone: biz.phoneIntl,
          address: { "@type": "PostalAddress", streetAddress: biz.street, postalCode: biz.postalCode, addressLocality: biz.city, addressCountry: biz.country } },
        ...(r.s.priceType !== "quote" && r.s.price != null ? { offers: { "@type": "Offer", price: r.s.price, priceCurrency: "HUF" } } : {}),
      }} />
      <PageHero crumbs={[{ href: href(locale, "home"), label: t.nav.home }, { href: href(locale, "services"), label: t.nav.services }, { href: href(locale, "services", slug), label: name }]}
        title={fill(t.seo.serviceTitle, { name })} />
      <section className="block">
        <div className="container grid grid-2" style={{ gap: 40, alignItems: "start" }}>
          <div>
            {r.s.imageId && <img src={`/media/${r.s.imageId}`} alt={`${name} – ${biz.name}, Kalocsa`} style={{ borderRadius: 14, marginBottom: 24, border: "1px solid var(--line)" }} />}
            <h2>{name}</h2>
            <p style={{ whiteSpace: "pre-line" }}>{pick(r.s.description, locale)}</p>
            <p className="muted">{t.common.category}: <Link href={`${href(locale, "services")}#${r.c.slug}`}>{pick(r.c.name, locale)}</Link></p>
          </div>
          <aside className="card">
            <div className="price" style={{ fontSize: "2rem" }}>{priceLabel(r.s, locale)}</div>
            <p className="muted">{t.common.duration}: {formatDuration(r.s.durationMin, locale)}{r.s.priceType === "per_unit" ? ` / ${pick(r.s.unit, locale)}` : ""}</p>
            <p className="cash-badge">💵 {t.common.cashOnly}</p>
            <div className="btn-row" style={{ marginTop: 16 }}>
              {bookingOn && r.s.bookable && r.c.module === "cosmetics" ? <Link className="btn btn-gold" href={`${href(locale, "booking")}?s=${r.s.id}`}>{t.services.bookThis}</Link> : <p className="muted small">{t.services.notBookable}</p>}
              <a className="btn btn-outline" href={`tel:${biz.phoneIntl}`}>{biz.phone}</a>
            </div>
          </aside>
        </div>
      </section>
      {related.length > 0 && (
        <section className="block alt"><div className="container"><h2>{t.common.related}</h2>
          <div className="grid grid-3">{related.map((s) => <ServiceCard key={s.id} s={s} locale={locale} bookingOn={bookingOn} />)}</div></div></section>
      )}
    </>
  );
}
