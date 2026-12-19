import "@fontsource-variable/inter";
import "@fontsource/playfair-display/600.css";
import "@fontsource/playfair-display/700.css";
import "../globals.css";
import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { htmlLang, isLocale } from "@/lib/i18n";
import { getDict } from "@/lib/dict";
import { getSetting, siteUrl } from "@/lib/site";
import Header from "@/components/site/Header";
import Footer from "@/components/site/Footer";
import CookieConsent from "@/components/site/CookieConsent";

export const dynamic = "force-dynamic";
export const viewport: Viewport = { themeColor: "#0a0a0b", width: "device-width", initialScale: 1 };

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = getDict(locale);
  const seo = await getSetting("seo");
  return {
    metadataBase: new URL(siteUrl()),
    title: { default: t.seo.homeTitle, template: `%s | ${t.seo.siteName}` },
    description: t.seo.homeDescription,
    applicationName: t.seo.siteName,
    verification: seo.gscVerification ? { google: seo.gscVerification } : undefined,
    formatDetection: { telephone: true },
  };
}


export default async function LocaleLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDict(locale);
  const seo = await getSetting("seo");
  return (
    <html lang={htmlLang[locale]}>
      <body>
        <Header locale={locale} />
        <main id="main">{children}</main>
        <Footer locale={locale} />
        <CookieConsent gaId={seo.gaId} text={t.cookies.text} accept={t.cookies.accept} decline={t.cookies.decline} />
      </body>
    </html>
  );
}
