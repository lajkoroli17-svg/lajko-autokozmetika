import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { href, isLocale, pick, type Locale } from "@/lib/i18n";
import { getDict } from "@/lib/dict";
import { pageMetadata } from "@/lib/seo";
import { moduleOn } from "@/lib/site";
import PageHero from "@/components/site/PageHero";

type P = { params: Promise<{ locale: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { locale } = await params; if (!isLocale(locale)) return {};
  const t = getDict(locale);
  return pageMetadata({ locale, route: "partners", title: t.seo.partnersTitle, description: t.seo.partnersDescription });
}
export default async function Partners({ params }: P) {
  const locale = (await params).locale as Locale;
  if (!(await moduleOn("partners"))) notFound();
  const t = getDict(locale);
  const list = await db.select().from(schema.partners).where(eq(schema.partners.active, true)).orderBy(asc(schema.partners.sort));
  return (
    <>
      <PageHero crumbs={[{ href: href(locale, "home"), label: t.nav.home }, { href: href(locale, "partners"), label: t.nav.partners }]} title={t.partners.title} intro={t.partners.intro} />
      <section className="block"><div className="container grid grid-2">
        {list.length === 0 && <p>{t.partners.empty}</p>}
        {list.map((p) => (
          <article key={p.id} className="card reveal" style={p.highlight ? { borderColor: "var(--gold-dim)" } : undefined}>
            {p.logoId && <img src={`/media/${p.logoId}`} alt={`${p.name} logó`} style={{ height: 72, width: "auto", marginBottom: 16 }} />}
            <h2 style={{ fontSize: "1.6rem" }}>{p.name}</h2>
            <p className="muted">{pick(p.description, locale)}</p>
            {p.url ? <a className="btn btn-gold" href={p.url} target="_blank" rel="noopener noreferrer">{t.partners.visit} ↗<span className="sr"> {t.common.newWindow}</span></a>
              : <span className="btn btn-ghost" aria-disabled="true">{t.partners.noUrl}</span>}
          </article>
        ))}
      </div></section>
    </>
  );
}
