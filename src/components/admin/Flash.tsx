export default function Flash({ sp, okText = "Mentve." }: { sp: { ok?: string; err?: string }; okText?: string }) {
  if (sp.err) return <p className="errmsg" role="alert">{sp.err}</p>;
  if (sp.ok) return <p className="okmsg" role="status">{okText}</p>;
  return null;
}
