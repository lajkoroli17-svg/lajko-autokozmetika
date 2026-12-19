import type { Metadata } from "next";
import { href, isLocale, pick, type Locale } from "@/lib/i18n";
import { getDict } from "@/lib/dict";
import { pageMetadata } from "@/lib/seo";
import { getCatalog, priceLabel } from "@/lib/catalog";
import { getSetting, moduleOn } from "@/lib/site";
import { db, schema } from "@/db";
import { gte } from "drizzle-orm";
import { todayLocal } from "@/lib/slots";
import PageHero from "@/components/site/PageHero";
import BookingWizard from "@/components/site/BookingWizard";

type P = { params: Promise<{ locale: string }>; searchParams: Promise<{ s?: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { locale } = await params; if (!isLocale(locale)) return {};
  const t = getDict(locale);
  return pageMetadata({ locale, route: "booking", title: t.seo.bookingTitle, description: t.seo.bookingDescription });
}
export default async function Booking({ params, searchParams }: P) {
  const locale = (await params).locale as Locale;
  const pre = Number((await searchParams).s) || null;
  const t = getDict(locale);
  const biz = await getSetting("business");
  const crumbs = [{ href: href(locale, "home"), label: t.nav.home }, { href: href(locale, "booking"), label: t.nav.booking }];
  if (!(await moduleOn("booking"))) {
    return (<><PageHero crumbs={crumbs} title={t.booking.title} /><section className="block"><div className="container"><p className="notice">{t.booking.disabled}</p><a className="btn btn-gold" href={`tel:${biz.phoneIntl}`}>📞 {biz.phone}</a></div></section></>);
  }
  const cfg = await getSetting("booking");
  const { services } = await getCatalog();
  const hours = await db.select().from(schema.businessHours);
  const closures = await db.select().from(schema.closures).where(gte(schema.closures.endDate, todayLocal()));
  const svc = services.filter((s) => s.bookable).map((s) => ({
    id: s.id, name: pick(s.name, locale), desc: pick(s.description, locale), priceType: s.priceType, price: s.price,
    unit: pick(s.unit, locale), durationMin: s.durationMin, priceLabel: priceLabel(s, locale),
  }));
  return (
    <>
      <PageHero crumbs={crumbs} title={t.booking.title} intro={t.booking.intro} />
      <section className="block"><div className="container">
        <BookingWizard locale={locale} t={t.booking} common={{ cashOnly: t.common.cashOnly, quote: t.common.quote, weekdays: t.common.weekdays, privacy: t.footer.privacy }}
          privacyHref={href(locale, "privacy")} services={svc} preselect={pre}
          openWeekdays={hours.filter((h) => !h.closed).map((h) => h.weekday)}
          closures={closures.filter((c) => !c.startTime).map((c) => [c.startDate, c.endDate] as [string, string])}
          today={todayLocal()} maxDays={cfg.maxDaysAhead} />
      </div></section>
    </>
  );
}
