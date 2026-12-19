import type { Metadata } from "next";
import { href, isLocale, type Locale } from "@/lib/i18n";
import { getDict } from "@/lib/dict";
import { pageMetadata, JsonLd } from "@/lib/seo";
import { localBusinessLd } from "@/lib/catalog";
import { getSetting, getSocialLinks } from "@/lib/site";
import PageHero from "@/components/site/PageHero";
import HoursTable from "@/components/site/HoursTable";
import MapEmbed from "@/components/site/MapEmbed";

type P = { params: Promise<{ locale: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { locale } = await params; if (!isLocale(locale)) return {};
  const t = getDict(locale);
  return pageMetadata({ locale, route: "contact", title: t.seo.contactTitle, description: t.seo.contactDescription });
}
export default async function Contact({ params }: P) {
  const locale = (await params).locale as Locale;
  const t = getDict(locale);
  const biz = await getSetting("business");
  const social = await getSocialLinks();
  const addr = `${biz.name}, ${biz.street}, ${biz.postalCode} ${biz.city}`;
  return (
    <>
      <JsonLd data={await localBusinessLd(locale)} />
      <PageHero crumbs={[{ href: href(locale, "home"), label: t.nav.home }, { href: href(locale, "contact"), label: t.nav.contact }]} title={t.contact.title} intro={t.contact.intro} />
      <section className="block"><div className="container grid grid-2" style={{ gap: 40 }}>
        <div>
          <h2>{biz.name}</h2>
          <address style={{ fontStyle: "normal", fontSize: "1.1rem" }}>
            <strong>{t.common.address}:</strong> {biz.postalCode} {biz.city}, {biz.street}<br />
            <strong>{t.common.phone}:</strong> <a href={`tel:${biz.phoneIntl}`}>{biz.phone}</a><br />
            {biz.email && <><strong>E-mail:</strong> <a href={`mailto:${biz.email}`}>{biz.email}</a></>}
          </address>
          <div className="btn-row" style={{ margin: "20px 0" }}>
            <a className="btn btn-gold" href={`tel:${biz.phoneIntl}`}>📞 {t.common.callUs}</a>
            <a className="btn btn-outline" target="_blank" rel="noopener noreferrer" href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(addr)}`}>{t.common.route} ↗</a>
          </div>
          <h3>{t.common.openingHours}</h3>
          <HoursTable locale={locale} />
          <p className="cash-badge">💵 {t.common.cashOnly}</p>
          {social.length > 0 && <><h3 style={{ marginTop: 24 }}>{t.contact.social}</h3><p>{social.map((s) => <a key={s.id} href={s.url} target="_blank" rel="noopener noreferrer me" style={{ marginRight: 16 }}>{s.platform}</a>)}</p></>}
        </div>
        <MapEmbed query={addr} title={t.contact.mapTitle} loadLabel={t.common.loadMap} />
      </div></section>
    </>
  );
}
