import type { Metadata } from "next";
import { href, htmlLang, locales, type Locale, type RouteKey } from "./i18n";
import { siteUrl } from "./site";

export function pageMetadata(o: { locale: Locale; route: RouteKey; rest?: string[]; title: string; description: string; noindex?: boolean; absoluteTitle?: boolean }): Metadata {
  const base = siteUrl();
  const rest = o.rest ?? [];
  const languages: Record<string, string> = {};
  for (const l of locales) languages[htmlLang[l]] = base + href(l, o.route, ...rest);
  languages["x-default"] = base + href("hu", o.route, ...rest);
  const url = base + href(o.locale, o.route, ...rest);
  return {
    title: o.absoluteTitle ? { absolute: o.title } : o.title,
    description: o.description,
    alternates: { canonical: url, languages },
    openGraph: { title: o.title, description: o.description, url, siteName: "Lajkó Autókozmetika", locale: htmlLang[o.locale].replace("-", "_"), type: "website", images: [{ url: base + "/og.png", width: 1200, height: 630 }] },
    robots: o.noindex ? { index: false, follow: true } : undefined,
  };
}

export function JsonLd({ data }: { data: unknown }) {
  // a "<" escapelése megakadályozza, hogy adat bezárja a script taget
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}
