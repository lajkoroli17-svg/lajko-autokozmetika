import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { href, isLocale, pick, type Locale } from "@/lib/i18n";
import { getDict } from "@/lib/dict";
import { pageMetadata } from "@/lib/seo";
import { getCatalog } from "@/lib/catalog";
import { getModules } from "@/lib/site";
import PageHero from "@/components/site/PageHero";
import ServiceCard from "@/components/site/ServiceCard";

type P = { params: Promise<{ locale: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { locale } = await params; if (!isLocale(locale)) return {};
  const t = getDict(locale);
  return pageMetadata({ locale, route: "services", title: t.seo.servicesTitle, description: t.seo.servicesDescription });
}
export default async function Services({ params }: P) {
  const locale = (await params).locale as Locale;
  const t = getDict(locale);
  const mods = await getModules();
  if (!mods.cosmetics?.enabled) notFound();
  const { cats } = await getCatalog();
  return (
    <>
      <PageHero crumbs={[{ href: href(locale, "home"), label: t.nav.home }, { href: href(locale, "services"), label: t.nav.services }]} title={t.services.title} intro={t.services.intro} />
      <section className="block">
        <div className="container">
          {cats.length === 0 && <p>{t.services.empty}</p>}
          {cats.map(({ cat, services }) => (
            <div key={cat.id} style={{ marginBottom: 48 }} id={cat.slug}>
              <h2>{pick(cat.name, locale)}</h2>
              {cat.description && <p className="muted">{pick(cat.description, locale)}</p>}
              <div className="grid grid-3">{services.map((s) => <ServiceCard key={s.id} s={s} locale={locale} bookingOn={!!mods.booking?.enabled} />)}</div>
            </div>
          ))}
          <p className="cash-badge">💵 {t.common.cashOnly}</p>
        </div>
      </section>
    </>
  );
}
