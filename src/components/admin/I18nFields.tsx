import type { I18n } from "@/db/schema";
/** Magyar / német / angol mezők egymás mellett. Üres fordításnál a weboldal a magyart mutatja. */
export default function I18nFields({ name, label, value, textarea, rows = 3, required }: { name: string; label: string; value?: I18n | null; textarea?: boolean; rows?: number; required?: boolean }) {
  const langs = [["hu", "🇭🇺 Magyar"], ["de", "🇩🇪 Német"], ["en", "🇬🇧 Angol"]] as const;
  return (
    <fieldset style={{ border: 0, padding: 0, margin: "0 0 10px" }}>
      <legend style={{ fontSize: ".88rem", color: "#d4d1ca", marginBottom: 6 }}>{label}{required ? " *" : ""}</legend>
      <div className="tabs3">
        {langs.map(([l, ln]) => (
          <div className="field" key={l} style={{ marginBottom: 6 }}>
            <label htmlFor={`${name}_${l}`} className="small muted">{ln}</label>
            {textarea ? <textarea id={`${name}_${l}`} name={`${name}_${l}`} rows={rows} className="input" defaultValue={value?.[l] ?? ""} required={required && l === "hu"} />
              : <input id={`${name}_${l}`} name={`${name}_${l}`} className="input" defaultValue={value?.[l] ?? ""} required={required && l === "hu"} />}
          </div>
        ))}
      </div>
    </fieldset>
  );
}
