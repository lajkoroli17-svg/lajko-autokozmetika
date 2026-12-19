/**
 * Kezdeti adatok. Többször is futtatható: csak a hiányzó sorokat hozza létre,
 * a már módosított adatokat nem írja felül.
 */
import { eq, sql } from "drizzle-orm";
import { hash } from "@node-rs/argon2";
import { db, pool, schema } from "../src/db";

const modules: [string, boolean, string, number][] = [
  ["cosmetics", true, "on", 1], ["booking", true, "on", 2], ["reviews", true, "on", 3], ["partners", true, "on", 4],
  ["accounts", false, "off", 5], ["intake_photos", false, "off", 6], ["carservice", false, "coming_soon", 7],
  ["marketplace", false, "off", 8], ["car_sales", false, "off", 9], ["coupons", false, "off", 10], ["wheel", false, "off", 11],
  ["loyalty", false, "off", 12], ["gift_vouchers", false, "off", 13], ["sms", false, "off", 14],
];

const cats: [string, string, string, string, string][] = [
  ["belso-autokozmetika", "Belső autókozmetika", "Innenaufbereitung", "Interior detailing", "cosmetics"],
  ["kulso-autokozmetika", "Külső autókozmetika", "Außenaufbereitung", "Exterior detailing", "cosmetics"],
  ["teljes-kulso-belso", "Teljes külső-belső tisztítás", "Komplette Innen- und Außenreinigung", "Full interior and exterior cleaning", "cosmetics"],
  ["karpittisztitas", "Kárpittisztítás", "Polsterreinigung", "Upholstery cleaning", "cosmetics"],
  ["ulestisztitas", "Üléstisztítás", "Sitzreinigung", "Seat cleaning", "cosmetics"],
  ["szonyegtisztitas", "Szőnyegtisztítás", "Teppichreinigung", "Carpet cleaning", "cosmetics"],
  ["lampapolirozas", "Lámpapolírozás", "Scheinwerferpolitur", "Headlight polishing", "cosmetics"],
  ["fenyezes-polirozas", "Fényezés és polírozás", "Lackpflege und Politur", "Paint correction and polishing", "cosmetics"],
  ["wax-keramia", "Wax és kerámiabevonat", "Wachs und Keramikversiegelung", "Wax and ceramic coating", "cosmetics"],
  ["felni-festes", "Felni festés", "Felgenlackierung", "Wheel painting", "cosmetics"],
  ["karosszeria", "Karosszéria-javítás és festés", "Karosseriereparatur und Lackierung", "Bodywork repair and painting", "cosmetics"],
  ["rozsdaeltavolitas", "Rozsdaeltávolítás", "Rostentfernung", "Rust removal", "cosmetics"],
  ["uvegfoliazas", "Üvegfóliázás", "Scheibentönung", "Window tinting", "cosmetics"],
  ["autoszerviz", "Autószerviz", "Autoservice", "Car service", "carservice"],
];

type Svc = { slug: string; cat: string; name: [string, string, string]; desc: [string, string, string]; priceType: string; price: number | null; unit?: [string, string, string]; duration: number; featured: boolean };
// Szerkeszthető mintaadatok. Az időtartamok közül csak a teljes kozmetika (5 óra) és a lámpapolírozás (1 óra) származik a megrendelőtől; a többit az adminban kell véglegesíteni.
const svcs: Svc[] = [
  { slug: "belso-takaritas", cat: "belso-autokozmetika", name: ["Belső takarítás", "Innenreinigung", "Interior cleaning"],
    desc: ["Alapos belső autótakarítás: porszívózás, műszerfal és burkolatok tisztítása, ablakok belülről.", "Gründliche Innenreinigung: Staubsaugen, Reinigung von Armaturenbrett und Verkleidungen, Scheiben von innen.", "Thorough interior cleaning: vacuuming, dashboard and trim cleaning, windows inside."],
    priceType: "fixed", price: 20000, duration: 180, featured: true },
  { slug: "teljes-kulso-belso-kozmetika", cat: "teljes-kulso-belso", name: ["Teljes külső-belső autókozmetika", "Komplette Innen- und Außenaufbereitung", "Full interior and exterior detailing"],
    desc: ["Az autó teljes külső és belső kozmetikája egy alkalommal.", "Komplette Außen- und Innenaufbereitung des Fahrzeugs in einem Termin.", "Complete exterior and interior detailing in one visit."],
    priceType: "fixed", price: 25000, duration: 300, featured: true },
  { slug: "ulestisztitas", cat: "ulestisztitas", name: ["Üléstisztítás", "Sitzreinigung", "Seat cleaning"],
    desc: ["Ülések mélytisztítása, ülésenkénti áron.", "Tiefenreinigung der Sitze, Preis pro Sitz.", "Deep cleaning of seats, priced per seat."],
    priceType: "per_unit", price: 3500, unit: ["ülés", "Sitz", "seat"], duration: 30, featured: false },
  { slug: "szonyegtisztitas", cat: "szonyegtisztitas", name: ["Szőnyegtisztítás", "Teppichreinigung", "Carpet cleaning"],
    desc: ["Autószőnyegek tisztítása, szőnyegenkénti áron.", "Reinigung der Fußmatten, Preis pro Matte.", "Car mat cleaning, priced per mat."],
    priceType: "per_unit", price: 1500, unit: ["szőnyeg", "Matte", "mat"], duration: 15, featured: false },
  { slug: "teljes-karpittisztitas", cat: "karpittisztitas", name: ["Teljes kárpittisztítás", "Komplette Polsterreinigung", "Full upholstery cleaning"],
    desc: ["Az utastér teljes kárpitjának tisztítása.", "Reinigung der gesamten Innenraumpolsterung.", "Cleaning of the entire interior upholstery."],
    priceType: "fixed", price: 15000, duration: 180, featured: true },
  { slug: "lampapolirozas", cat: "lampapolirozas", name: ["Lámpapolírozás", "Scheinwerferpolitur", "Headlight polishing"],
    desc: ["Bepárásodott, sárgult fényszórók polírozása, páronkénti áron.", "Politur matter, vergilbter Scheinwerfer, Preis pro Paar.", "Polishing of hazy, yellowed headlights, priced per pair."],
    priceType: "fixed", price: 13000, unit: ["pár", "Paar", "pair"], duration: 60, featured: true },
];

async function main() {
  for (const [key, enabled, mode, sort] of modules)
    await db.insert(schema.modules).values({ key, enabled, mode, sort }).onConflictDoNothing();

  // Példa-nyitvatartás a specifikációból (H–P 08:00–20:00, szünet 12:00–12:30). Az adminban kell véglegesíteni.
  for (let wd = 1; wd <= 7; wd++)
    await db.insert(schema.businessHours).values({ weekday: wd, open: "08:00", close: "20:00", closed: wd > 5 }).onConflictDoNothing();
  const brk = await db.select({ c: sql<number>`count(*)` }).from(schema.breaks);
  if (Number(brk[0].c) === 0) for (let wd = 1; wd <= 5; wd++) await db.insert(schema.breaks).values({ weekday: wd, start: "12:00", end: "12:30" });

  for (const [i, [slug, hu, de, en, module]] of cats.entries())
    await db.insert(schema.serviceCategories).values({ slug, name: { hu, de, en }, module, sort: i }).onConflictDoNothing();
  const catRows = await db.select().from(schema.serviceCategories);
  const catId = (slug: string) => catRows.find((c) => c.slug === slug)!.id;
  for (const [i, s] of svcs.entries())
    await db.insert(schema.services).values({
      slug: s.slug, categoryId: catId(s.cat), name: { hu: s.name[0], de: s.name[1], en: s.name[2] },
      description: { hu: s.desc[0], de: s.desc[1], en: s.desc[2] }, priceType: s.priceType, price: s.price,
      unit: s.unit ? { hu: s.unit[0], de: s.unit[1], en: s.unit[2] } : null, durationMin: s.duration, featured: s.featured, sort: i,
    }).onConflictDoNothing();

  const pCount = await db.select({ c: sql<number>`count(*)` }).from(schema.partners);
  if (Number(pCount[0].c) === 0) {
    await db.insert(schema.partners).values([
      { name: "London Burgers", description: { hu: "Kalocsai burgerező.", de: "Burger-Restaurant in Kalocsa.", en: "Burger restaurant in Kalocsa." }, url: null, highlight: true, sort: 1 },
      { name: "Lajkó Mobil Wellness", description: { hu: "Mobil wellness szolgáltatás.", de: "Mobiler Wellness-Service.", en: "Mobile wellness service." }, url: null, highlight: true, sort: 2 },
    ]);
  }

  const { ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_NAME } = process.env;
  if (ADMIN_EMAIL && ADMIN_PASSWORD) {
    const existing = await db.query.users.findFirst({ where: eq(schema.users.email, ADMIN_EMAIL.toLowerCase()) });
    if (!existing) {
      if (ADMIN_PASSWORD.length < 10) throw new Error("ADMIN_PASSWORD legalább 10 karakter legyen.");
      await db.insert(schema.users).values({ email: ADMIN_EMAIL.toLowerCase(), name: ADMIN_NAME ?? "Admin", role: "admin", passwordHash: await hash(ADMIN_PASSWORD) });
      console.log("Admin felhasználó létrehozva:", ADMIN_EMAIL);
    }
  }
  console.log("Kezdeti adatok rendben.");
  await pool.end();
}
main().catch((e) => { console.error(e); process.exit(1); });
