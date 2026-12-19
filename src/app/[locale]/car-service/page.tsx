import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { href, isLocale, type Locale } from "@/lib/i18n";
import { getDict } from "@/lib/dict";
import { pageMetadata } from "@/lib/seo";
import { getCatalog } from "@/lib/catalog";
import { getModules, getSetting } from "@/lib/site";
import PageHero from "@/components/site/PageHero";
import ServiceCard from "@/components/site/ServiceCard";

type P = { params: Promise<{ locale: string }> };
async function state() { const m = (await getModules()).carservice; return m?.enabled ? "on" : m?.mode === "coming_soon" ? "soon" : "off"; }
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { locale } = await params; if (!isLocale(locale)) return {};
  const t = getDict(locale);
  return pageMetadata({ locale, route: "car-service", title: t.seo.carServiceTitle, description: t.seo.carServiceDescription, noindex: (await state()) !== "on" });
}
export default async function CarService({ params }: P) {
  const locale = (await params).locale as Locale;
  const st = await state();
  if (st === "off") notFound();
  const t = getDict(locale);
  const biz = await getSetting("business");
  const { services } = st === "on" ? await getCatalog("carservice") : { services: [] };
  return (
    <>
      <PageHero crumbs={[{ href: href(locale, "home"), label: t.nav.home }, { href: href(locale, "car-service"), label: t.nav.carService }]} title={t.carService.title} intro={st === "soon" ? `${t.common.comingSoon}. ${t.carService.text}` : undefined} />
      <section className="block"><div className="container">
        {st === "soon" ? <a className="btn btn-gold" href={`tel:${biz.phoneIntl}`}>📞 {biz.phone}</a>
          : <div className="grid grid-3">{services.map((s) => <ServiceCard key={s.id} s={s} locale={locale} bookingOn={false} />)}</div>}
      </div></section>
    </>
  );
}
