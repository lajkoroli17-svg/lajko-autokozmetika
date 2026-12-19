import { getContent, getSetting } from "@/lib/site";
import type { I18n } from "@/db/schema";
import hu from "@/i18n/hu";
import { privacyDefault } from "@/lib/privacy-default";
import { contentSaveAction, imageRemoveAction, imageUploadAction } from "../../actions";
import Flash from "@/components/admin/Flash";
import I18nFields from "@/components/admin/I18nFields";

const blocks: { key: string; label: string; hint: string; textarea?: boolean; rows?: number }[] = [
  { key: "home.heroTitle", label: "Főoldal – főcím (H1)", hint: hu.home.heroTitle },
  { key: "home.heroText", label: "Főoldal – alcím", hint: hu.home.heroText, textarea: true, rows: 2 },
  { key: "home.introTitle", label: "Bemutatkozás – cím", hint: hu.home.introTitle },
  { key: "home.introText", label: "Bemutatkozás – szöveg", hint: hu.home.introText, textarea: true, rows: 5 },
  { key: "home.offers", label: "Aktuális ajánlatok (üresen nem jelenik meg)", hint: "", textarea: true, rows: 3 },
  { key: "privacy", label: "Adatkezelési tájékoztató („## ” kezdetű sor = alcím)", hint: "", textarea: true, rows: 14 },
];

export default async function Content({ searchParams }: { searchParams: Promise<{ ok?: string; err?: string }> }) {
  const sp = await searchParams;
  const c = (await getContent()) as Record<string, I18n | undefined>;
  const images = await getSetting("images");
  return (
    <>
      <div className="admin-top"><h1>Tartalom és képek</h1></div>
      <Flash sp={sp} />
      <p className="muted">Üresen hagyott mezőnél a weboldal az alapértelmezett, keresőoptimalizált szöveget mutatja. Ha átírod, tartsd meg benne a „Kalocsa” és „autókozmetika” kifejezéseket.</p>
      <div className="card" style={{ marginBottom: 16 }}>
        <h2 style={{ fontSize: "1.2rem" }}>Képek</h2>
        <form action={imageUploadAction} encType="multipart/form-data" style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginBottom: 10 }}>
          <input type="hidden" name="kind" value="hero" /><span>Főoldali háttérkép:</span>
          <input type="file" name="file" accept="image/*" className="input" style={{ width: "auto" }} required /><button className="btn btn-outline btn-sm">Feltöltés</button>
        </form>
        {images.heroId && <div style={{ display: "flex", gap: 10, alignItems: "center", marginBottom: 16 }}><img src={`/media/${images.heroId}`} alt="" style={{ width: 200, borderRadius: 10 }} /><form action={imageRemoveAction}><input type="hidden" name="id" value={images.heroId} /><button className="btn btn-ghost btn-sm">Eltávolítás</button></form></div>}
        <form action={imageUploadAction} encType="multipart/form-data" style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          <input type="hidden" name="kind" value="reference" /><span>Referenciamunkák (több kép is választható):</span>
          <input type="file" name="file" accept="image/*" multiple className="input" style={{ width: "auto" }} required /><button className="btn btn-outline btn-sm">Feltöltés</button>
        </form>
        <div className="ref-grid" style={{ marginTop: 12 }}>{(images.references ?? []).map((id) => (
          <div key={id}><img src={`/media/${id}`} alt="" /><form action={imageRemoveAction}><input type="hidden" name="id" value={id} /><button className="btn btn-ghost btn-sm" style={{ marginTop: 6 }}>Eltávolítás</button></form></div>
        ))}</div>
        <p className="small muted">A feltöltött képekből a rendszer eltávolítja a helyadatokat, és webre optimalizálja őket.</p>
      </div>
      {blocks.map((b) => (
        <form key={b.key} action={contentSaveAction} className="card" style={{ marginBottom: 12 }}>
          <input type="hidden" name="key" value={b.key} />
          <I18nFields name="v" label={b.label} value={c[b.key] ?? (b.key === "privacy" ? privacyDefault : undefined)} textarea={b.textarea} rows={b.rows} />
          {b.hint && <p className="small muted">Alapértelmezett: {b.hint}</p>}
          <button className="btn btn-outline btn-sm">Mentés</button>
        </form>
      ))}
    </>
  );
}
