import { href, type Locale } from "@/lib/i18n";
import { getDict } from "@/lib/dict";
import { getModules, getSetting } from "@/lib/site";
import Logo from "./Logo";
import NavClient from "./NavClient";
import LangSwitch from "./LangSwitch";
import Link from "next/link";

export default async function Header({ locale }: { locale: Locale }) {
  const t = getDict(locale);
  const mods = await getModules();
  const biz = await getSetting("business");
  const links = [
    { href: href(locale, "services"), label: t.nav.services, on: mods.cosmetics?.enabled },
    { href: href(locale, "booking"), label: t.nav.booking, on: mods.booking?.enabled },
    { href: href(locale, "car-service"), label: t.nav.carService, soon: mods.carservice?.mode === "coming_soon" && !mods.carservice?.enabled ? t.common.comingSoon : undefined, on: mods.carservice?.enabled || mods.carservice?.mode === "coming_soon" },
    { href: href(locale, "car-products"), label: t.nav.products, on: mods.marketplace?.enabled },
    { href: href(locale, "reviews"), label: t.nav.reviews, on: mods.reviews?.enabled },
    { href: href(locale, "partners"), label: t.nav.partners, on: mods.partners?.enabled },
    { href: href(locale, "contact"), label: t.nav.contact, on: true },
  ].filter((l) => l.on).map(({ href, label, soon }) => ({ href, label, soon }));
  return (
    <header className="site-header">
      <a href="#main" className="skip">{t.common.skip}</a>
      <div className="container header-inner">
        <Logo href={href(locale, "home")} label={`${t.seo.siteName} – ${t.nav.home}`} />
        <NavClient links={links} menuLabel={t.nav.menu} />
        <div className="header-actions">
          <a className="btn btn-outline btn-sm btn-call" href={`tel:${biz.phoneIntl}`}>{biz.phone}</a>
          {mods.booking?.enabled && <Link className="btn btn-gold btn-sm btn-call" href={href(locale, "booking")}>{t.common.bookNow}</Link>}
          <LangSwitch current={locale} label={t.nav.language} />
        </div>
      </div>
    </header>
  );
}
