import Link from "next/link";
import { href, type Locale } from "@/lib/i18n";
import { getDict } from "@/lib/dict";
import { getSetting, getSocialLinks } from "@/lib/site";
import HoursTable from "./HoursTable";
import { CookieSettingsButton } from "./CookieConsent";

export default async function Footer({ locale }: { locale: Locale }) {
  const t = getDict(locale);
  const biz = await getSetting("business");
  const social = await getSocialLinks();
  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        <div>
          <h3>{biz.name}</h3>
          <address style={{ fontStyle: "normal" }}>
            {biz.postalCode} {biz.city}, {biz.street}<br />
            <a href={`tel:${biz.phoneIntl}`}>{biz.phone}</a>
            {biz.email && <><br /><a href={`mailto:${biz.email}`}>{biz.email}</a></>}
          </address>
          <p className="cash-badge" style={{ marginTop: 16 }}>{t.common.cashOnly}</p>
        </div>
        <div>
          <h3>{t.common.openingHours}</h3>
          <HoursTable locale={locale} />
        </div>
        <div>
          <h3>{t.nav.menu}</h3>
          <p style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <Link href={href(locale, "services")}>{t.nav.services}</Link>
            <Link href={href(locale, "booking")}>{t.nav.booking}</Link>
            <Link href={href(locale, "contact")}>{t.nav.contact}</Link>
            {social.map((s) => <a key={s.id} href={s.url} target="_blank" rel="noopener noreferrer me">{s.platform}</a>)}
          </p>
        </div>
      </div>
      <div className="container footer-bottom">
        <span>© {new Date().getFullYear()} {biz.name}. {t.footer.rights}</span>
        <span style={{ display: "flex", gap: 16 }}>
          <Link href={href(locale, "privacy")}>{t.footer.privacy}</Link>
          <CookieSettingsButton label={t.footer.cookies} />
        </span>
      </div>
    </footer>
  );
}
