import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { href, isLocale, type Locale } from "@/lib/i18n";
import { getDict } from "@/lib/dict";
import { pageMetadata } from "@/lib/seo";
import { moduleOn } from "@/lib/site";
import PageHero from "@/components/site/PageHero";

type P = { params: Promise<{ locale: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { locale } = await params; if (!isLocale(locale)) return {};
  const t = getDict(locale);
  return pageMetadata({ locale, route: "reviews", title: t.seo.reviewsTitle, description: t.seo.reviewsDescription });
}
// Az értékelések beküldése és moderálása a 4. szakaszban készül el; addig az oldal valós adat hiányában ezt jelzi.
export default async function Reviews({ params }: P) {
  const locale = (await params).locale as Locale;
  if (!(await moduleOn("reviews"))) notFound();
  const t = getDict(locale);
  return (
    <>
      <PageHero crumbs={[{ href: href(locale, "home"), label: t.nav.home }, { href: href(locale, "reviews"), label: t.nav.reviews }]} title={t.reviews.title} intro={t.reviews.intro} />
      <section className="block"><div className="container"><p className="muted">{t.reviews.empty}</p></div></section>
    </>
  );
}
