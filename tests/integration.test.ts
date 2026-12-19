/**
 * Integrációs tesztek a futó szerver és az adatbázis ellen.
 * Futtatás: a szerver fusson (npm start), majd: BASE_URL=http://localhost:3000 npm test
 */
import { test, after, before } from "node:test";
import assert from "node:assert/strict";
import { Pool } from "pg";
import { switchLocalePath } from "../src/lib/i18n";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const pool = new Pool({ connectionString: process.env.DATABASE_URL ?? "postgres://lajko:lajko@localhost:5432/lajko" });
const TEST_EMAIL = "integration-test@example.com";
const H = { "Content-Type": "application/json", Origin: BASE };
const q = (sql: string, p: unknown[] = []) => pool.query(sql, p);

async function testDate() {
  // legalább 3 nap múlva, hétköznap
  const d = new Date(); d.setDate(d.getDate() + 3);
  while ([0, 6].includes(d.getDay())) d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
}
async function serviceId(slug: string) { return (await q("select id from services where slug=$1", [slug])).rows[0].id as number; }
const body = (o: Record<string, unknown>) => JSON.stringify({ locale: "de", customerName: "Teszt Elek", email: TEST_EMAIL, phone: "06 30 123 4567", carBrand: "Opel", carModel: "Astra", privacy: true, ...o });

before(async () => {
  await q("delete from bookings where email=$1", [TEST_EMAIL]);
  await q("delete from rate_limits");
  await q("update business_hours set closed=false, open='08:00', close='20:00' where weekday between 1 and 5");
});
after(async () => {
  await q("delete from bookings where email=$1", [TEST_EMAIL]);
  await q("delete from rate_limits");
  await pool.end();
});

test("SEO: főoldal cím, leírás, H1, hreflang, canonical, strukturált adat", async () => {
  const html = await (await fetch(`${BASE}/hu`)).text();
  assert.match(html, /<title>Autókozmetika Kalocsa – Lajkó Autókozmetika[^<]*<\/title>/);
  assert.match(html, /<meta name="description" content="Autókozmetika Kalocsán/);
  assert.equal((html.match(/<h1[\s>]/g) ?? []).length, 1, "pontosan egy H1");
  for (const l of ["hu-HU", "de-DE", "en-GB", "x-default"]) assert.match(html, new RegExp(`hrefLang="${l}"`));
  assert.match(html, /<link rel="canonical" href="[^"]+\/hu"/);
  assert.match(html, /"@type":"AutoWash"/);
  assert.match(html, /"streetAddress":"Bátyai út 3\."/);
  assert.match(html, /"telephone":"\+36304849042"/);
  assert.match(html, /"@type":"FAQPage"/);
  assert.match(html, /Fizetés kizárólag készpénzben, személyesen\./);
  assert.match(html, /<html lang="hu-HU"/);
});

test("SEO: szolgáltatásoldal egyedi címmel és Service adattal, német nyelven", async () => {
  const r = await fetch(`${BASE}/de/leistungen/lampapolirozas`);
  assert.equal(r.status, 200);
  const html = await r.text();
  assert.match(html, /<title>Scheinwerferpolitur in Kalocsa \| Lajkó Autókozmetika<\/title>/);
  assert.match(html, /"@type":"Service"/);
  assert.match(html, /<html lang="de-DE"/);
});

test("SEO: sitemap.xml és robots.txt", async () => {
  const sm = await (await fetch(`${BASE}/sitemap.xml`)).text();
  assert.match(sm, /\/hu\/szolgaltatasok\/belso-takaritas/);
  assert.match(sm, /\/de\/leistungen\/belso-takaritas/);
  assert.match(sm, /\/en\/services\/belso-takaritas/);
  assert.match(sm, /hreflang="de-DE"/);
  const rb = await (await fetch(`${BASE}/robots.txt`)).text();
  assert.match(rb, /Disallow: \/admin/);
  assert.match(rb, /Sitemap: .+\/sitemap\.xml/);
});

test("Nyelvi URL-ek: lokalizált útvonal, duplikáció helyett átirányítás, nyelvváltás ugyanarra az aloldalra", async () => {
  const r = await fetch(`${BASE}/hu/services`, { redirect: "manual" });
  assert.equal(r.status, 308);
  assert.match(r.headers.get("location")!, /\/hu\/szolgaltatasok$/);
  assert.equal(switchLocalePath("/hu/szolgaltatasok/lampapolirozas", "de"), "/de/leistungen/lampapolirozas");
  assert.equal(switchLocalePath("/de/terminbuchung", "en"), "/en/booking");
  assert.equal(switchLocalePath("/en", "hu"), "/hu");
});

test("Hiányzó fordításnál a magyar szöveg jelenik meg", async () => {
  await q(`update services set name = name - 'en' where slug='szonyegtisztitas'`);
  const html = await (await fetch(`${BASE}/en/services`)).text();
  assert.match(html, /Szőnyegtisztítás/);
  await q(`update services set name = name || '{"en":"Carpet cleaning"}' where slug='szonyegtisztitas'`);
});

test("Kikapcsolt modul: nem jelenik meg, és közvetlen URL-en sem érhető el", async () => {
  assert.equal((await fetch(`${BASE}/hu/autos-termekek`)).status, 404);
  await q("update modules set enabled=false, mode='off' where key='partners'");
  try {
    assert.equal((await fetch(`${BASE}/hu/partnereink`)).status, 404);
    const html = await (await fetch(`${BASE}/hu`)).text();
    assert.doesNotMatch(html, /href="\/hu\/partnereink"/);
  } finally { await q("update modules set enabled=true, mode='on' where key='partners'"); }
  assert.equal((await fetch(`${BASE}/hu/partnereink`)).status, 200);
});

test("Foglalás: igény → Függőben, e-mail a vendég nyelvén, az időpont lefoglalva, ütközés tiltva", async () => {
  const date = await testDate();
  const full = await serviceId("teljes-kulso-belso-kozmetika");
  const lamp = await serviceId("lampapolirozas");
  const s1 = await (await fetch(`${BASE}/api/slots?date=${date}&items=${full}:1`)).json();
  assert.ok(s1.slots.length > 0);
  assert.equal(s1.duration, 300);
  assert.ok(s1.slots.every((s: { label: string }) => s.label <= "15:00"), "5 órás munka legkésőbb 15:00-kor kezdődhet");
  const first = s1.slots[0];

  const r1 = await fetch(`${BASE}/api/bookings`, { method: "POST", headers: H, body: body({ items: [{ serviceId: full, quantity: 1 }], date, start: first.start }) });
  assert.equal(r1.status, 200);
  const j1 = await r1.json();
  assert.equal(j1.status, "pending");
  const row = (await q("select * from bookings where code=$1", [j1.code])).rows[0];
  assert.equal(row.status, "pending");
  const mail = (await q("select * from notification_log where booking_id=$1 and template='booking_pending'", [row.id])).rows[0];
  assert.ok(mail, "visszajelző e-mail naplózva");
  assert.equal(mail.locale, "de");

  // ugyanaz az időpont még egyszer → foglalt
  const r2 = await fetch(`${BASE}/api/bookings`, { method: "POST", headers: H, body: body({ items: [{ serviceId: lamp, quantity: 1 }], date, start: first.start }) });
  assert.equal(r2.status, 409);

  // a függőben lévő foglalás alatt nincs szabad időpont
  const s2 = await (await fetch(`${BASE}/api/slots?date=${date}&items=${lamp}:1`)).json();
  const blockEnd = new Date(row.block_end_at).getTime();
  if (process.env.DEBUG) console.log(row.start_at, row.block_end_at, s2.slots.slice(0, 4));
  assert.ok(s2.slots.every((s: { start: string }) => new Date(s.start).getTime() >= blockEnd || new Date(s.start).getTime() + 3600_000 <= new Date(row.start_at).getTime()));
});

test("Egyidejű foglalás ugyanarra az időpontra: csak egy sikerülhet", async () => {
  await q("delete from rate_limits");
  const date = await testDate();
  const lamp = await serviceId("lampapolirozas");
  const s = (await (await fetch(`${BASE}/api/slots?date=${date}&items=${lamp}:1`)).json()).slots.at(-1);
  const res = await Promise.all([1, 2, 3].map(() => fetch(`${BASE}/api/bookings`, { method: "POST", headers: H, body: body({ items: [{ serviceId: lamp, quantity: 1 }], date, start: s.start }) })));
  const codes = res.map((r) => r.status).sort();
  assert.deepEqual(codes, [200, 409, 409]);
});

test("Adatbázis-szintű védelem: átfedő foglalás és fizetési modul nem vihető fel", async () => {
  const [b] = (await q("select * from bookings where email=$1 and status='pending' limit 1", [TEST_EMAIL])).rows;
  await assert.rejects(q(`insert into bookings (code,status,start_at,end_at,block_end_at,customer_name,email,phone,car_brand,car_model)
    values ('LA-TEST01','confirmed',$1,$2,$2,'x','${TEST_EMAIL}','1','a','b')`, [b.start_at, b.end_at]), /bookings_no_overlap/);
  await assert.rejects(q("insert into modules (key, enabled) values ('online_payment', true)"), /modules_no_payment_chk/);
  await assert.rejects(q("insert into modules (key, enabled) values ('bankkartya', true)"), /modules_no_payment_chk/);
});

test("Biztonság: admin oldal és admin API csak belépve, idegen oldalról nincs foglalás, spamcsapda", async () => {
  const r = await fetch(`${BASE}/admin`, { redirect: "manual" });
  assert.ok([302, 303, 307].includes(r.status));
  assert.match(r.headers.get("location") ?? "", /\/admin\/login/);
  assert.equal((await fetch(`${BASE}/admin/bookings`, { redirect: "manual" })).status, 307);
  assert.equal((await fetch(`${BASE}/api/admin/slots?date=2030-01-01&duration=60`)).status, 403);
  assert.equal((await fetch(`${BASE}/api/bookings`, { method: "POST", headers: { "Content-Type": "application/json", Origin: "https://evil.example" }, body: "{}" })).status, 403);
  await q("delete from rate_limits");
  const lamp = await serviceId("lampapolirozas");
  const hp = await fetch(`${BASE}/api/bookings`, { method: "POST", headers: H, body: body({ items: [{ serviceId: lamp, quantity: 1 }], date: await testDate(), start: new Date().toISOString(), website: "spam" }) });
  assert.equal(hp.status, 400);
  const media = await q("select id from media where is_public=false limit 1");
  if (media.rows[0]) assert.equal((await fetch(`${BASE}/media/${media.rows[0].id}`)).status, 404);
});

test("Jelszó soha nincs sima szövegként tárolva", async () => {
  const rows = (await q("select password_hash from users")).rows;
  assert.ok(rows.length > 0);
  for (const r of rows) assert.match(r.password_hash, /^\$argon2id\$/);
});
