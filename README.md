# Lajkó Autókozmetika – weboldal és foglalási rendszer

Next.js 15 (App Router) + PostgreSQL (Drizzle ORM). Háromnyelvű (hu/de/en) vendégoldal, admin-jóváhagyásos időpontfoglalás, adminfelület, modulkapcsolók. Fizetés kizárólag készpénz – fizetési integráció nincs, és adatbázis-megszorítás tiltja fizetési modul felvételét.

Publikálás nem programozóknak: **TELEPITES.md**.

## Fejlesztés

```bash
cp .env.example .env        # DATABASE_URL, ADMIN_EMAIL, ADMIN_PASSWORD
npm install
npm run db:migrate && npm run db:seed
npm run dev                  # http://localhost:3000  (admin: /admin)
```

Tesztek (a szerver fusson: `npm run build && npm start`):

```bash
npm test        # foglalási algoritmus + integrációs tesztek (SEO, modulok, foglalás, ütközés, biztonság)
```

## Felépítés

| Mappa | Tartalom |
| --- | --- |
| `src/app/[locale]` | vendégoldal; a lokalizált URL-eket (`/hu/szolgaltatasok`, `/de/leistungen`) a `src/middleware.ts` képezi le |
| `src/app/admin` | adminfelület; minden oldal és szerverművelet `requireAdmin()`-nal ellenőriz |
| `src/app/api` | nyilvános foglalási API (`/api/slots`, `/api/bookings`) és admin API |
| `src/lib/slots.ts` | szabadidőpont-számítás (tiszta függvény, tesztelt) |
| `src/lib/bookings.ts` | foglalás létrehozása, státuszváltások, módosítás |
| `src/db/schema.ts`, `drizzle/` | adatbázisséma és migrációk (a `0001_constraints.sql` tartalmazza az ütközéstiltó `EXCLUDE` megszorítást) |
| `src/i18n` | vendégoldali szövegek három nyelven |

## Kulcsdöntések

- **Egyszerre 1 autó:** `bookings_no_overlap` – PostgreSQL `EXCLUDE USING gist` a `[start_at, block_end_at)` sávra a `pending`, `confirmed`, `in_progress` állapotú foglalásokra. A függőben lévő igény is fenntartja az időpontot.
- **Jóváhagyás:** a vendég igénye `pending`; csak az admin `confirmed` állapota végleges. Elutasítás/módosítás e-mailt küld a vendég nyelvén.
- **Fordítás:** a tartalmi mezők `jsonb` `{hu, de, en}` formában; hiányzó fordításnál a magyar jelenik meg (`pick()`).
- **Modulok:** `modules` tábla; kikapcsolt modul oldala `notFound()`. Csak az elkészült modulok kapcsolhatók (`src/lib/admin-const.ts`).
- **Képek:** feltöltéskor `sharp`: valódi formátum-ellenőrzés, átméretezés, metaadat (GPS) törlése; tárolás helyi mappában (`STORAGE_DIR`, Railway Volume) vagy S3/R2-ben.

## Állapot

Kész: 1. szakasz (alapok, arculat, háromnyelvű SEO-oldal, admin, modulok, tartalom, partnerek) és a 2. szakasz foglalási része.
Következik: vendégfiókok és autóadatlapok (3.), digitális átvétel és értékelések (4.), kuponok/szerencsekerék/hűség (5.), piactér és autószerviz-csomagok (6.), pénzügyi kimutatások (7.), admin 2FA, automatikus mentés.
