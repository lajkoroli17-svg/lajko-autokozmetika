import Link from "next/link";
import { headers } from "next/headers";
import { isLocale, href } from "@/lib/i18n";
import { getDict } from "@/lib/dict";
export default async function NotFound() {
  const h = await headers(); const l = h.get("x-locale"); const locale = isLocale(l) ? l : "hu";
  const t = getDict(locale);
  return (<section className="block" style={{ textAlign: "center" }}><div className="container"><h1>{t.notFound.title}</h1><p className="muted">{t.notFound.text}</p><Link className="btn btn-gold" href={href(locale, "home")}>{t.common.backHome}</Link></div></section>);
}
