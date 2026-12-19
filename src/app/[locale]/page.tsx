import Link from "next/link";
import type { Metadata } from "next";
import { formatDuration, href, isLocale, pick, type Locale } from "@/lib/i18n";
import { getDict } from "@/lib/dict";
import { pageMetadata, JsonLd } from "@/lib/seo";
import { contentText, getCatalog, localBusinessLd, priceLabel } from "@/lib/catalog";
import { getModules, getSetting } from "@/lib/site";
import ServiceCard from "@/components/site/ServiceCard";
import HoursTable from "@/components/site/HoursTable";
import MapEmbed from "@/components/site/MapEmbed";

type P = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = getDict(locale);
  return pageMetadata({ locale, route: "home", title: t.seo.homeTitle, description: t.seo.homeDescription, absoluteTitle: true });
}

export default async function Home({ params }: P) {
  const locale = (await params).locale as Locale;
  const t = getDict(locale);
  const [mods, biz, images, { services }] = await Promise.all([getModules(), getSetting("business"), getSetting("images"), getCatalog()]);
  const img = images;
  const featured = services.filter((s) => s.featured);
  const bookingOn = !!mods.booking?.enabled;
  const [heroTitle, heroText, introTitle, introText, offers] = await Promise.all([
    contentText("home.heroTitle", locale, t.home.heroTitle), contentText("home.heroText", locale, t.home.heroText),
    contentText("home.introTitle", locale, t.home.introTitle), contentText("home.introText", locale, t.home.introText),
    contentText("home.offers", locale, ""),
  ]);
  const addr = `${biz.name}, ${biz.street}, ${biz.postalCode} ${biz.city}`;
  const faqLd = { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: t.home.faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) };

  return (
    <>
      <JsonLd data={await localBusinessLd(locale)} />
      <JsonLd data={faqLd} />
      <section className="hero">
        <div className="hero-bg">{img.heroId ? <img src={`/media/${img.heroId}`} alt="" fetchPriority="high" /> : null}</div>
        {!img.heroId && (
          <svg className="hero-lines" viewBox="0 0 800 400" aria-hidden fill="none">
            <defs><linearGradient id="hg" x1="0" x2="1"><stop offset="0" stopColor="#c9a24a" stopOpacity="0" /><stop offset=".5" stopColor="#e6c77a" /><stop offset="1" stopColor="#c9a24a" stopOpacity=".2" /></linearGradient></defs>
            <path d="M40 300 C 160 300 190 210 300 190 L 470 170 C 540 160 590 120 640 120 L 700 124 C 740 128 770 170 772 230 L 774 296 L 40 300 Z" stroke="url(#hg)" strokeWidth="2" />
            <path d="M300 190 L 360 130 C 380 112 410 104 440 104 L 560 104 C 600 104 620 112 640 120" stroke="url(#hg)" strokeWidth="1.5" />
            <circle cx="210" cy="300" r="44" stroke="url(#hg)" strokeWidth="2" /><circle cx="640" cy="300" r="44" stroke="url(#hg)" strokeWidth="2" />
            <path d="M0 340 H 800" stroke="url(#hg)" strokeWidth="1" opacity=".5" />
          </svg>
        )}
        <div className="container">
          <div className="hero-content reveal">
            <span className="eyebrow">{t.home.heroEyebrow}</span>
            <h1>{heroTitle}</h1>
            <p className="lead">{heroText}</p>
            <div className="hero-actions">
              {bookingOn && <Link className="btn btn-gold" href={href(locale, "booking")}>{t.common.bookNow}</Link>}
              <a className="btn btn-outline" href={`tel:${biz.phoneIntl}`}>📞 {biz.phone}</a>
            </div>
            <div className="cash-badge">💵 {t.common.cashOnly}</div>
          </div>
        </div>
      </section>

      <section className="block">
        <div className="container grid grid-2" style={{ alignItems: "center", gap: 40 }}>
          <div>
            <hr className="gold-rule" />
            <h2>{introTitle}</h2>
            <p>{introText}</p>
            <div className="btn-row">
              <Link className="btn btn-outline" href={href(locale, "services")}>{t.nav.services}</Link>
            </div>
          </div>
          <div className="grid" style={{ gap: 18 }}>
            {t.home.why.map((w, i) => (
              <div className="feature" key={i}><div className="ico">{i + 1}</div><div><h3 style={{ fontSize: "1.1rem" }}>{w.title}</h3><p className="muted" style={{ margin: 0 }}>{w.text}</p></div></div>
            ))}
          </div>
        </div>
      </section>

      {offers && (
        <section className="block alt">
          <div className="container"><div className="section-head"><hr className="gold-rule" /><h2>{t.home.offersTitle}</h2></div>
            <div className="notice" style={{ whiteSpace: "pre-line" }}>{offers}</div></div>
        </section>
      )}

      {featured.length > 0 && (
        <section className="block alt">
          <div className="container">
            <div className="section-head"><hr className="gold-rule" /><h2>{t.home.featuredTitle}</h2></div>
            <div className="grid grid-3">{featured.map((s) => <ServiceCard key={s.id} s={s} locale={locale} bookingOn={bookingOn} />)}</div>
          </div>
        </section>
      )}

      <section className="block">
        <div className="container">
          <div className="section-head"><hr className="gold-rule" /><h2>{t.home.pricesTitle}</h2><p>{t.home.pricesNote}</p></div>
          <div style={{ overflowX: "auto" }}>
            <table className="price-table">
              <tbody>
                {services.map((s) => (
                  <tr key={s.id}>
                    <td><Link href={href(locale, "services", s.slug)} style={{ color: "var(--white)" }}>{pick(s.name, locale)}</Link></td>
                    <td className="muted small">{formatDuration(s.durationMin, locale)}{s.priceType === "per_unit" ? ` / ${pick(s.unit, locale)}` : ""}</td>
                    <td className="r price" style={{ fontSize: "1.1rem" }}>{priceLabel(s, locale)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="cash-badge">💵 {t.common.cashOnly}</p>
        </div>
      </section>

      {img.references && img.references.length > 0 && (
        <section className="block alt">
          <div className="container">
            <div className="section-head"><hr className="gold-rule" /><h2>{t.home.referencesTitle}</h2></div>
            <div className="ref-grid">{img.references.map((id) => <img key={id} src={`/media/${id}`} alt={`${t.home.referencesTitle} – ${biz.name}, Kalocsa`} loading="lazy" />)}</div>
          </div>
        </section>
      )}

      {(mods.partners?.enabled || mods.reviews?.enabled) && (
        <section className="block alt" style={{ textAlign: "center" }}>
          <div className="container partner-cta">
            {mods.reviews?.enabled && <Link className="btn btn-gold" href={href(locale, "reviews")}>★ {t.home.reviewsButton}</Link>}
            {mods.partners?.enabled && <Link className="btn btn-gold" href={href(locale, "partners")}>🤝 {t.home.partnersButton}</Link>}
          </div>
        </section>
      )}

      <section className="block">
        <div className="container grid grid-2" style={{ gap: 40 }}>
          <div>
            <hr className="gold-rule" />
            <h2>{t.home.areaTitle}</h2>
            <p>{t.home.areaText}</p>
            <h3 style={{ marginTop: 28 }}>{t.common.openingHours}</h3>
            <HoursTable locale={locale} />
            <p style={{ marginTop: 18 }}><strong>{t.common.address}:</strong> {biz.postalCode} {biz.city}, {biz.street}<br /><strong>{t.common.phone}:</strong> <a href={`tel:${biz.phoneIntl}`}>{biz.phone}</a></p>
            <a className="btn btn-outline" target="_blank" rel="noopener noreferrer" href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(addr)}`}>{t.common.route} ↗</a>
          </div>
          <MapEmbed query={addr} title={t.contact.mapTitle} loadLabel={t.common.loadMap} />
        </div>
      </section>

      <section className="block alt">
        <div className="container faq" style={{ maxWidth: 820 }}>
          <hr className="gold-rule" />
          <h2>{t.home.faqTitle}</h2>
          {t.home.faq.map((f, i) => <details key={i}><summary>{f.q}</summary><p>{f.a}</p></details>)}
        </div>
      </section>

      <section className="block" style={{ textAlign: "center" }}>
        <div className="container" style={{ maxWidth: 760 }}>
          <h2>{t.home.ctaTitle}</h2>
          <p className="muted">{t.home.ctaText}</p>
          <div className="btn-row" style={{ justifyContent: "center" }}>
            {bookingOn && <Link className="btn btn-gold" href={href(locale, "booking")}>{t.common.bookNow}</Link>}
            <a className="btn btn-outline" href={`tel:${biz.phoneIntl}`}>{t.common.callUs}</a>
          </div>
        </div>
      </section>
    </>
  );
}
