import { asc } from "drizzle-orm";
import { db, schema } from "@/db";
import { partnerDeleteAction, partnerSaveAction } from "../../actions";
import Flash from "@/components/admin/Flash";
import I18nFields from "@/components/admin/I18nFields";

export default async function Partners({ searchParams }: { searchParams: Promise<{ ok?: string; err?: string }> }) {
  const sp = await searchParams;
  const list = await db.select().from(schema.partners).orderBy(asc(schema.partners.sort));
  const Form = ({ p }: { p?: typeof schema.partners.$inferSelect }) => (
    <form action={partnerSaveAction} encType="multipart/form-data">
      {p && <input type="hidden" name="id" value={p.id} />}
      <div className="form-grid">
        <div className="field"><label>Név *</label><input name="name" className="input" defaultValue={p?.name} required /></div>
        <div className="field"><label>Weboldal címe (új lapon nyílik)</label><input name="url" className="input" defaultValue={p?.url ?? ""} placeholder="https://…" /></div>
        <div className="field"><label>Sorrend</label><input name="sort" type="number" className="input" defaultValue={p?.sort ?? 0} /></div>
        <div className="field"><label>Logó</label><input type="file" name="logo" accept="image/*" className="input" /></div>
      </div>
      <I18nFields name="description" label="Leírás" value={p?.description} textarea rows={2} />
      <div className="btn-row" style={{ marginBottom: 10 }}>
        <label className="checkbox"><input type="checkbox" name="active" defaultChecked={p?.active ?? true} /> Aktív</label>
        <label className="checkbox"><input type="checkbox" name="highlight" defaultChecked={p?.highlight ?? false} /> Arany kiemelés</label>
      </div>
      <button className="btn btn-outline btn-sm">{p ? "Mentés" : "Partner hozzáadása"}</button>
    </form>
  );
  return (
    <>
      <div className="admin-top"><h1>Partnerek</h1></div>
      <Flash sp={sp} />
      {list.map((p) => (
        <div key={p.id} className="card" style={{ marginBottom: 12 }}>
          <div style={{ display: "flex", gap: 12, alignItems: "center", marginBottom: 10 }}>{p.logoId && <img src={`/media/${p.logoId}`} alt="" style={{ height: 40 }} />}<h2 style={{ fontSize: "1.2rem", margin: 0 }}>{p.name}</h2>{!p.url && <span className="badge pending">Nincs még webcím</span>}</div>
          <Form p={p} />
          <form action={partnerDeleteAction} style={{ marginTop: 8 }}><input type="hidden" name="id" value={p.id} /><button className="btn btn-ghost btn-sm">Törlés</button></form>
        </div>
      ))}
      <details className="card"><summary style={{ cursor: "pointer" }}><b>+ Új partner</b></summary><div style={{ marginTop: 12 }}><Form /></div></details>
    </>
  );
}
