import type { Metadata } from "next";
import { href, isLocale, pick, type Locale } from "@/lib/i18n";
import { getDict } from "@/lib/dict";
import { pageMetadata } from "@/lib/seo";
import { getContent } from "@/lib/site";
import { privacyDefault } from "@/lib/privacy-default";
import type { I18n } from "@/db/schema";
import PageHero from "@/components/site/PageHero";
import SimpleText from "@/components/site/SimpleText";

type P = { params: Promise<{ locale: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { locale } = await params; if (!isLocale(locale)) return {};
  const t = getDict(locale);
  return pageMetadata({ locale, route: "privacy", title: t.seo.privacyTitle, description: t.seo.privacyDescription });
}
export default async function Privacy({ params }: P) {
  const locale = (await params).locale as Locale;
  const t = getDict(locale);
  const c = (await getContent()) as Record<string, I18n | undefined>;
  const text = pick(c["privacy"], locale) || pick(privacyDefault, locale);
  return (
    <>
      <PageHero crumbs={[{ href: href(locale, "home"), label: t.nav.home }, { href: href(locale, "privacy"), label: t.footer.privacy }]} title={t.footer.privacy} />
      <section className="block"><div className="container"><SimpleText text={text} /></div></section>
    </>
  );
}
