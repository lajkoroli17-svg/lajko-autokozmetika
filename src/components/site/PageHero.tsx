import Link from "next/link";
import { JsonLd } from "@/lib/seo";
import { siteUrl } from "@/lib/site";

export default function PageHero({ crumbs, title, intro }: { crumbs: { href: string; label: string }[]; title: string; intro?: string }) {
  const base = siteUrl();
  return (
    <section className="page-hero">
      <JsonLd data={{ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: crumbs.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.label, item: base + c.href })) }} />
      <div className="container">
        <nav className="breadcrumb" aria-label="Breadcrumb">
          {crumbs.map((c, i) => <span key={c.href}>{i > 0 && " / "}{i < crumbs.length - 1 ? <Link href={c.href}>{c.label}</Link> : <span aria-current="page">{c.label}</span>}</span>)}
        </nav>
        <h1 className="reveal">{title}</h1>
        {intro && <p className="muted" style={{ maxWidth: 720, fontSize: "1.08rem" }}>{intro}</p>}
      </div>
    </section>
  );
}
