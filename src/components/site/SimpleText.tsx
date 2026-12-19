/** Egyszerű szövegmegjelenítő: „## ” kezdetű sor = alcím, üres sor = új bekezdés. HTML-t nem értelmez. */
export default function SimpleText({ text }: { text: string }) {
  const blocks = text.split(/\n{2,}/);
  return <div className="prose">{blocks.map((b, i) => b.startsWith("## ") ? <h2 key={i}>{b.slice(3).split("\n")[0]}</h2> : <p key={i} style={{ whiteSpace: "pre-line" }}>{b}</p>)}</div>;
}
