import Link from "next/link";
import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { pick } from "@/lib/i18n";
import { serviceDeleteAction, serviceSaveAction } from "../../../actions";
import Flash from "@/components/admin/Flash";
import I18nFields from "@/components/admin/I18nFields";

export default async function ServiceEdit({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; err?: string }> }) {
  const { id: raw } = await params;
  const sp = await searchParams;
  const isNew = raw === "new";
  const s = isNew ? null : await db.query.services.findFirst({ where: eq(schema.services.id, Number(raw)) });
  if (!isNew && !s) notFound();
  const cats = await db.select().from(schema.serviceCategories).orderBy(asc(schema.serviceCategories.sort));
  const all = await db.select().from(schema.services).orderBy(asc(schema.services.sort));
  const rel = s ? (await db.select().from(schema.serviceRelations).where(eq(schema.serviceRelations.serviceId, s.id))).map((r) => r.relatedId) : [];
  return (
    <>
      <div className="admin-top"><h1>{isNew ? "Új szolgáltatás" : pick(s!.name, "hu")}</h1><Link className="btn btn-ghost btn-sm" href="/admin/services">← Vissza</Link></div>
      <Flash sp={sp} />
      <form action={serviceSaveAction} className="card" encType="multipart/form-data">
        {s && <input type="hidden" name="id" value={s.id} />}
        <I18nFields name="name" label="Név" value={s?.name} required />
        <I18nFields name="description" label="Leírás" value={s?.description} textarea rows={4} />
        <div className="form-grid">
          <div className="field"><label>Kategória *</label><select name="categoryId" className="input" defaultValue={s?.categoryId} required>{cats.map((c) => <option key={c.id} value={c.id}>{pick(c.name, "hu")}{c.module === "carservice" ? " (autószerviz)" : ""}</option>)}</select></div>
          <div className="field"><label>Ár típusa</label><select name="priceType" className="input" defaultValue={s?.priceType ?? "fixed"}><option value="fixed">Fix ár</option><option value="per_unit">Egységár (pl. ülésenként)</option><option value="quote">Egyedi árajánlat</option></select></div>
          <div className="field"><label>Ár (Ft)</label><input name="price" type="number" min={0} step={100} className="input" defaultValue={s?.price ?? ""} /></div>
          <div className="field"><label>Időtartam (perc{" "}– egységárnál egy egységre)</label><input name="durationMin" type="number" min={5} max={1440} step={5} className="input" defaultValue={s?.durationMin ?? 60} required /></div>
          <div className="field"><label>Sorrend</label><input name="sort" type="number" className="input" defaultValue={s?.sort ?? 0} /></div>
          <div className="field"><label>URL-név (slug)</label><input name="slug" className="input" defaultValue={s?.slug ?? ""} placeholder="automatikus a magyar névből" /></div>
        </div>
        <I18nFields name="unit" label="Egység (pl. ülés / Sitz / seat – üresen hagyható)" value={s?.unit} />
        <div className="btn-row" style={{ margin: "8px 0 16px" }}>
          <label className="checkbox"><input type="checkbox" name="active" defaultChecked={s?.active ?? true} /> Aktív (megjelenik a weboldalon)</label>
          <label className="checkbox"><input type="checkbox" name="bookable" defaultChecked={s?.bookable ?? true} /> Online foglalható</label>
          <label className="checkbox"><input type="checkbox" name="featured" defaultChecked={s?.featured ?? false} /> Kiemelt a főoldalon</label>
        </div>
        <div className="field"><label>Kép (JPG, PNG, WebP, HEIC – max. 12 MB)</label><input type="file" name="image" accept="image/*" className="input" /></div>
        {s?.imageId && <div style={{ marginBottom: 12 }}><img src={`/media/${s.imageId}`} alt="" style={{ maxWidth: 240, borderRadius: 10 }} /><label className="checkbox"><input type="checkbox" name="removeImage" /> Kép eltávolítása</label></div>}
        <fieldset style={{ border: "1px solid var(--line)", borderRadius: 10, padding: 12, marginBottom: 16 }}>
          <legend className="small">Kapcsolódó szolgáltatások</legend>
          <div className="form-grid">{all.filter((x) => x.id !== s?.id).map((x) => <label key={x.id} className="checkbox"><input type="checkbox" name="related" value={x.id} defaultChecked={rel.includes(x.id)} /> {pick(x.name, "hu")}</label>)}</div>
        </fieldset>
        <button className="btn btn-gold">Mentés</button>
      </form>
      {s && (
        <form action={serviceDeleteAction} style={{ marginTop: 16 }}>
          <input type="hidden" name="id" value={s.id} />
          <p className="small muted">Törlés helyett általában elég inaktívra állítani. A korábbi foglalások a törlés után is megmaradnak.</p>
          <button className="btn btn-ghost btn-sm">Szolgáltatás végleges törlése</button>
        </form>
      )}
    </>
  );
}
