import type { MetadataRoute } from "next";
import { href, htmlLang, locales, type RouteKey } from "@/lib/i18n";
import { getCatalog } from "@/lib/catalog";
import { getModules, siteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const mods = await getModules();
  const pages: { route: RouteKey; rest?: string[]; priority: number }[] = [
    { route: "home", priority: 1 }, { route: "contact", priority: 0.8 }, { route: "privacy", priority: 0.2 },
  ];
  if (mods.cosmetics?.enabled) pages.push({ route: "services", priority: 0.9 });
  if (mods.booking?.enabled) pages.push({ route: "booking", priority: 0.9 });
  if (mods.partners?.enabled) pages.push({ route: "partners", priority: 0.4 });
  if (mods.reviews?.enabled) pages.push({ route: "reviews", priority: 0.6 });
  if (mods.carservice?.enabled) pages.push({ route: "car-service", priority: 0.7 });
  if (mods.cosmetics?.enabled) for (const s of (await getCatalog()).services) pages.push({ route: "services", rest: [s.slug], priority: 0.8 });
  if (mods.carservice?.enabled) for (const s of (await getCatalog("carservice")).services) pages.push({ route: "services", rest: [s.slug], priority: 0.7 });
  return pages.flatMap((p) => locales.map((l) => ({
    url: base + href(l, p.route, ...(p.rest ?? [])),
    lastModified: new Date(),
    changeFrequency: "weekly" as const,
    priority: l === "hu" ? p.priority : Math.round(p.priority * 80) / 100,
    alternates: { languages: Object.fromEntries(locales.map((x) => [htmlLang[x], base + href(x, p.route, ...(p.rest ?? []))])) },
  })));
}
