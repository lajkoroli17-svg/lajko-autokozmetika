import { eq, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/auth";
import { adminDict } from "@/lib/admin-i18n";
import { logoutAction, setAdminLang } from "../actions";
import SideNav from "@/components/admin/SideNav";

export default async function Panel({ children }: { children: React.ReactNode }) {
  const u = await requireAdmin();
  const { a, locale } = await adminDict();
  const [{ c }] = await db.select({ c: sql<number>`count(*)` }).from(schema.bookings).where(eq(schema.bookings.status, "pending"));
  const items = [
    { href: "/admin", label: a.nav.dashboard },
    { href: "/admin/bookings", label: a.nav.bookings, count: Number(c) },
    { href: "/admin/services", label: a.nav.services },
    { href: "/admin/categories", label: a.nav.categories },
    { href: "/admin/hours", label: a.nav.hours },
    { href: "/admin/content", label: a.nav.content },
    { href: "/admin/partners", label: a.nav.partners },
    { href: "/admin/modules", label: a.nav.modules },
    { href: "/admin/settings", label: a.nav.settings },
    { href: "/admin/log", label: a.nav.log },
  ];
  return (
    <div className="admin">
      <aside className="admin-side">
        <div className="logo"><b>LAJKÓ</b><span>ADMIN</span></div>
        <SideNav items={items} />
        <div style={{ marginTop: 22, padding: "0 8px", fontSize: ".85rem" }} className="muted">
          <p style={{ margin: "0 0 8px" }}>{u.name}<br />{u.email}</p>
          <div style={{ display: "flex", gap: 6, marginBottom: 10 }}>
            {(["hu", "de", "en"] as const).map((l) => (
              <form key={l} action={setAdminLang}><input type="hidden" name="back" value="/admin" /><input type="hidden" name="lang" value={l} />
                <button className={`btn btn-sm ${locale === l ? "btn-outline" : "btn-ghost"}`} style={{ padding: "4px 10px" }}>{l.toUpperCase()}</button></form>
            ))}
          </div>
          <p style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <a href="/hu" target="_blank" className="btn btn-ghost btn-sm">{a.nav.site} ↗</a>
            <form action={logoutAction}><button className="btn btn-ghost btn-sm">{a.nav.logout}</button></form>
          </p>
        </div>
      </aside>
      <div className="admin-main">{children}</div>
    </div>
  );
}
