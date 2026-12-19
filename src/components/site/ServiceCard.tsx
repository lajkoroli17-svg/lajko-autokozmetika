import Link from "next/link";
import { formatDuration, href, pick, type Locale } from "@/lib/i18n";
import { getDict } from "@/lib/dict";
import { priceLabel, type ServiceRow } from "@/lib/catalog";

export default function ServiceCard({ s, locale, bookingOn }: { s: ServiceRow; locale: Locale; bookingOn: boolean }) {
  const t = getDict(locale);
  const name = pick(s.name, locale);
  return (
    <article className="card svc-card reveal">
      <div className="svc-img">
        {s.imageId ? <img src={`/media/${s.imageId}`} alt={`${name} – ${t.seo.siteName}, Kalocsa`} loading="lazy" /> : (
          <div className="svc-placeholder" aria-hidden>
            <svg width="72" height="72" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1"><path d="M5 17h14M6 17l1.5-5h9L18 17M7.5 12l1.2-3.2a1 1 0 0 1 .9-.6h4.8a1 1 0 0 1 .9.6L16.5 12" /><circle cx="8" cy="17.5" r="1.5" /><circle cx="16" cy="17.5" r="1.5" /></svg>
          </div>
        )}
      </div>
      <div className="svc-body">
        <h3><Link href={href(locale, "services", s.slug)} style={{ color: "inherit" }}>{name}</Link></h3>
        <p className="meta">{pick(s.description, locale)}</p>
        <div className="svc-foot">
          <div>
            <div className="price">{priceLabel(s, locale)}</div>
            <div className="muted small">{t.common.duration}: {formatDuration(s.durationMin, locale)}{s.priceType === "per_unit" ? ` / ${pick(s.unit, locale)}` : ""}</div>
          </div>
          {bookingOn && s.bookable ? <Link className="btn btn-outline btn-sm" href={`${href(locale, "booking")}?s=${s.id}`}>{t.common.bookNow}</Link>
            : <Link className="btn btn-ghost btn-sm" href={href(locale, "services", s.slug)}>{t.common.learnMore}</Link>}
        </div>
      </div>
    </article>
  );
}
