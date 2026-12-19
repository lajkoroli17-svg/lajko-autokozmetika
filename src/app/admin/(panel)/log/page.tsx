import { desc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { fdt } from "@/lib/admin-format";
export default async function Log() {
  const logs = await db.select({ l: schema.auditLogs, u: schema.users.email }).from(schema.auditLogs).leftJoin(schema.users, eq(schema.users.id, schema.auditLogs.userId)).orderBy(desc(schema.auditLogs.createdAt)).limit(200);
  const mails = await db.select().from(schema.notificationLog).orderBy(desc(schema.notificationLog.createdAt)).limit(100);
  return (
    <>
      <div className="admin-top"><h1>Napló</h1></div>
      <h2 style={{ fontSize: "1.2rem" }}>Admintevékenység (utolsó 200)</h2>
      <div className="tbl-wrap"><table className="tbl"><thead><tr><th>Idő</th><th>Felhasználó</th><th>Művelet</th><th>Tárgy</th><th>IP</th></tr></thead>
        <tbody>{logs.map(({ l, u }) => <tr key={l.id}><td>{fdt(l.createdAt)}</td><td>{u ?? "–"}</td><td>{l.action}</td><td>{l.entity}{l.entityId ? ` #${l.entityId}` : ""}</td><td className="small muted">{l.ip ?? ""}</td></tr>)}</tbody></table></div>
      <h2 style={{ fontSize: "1.2rem", marginTop: 28 }}>Kiküldött értesítések (utolsó 100)</h2>
      <div className="tbl-wrap"><table className="tbl"><thead><tr><th>Idő</th><th>Sablon</th><th>Címzett</th><th>Nyelv</th><th>Állapot</th></tr></thead>
        <tbody>{mails.map((m) => <tr key={m.id}><td>{fdt(m.createdAt)}</td><td>{m.template}</td><td>{m.recipient}</td><td>{m.locale}</td><td>{m.status}{m.error ? ` – ${m.error}` : ""}</td></tr>)}</tbody></table></div>
    </>
  );
}
