import Link from "next/link";
import { asc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { adminDict } from "@/lib/admin-i18n";
import { huf } from "@/lib/admin-format";
import { pick } from "@/lib/i18n";
import Flash from "@/components/admin/Flash";

export default async function Services({ searchParams }: { searchParams: Promise<{ ok?: string; err?: string }> }) {
  const sp = await searchParams;
  const { a } = await adminDict();
  const rows = await db.select({ s: schema.services, c: schema.serviceCategories }).from(schema.services)
    .innerJoin(schema.serviceCategories, eq(schema.serviceCategories.id, schema.services.categoryId))
    .orderBy(asc(schema.serviceCategories.sort), asc(schema.services.sort));
  return (
    <>
      <div className="admin-top"><h1>{a.nav.services}</h1><Link className="btn btn-gold btn-sm" href="/admin/services/new">+ Új szolgáltatás</Link></div>
      <Flash sp={sp} okText={a.common.saved} />
      <div className="tbl-wrap"><table className="tbl">
        <thead><tr><th>Név</th><th>Kategória</th><th>Ár</th><th>Időtartam</th><th>Állapot</th></tr></thead>
        <tbody>{rows.map(({ s, c }) => (
          <tr key={s.id}>
            <td><Link href={`/admin/services/${s.id}`}>{pick(s.name, "hu")}</Link>{s.featured && <span className="badge pending" style={{ marginLeft: 6 }}>Kiemelt</span>}<br /><span className="muted small">{[s.name.de ? "DE ✓" : "DE –", s.name.en ? "EN ✓" : "EN –"].join(" · ")}</span></td>
            <td>{pick(c.name, "hu")}{c.module === "carservice" && <span className="muted small"> (szerviz)</span>}</td>
            <td>{s.priceType === "quote" ? "Egyedi árajánlat" : huf(s.price) + (s.unit ? ` / ${s.unit.hu}` : "")}</td>
            <td>{s.durationMin} perc{s.priceType === "per_unit" ? " / db" : ""}</td>
            <td><span className={`badge ${s.active ? "confirmed" : "cancelled"}`}>{s.active ? a.common.active : a.common.inactive}</span>{!s.bookable && <span className="badge" style={{ marginLeft: 4 }}>Nem foglalható</span>}</td>
          </tr>
        ))}</tbody>
      </table></div>
    </>
  );
}
