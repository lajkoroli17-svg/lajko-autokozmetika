import { asc, sql, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { pick } from "@/lib/i18n";
import { categoryDeleteAction, categorySaveAction } from "../../actions";
import Flash from "@/components/admin/Flash";
import I18nFields from "@/components/admin/I18nFields";

export default async function Categories({ searchParams }: { searchParams: Promise<{ ok?: string; err?: string }> }) {
  const sp = await searchParams;
  const cats = await db.select({ c: schema.serviceCategories, n: sql<number>`(select count(*) from services s where s.category_id = ${schema.serviceCategories.id})` }).from(schema.serviceCategories).orderBy(asc(schema.serviceCategories.sort));
  const Form = ({ c }: { c?: typeof schema.serviceCategories.$inferSelect }) => (
    <form action={categorySaveAction}>
      {c && <input type="hidden" name="id" value={c.id} />}
      <I18nFields name="name" label="Név" value={c?.name} required />
      <div className="form-grid">
        <div className="field"><label>Modul</label><select name="module" className="input" defaultValue={c?.module ?? "cosmetics"}><option value="cosmetics">Autókozmetika</option><option value="carservice">Autószerviz</option></select></div>
        <div className="field"><label>Sorrend</label><input name="sort" type="number" className="input" defaultValue={c?.sort ?? 0} /></div>
        <div className="field"><label>URL-név</label><input name="slug" className="input" defaultValue={c?.slug ?? ""} placeholder="automatikus" /></div>
      </div>
      <label className="checkbox" style={{ marginBottom: 10 }}><input type="checkbox" name="active" defaultChecked={c?.active ?? true} /> Aktív</label>
      <button className="btn btn-outline btn-sm">{c ? "Mentés" : "Kategória létrehozása"}</button>
    </form>
  );
  return (
    <>
      <div className="admin-top"><h1>Kategóriák</h1></div>
      <Flash sp={sp} />
      <details className="card" style={{ marginBottom: 16 }}><summary style={{ cursor: "pointer" }}><b>+ Új kategória</b></summary><div style={{ marginTop: 12 }}><Form /></div></details>
      {cats.map(({ c, n }) => (
        <details key={c.id} className="card" style={{ marginBottom: 10 }}>
          <summary style={{ cursor: "pointer" }}><b>{pick(c.name, "hu")}</b> <span className="muted small">· {Number(n)} szolgáltatás · {c.module === "carservice" ? "Autószerviz" : "Autókozmetika"}{c.active ? "" : " · inaktív"}</span></summary>
          <div style={{ marginTop: 12 }}><Form c={c} />
            <form action={categoryDeleteAction} style={{ marginTop: 8 }}><input type="hidden" name="id" value={c.id} /><button className="btn btn-ghost btn-sm">Törlés</button></form></div>
        </details>
      ))}
    </>
  );
}
