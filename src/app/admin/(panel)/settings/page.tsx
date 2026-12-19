import { getSetting, getSocialLinks, siteUrl } from "@/lib/site";
import { storageMode } from "@/lib/storage";
import { businessSaveAction, passwordChangeAction, seoSaveAction, socialAddAction, socialDeleteAction } from "../../actions";
import Flash from "@/components/admin/Flash";

export default async function Settings({ searchParams }: { searchParams: Promise<{ ok?: string; err?: string }> }) {
  const sp = await searchParams;
  const biz = await getSetting("business");
  const seo = await getSetting("seo");
  const social = await getSocialLinks();
  return (
    <>
      <div className="admin-top"><h1>Beállítások</h1></div>
      <Flash sp={sp} />
      <div className="grid grid-2" style={{ gap: 20, alignItems: "start" }}>
        <form action={businessSaveAction} className="card">
          <h2 style={{ fontSize: "1.2rem" }}>Vállalkozás adatai</h2>
          <div className="form-grid">
            <div className="field"><label>Név</label><input name="name" className="input" defaultValue={biz.name} /></div>
            <div className="field"><label>Utca, házszám</label><input name="street" className="input" defaultValue={biz.street} /></div>
            <div className="field"><label>Irányítószám</label><input name="postalCode" className="input" defaultValue={biz.postalCode} /></div>
            <div className="field"><label>Település</label><input name="city" className="input" defaultValue={biz.city} /></div>
            <div className="field"><label>Telefon (megjelenő)</label><input name="phone" className="input" defaultValue={biz.phone} /></div>
            <div className="field"><label>Telefon nemzetközi formában</label><input name="phoneIntl" className="input" defaultValue={biz.phoneIntl} /></div>
            <div className="field"><label>E-mail (nyilvános)</label><input name="email" type="email" className="input" defaultValue={biz.email ?? ""} /></div>
            <div className="field"><label>Szélesség (Google Térképről, nem kötelező)</label><input name="lat" type="number" step="any" className="input" defaultValue={biz.lat ?? ""} /></div>
            <div className="field"><label>Hosszúság</label><input name="lng" type="number" step="any" className="input" defaultValue={biz.lng ?? ""} /></div>
          </div>
          <button className="btn btn-gold">Mentés</button>
        </form>

        <form action={seoSaveAction} className="card">
          <h2 style={{ fontSize: "1.2rem" }}>Google és keresőoptimalizálás</h2>
          <p className="small muted">A weboldal címe: <b>{siteUrl()}</b> (a SITE_URL környezeti változóból; saját domainnél ezt kell átírni).</p>
          <div className="field"><label>Google Analytics mérési azonosító (G-…)</label><input name="gaId" className="input" defaultValue={seo.gaId ?? ""} placeholder="G-XXXXXXXXXX" /></div>
          <div className="field"><label>Google Search Console – HTML-címke ellenőrző kód</label><input name="gscVerification" className="input" defaultValue={seo.gscVerification ?? ""} placeholder='a content="…" értéke vagy az egész címke' /></div>
          <div className="field"><label>Google Cégprofil linkje</label><input name="googleBusinessUrl" className="input" defaultValue={seo.googleBusinessUrl ?? ""} placeholder="https://maps.app.goo.gl/…" /></div>
          <p className="small muted">A Google Analytics csak a látogató hozzájárulása után töltődik be. Sitemap: {siteUrl()}/sitemap.xml</p>
          <button className="btn btn-gold">Mentés</button>
        </form>

        <div className="card">
          <h2 style={{ fontSize: "1.2rem" }}>Közösségi oldalak</h2>
          <table className="tbl"><tbody>{social.map((s) => <tr key={s.id}><td>{s.platform}</td><td className="small">{s.url}</td><td><form action={socialDeleteAction}><input type="hidden" name="id" value={s.id} /><button className="btn btn-ghost btn-sm">Törlés</button></form></td></tr>)}</tbody></table>
          <form action={socialAddAction} style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 }}>
            <input name="platform" className="input" placeholder="Facebook" style={{ width: 140 }} required /><input name="url" className="input" placeholder="https://…" style={{ flex: 1, minWidth: 200 }} required /><button className="btn btn-outline btn-sm">Hozzáadás</button>
          </form>
        </div>

        <form action={passwordChangeAction} className="card">
          <h2 style={{ fontSize: "1.2rem" }}>Jelszó módosítása</h2>
          <div className="field"><label>Jelenlegi jelszó</label><input type="password" name="current" autoComplete="current-password" className="input" required /></div>
          <div className="field"><label>Új jelszó (legalább 10 karakter)</label><input type="password" name="next" autoComplete="new-password" minLength={10} className="input" required /></div>
          <div className="field"><label>Új jelszó még egyszer</label><input type="password" name="repeat" autoComplete="new-password" minLength={10} className="input" required /></div>
          <button className="btn btn-outline">Jelszó módosítása</button>
          <p className="small muted" style={{ marginTop: 10 }}>Képtárolás: {storageMode() === "s3" ? "felhőtároló (S3/R2)" : "helyi mappa – élesben állíts be felhőtárolót"}</p>
        </form>
      </div>
    </>
  );
}
