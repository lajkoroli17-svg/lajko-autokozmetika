import { getModules } from "@/lib/site";
import { BUILT_MODULES, MODULE_INFO } from "@/lib/admin-const";
import { moduleSaveAction } from "../../actions";
import Flash from "@/components/admin/Flash";

export default async function Modules({ searchParams }: { searchParams: Promise<{ ok?: string; err?: string }> }) {
  const sp = await searchParams;
  const mods = await getModules();
  return (
    <>
      <div className="admin-top"><h1>Modulok</h1></div>
      <Flash sp={sp} />
      <p className="warn">💵 Fizetés kizárólag készpénzben, személyesen. Online fizetési modul nincs a rendszerben, és nem is kapcsolható be.</p>
      <p className="muted">A kikapcsolt modul eltűnik a weboldalról, és a közvetlen címe sem érhető el. A még fejlesztés alatt álló modulok a megjelölt szakaszban válnak kapcsolhatóvá.</p>
      <div className="tbl-wrap"><table className="tbl">
        <thead><tr><th>Modul</th><th>Állapot</th><th></th></tr></thead>
        <tbody>{Object.entries(mods).map(([key, m]) => {
          const info = MODULE_INFO[key] ?? { name: key, desc: "" };
          const built = BUILT_MODULES.includes(key);
          const state = m.enabled ? "on" : m.mode === "coming_soon" ? "coming_soon" : "off";
          return (
            <tr key={key}>
              <td><b>{info.name}</b><br /><span className="muted small">{info.desc}</span></td>
              <td>{built ? <span className={`badge ${state === "on" ? "confirmed" : state === "coming_soon" ? "pending" : "cancelled"}`}>{state === "on" ? "Bekapcsolva" : state === "coming_soon" ? "„Hamarosan”" : "Kikapcsolva"}</span> : <span className="badge">Fejlesztés alatt · {info.phase}</span>}</td>
              <td>{built && (
                <form action={moduleSaveAction} style={{ display: "flex", gap: 6, justifyContent: "flex-end" }}>
                  <input type="hidden" name="key" value={key} />
                  <select name="mode" defaultValue={state} className="input" style={{ width: "auto" }}>
                    <option value="on">Be</option>
                    {key === "carservice" && <option value="coming_soon">„Hamarosan”</option>}
                    <option value="off">Ki</option>
                  </select>
                  <button className="btn btn-outline btn-sm">Mentés</button>
                </form>
              )}</td>
            </tr>
          );
        })}</tbody>
      </table></div>
    </>
  );
}
