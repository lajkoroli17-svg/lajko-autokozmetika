import { NextResponse, type NextRequest } from "next/server";
import { defaultLocale, internalFromSegment, isLocale, routes, type Locale, type RouteKey } from "@/lib/i18n";

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const parts = pathname.split("/").filter(Boolean);
  const cookieLocale = req.cookies.get("lang")?.value;

  if (parts.length === 0) {
    const loc = isLocale(cookieLocale) ? cookieLocale : defaultLocale;
    return NextResponse.redirect(new URL(`/${loc}`, req.url), 307);
  }
  if (!isLocale(parts[0])) {
    return NextResponse.redirect(new URL(`/${defaultLocale}${pathname}`, req.url), 308);
  }
  const locale = parts[0] as Locale;
  let res: NextResponse;
  const seg = parts[1];
  const internal = seg ? internalFromSegment(locale, seg) : null;
  if (seg && internal && internal !== seg) {
    const url = req.nextUrl.clone();
    url.pathname = "/" + [locale, internal, ...parts.slice(2)].join("/");
    res = NextResponse.rewrite(url);
  } else if (seg && seg in routes && routes[seg as RouteKey][locale] !== seg) {
    // belső mappanév közvetlen elérése → a nyelvnek megfelelő URL-re irányítunk (nincs duplikált tartalom)
    const url = req.nextUrl.clone();
    url.pathname = "/" + [locale, routes[seg as RouteKey][locale], ...parts.slice(2)].join("/");
    return NextResponse.redirect(url, 308);
  } else {
    res = NextResponse.next();
  }
  res.headers.set("x-locale", locale);
  if (cookieLocale !== locale) res.cookies.set("lang", locale, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  return res;
}

export const config = {
  matcher: ["/((?!admin|api|_next|media|favicon|icon|apple-icon|sitemap.xml|robots.txt|manifest|.*\\.[a-z0-9]+$).*)"],
};
