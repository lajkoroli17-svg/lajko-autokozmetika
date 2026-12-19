# Lajkó Autókozmetika – publikálás lépésről lépésre (Railway)

Ez az útmutató programozói tudás nélkül végigvezet a weboldal élesítésén.
A weboldal a Railway-en fut, ugyanott, ahol a London Burgers oldal is. Saját domain egyelőre nem kell:
a Railway ad egy ingyenes címet (pl. `lajko-autokozmetika.up.railway.app`), amit később le lehet cserélni.

> **Fontos:** a jelszavakat és kulcsokat soha ne küldd el senkinek e-mailben vagy chatben. Csak a Railway „Variables” fülén add meg őket.

---

## 1. Új projekt a Railway-en

1. Lépj be: <https://railway.com> → **New Project** → **Empty Project**.
2. Nevezd el: `lajko-autokozmetika`.

## 2. Adatbázis hozzáadása

1. A projektben: **+ Create** → **Database** → **PostgreSQL**.
2. Kész, a Railway létrehozza. Mást itt nem kell beállítani.

## 3. A weboldal feltöltése

### A) Railway parancssori eszközzel (Windows, ajánlott)
1. Csomagold ki a ZIP-et egy mappába, pl. `C:\lajko`.
2. Nyiss egy **Parancssort** (Start menü → „cmd”), és írd be egyenként:
   ```
   npm install -g @railway/cli
   cd C:\lajko
   railway login
   railway link
   ```
   A `railway link`-nél válaszd a `lajko-autokozmetika` projektet.
3. Feltöltés:
   ```
   railway up
   ```
   Ha megkérdezi, melyik szolgáltatásba töltsön, válaszd az **új szolgáltatás** (nem a Postgres) lehetőséget.

### B) GitHubon keresztül
1. Hozz létre egy **privát** GitHub-tárolót, és töltsd fel a ZIP tartalmát (a `node_modules` mappát ne).
2. Railway projektben: **+ Create** → **GitHub Repo** → válaszd ki a tárolót.

## 4. Beállítások (Variables)

Kattints a weboldal szolgáltatására (nem a Postgresre) → **Variables** → **+ New Variable**, és add hozzá:

| Név | Érték |
| --- | --- |
| `DATABASE_URL` | `${{Postgres.DATABASE_URL}}` (pontosan így, a Railway kitölti) |
| `SITE_URL` | a weboldal címe, pl. `https://lajko-autokozmetika.up.railway.app` (lásd 5. lépés) |
| `ADMIN_EMAIL` | az e-mail-címed, ezzel lépsz be az adminba |
| `ADMIN_PASSWORD` | legalább 10 karakteres, erős jelszó |
| `STORAGE_DIR` | `/data/storage` |

E-mail-küldéshez (visszaigazolások a vendégeknek) ezek is kellenek – a szolgáltatótól kapod meg őket:
`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM`.
Amíg ezek nincsenek beállítva, a foglalás működik, de az e-mailek csak az admin „Napló” oldalára kerülnek.

## 5. Webcím és képtároló

1. Weboldal szolgáltatás → **Settings** → **Networking** → **Generate Domain**. Ezt a címet írd be a `SITE_URL` változóba.
2. Képekhez: a projekt nézetben jobb klikk a weboldal szolgáltatásra → **Attach Volume** → Mount path: `/data`.
   Enélkül a feltöltött képek egy újratelepítéskor elvesznének.

## 6. Első indítás és belépés

1. A Railway automatikusan újraindítja az oldalt. Indításkor létrehozza az adatbázis-táblákat, a mintaadatokat és az admin felhasználót.
2. Nyisd meg: `https://…up.railway.app/admin` → lépj be az `ADMIN_EMAIL` / `ADMIN_PASSWORD` adatokkal.
3. Belépés után az **ADMIN_PASSWORD** változót törölheted a Railway-ről (a jelszó már az adatbázisban van, titkosítva).

## 7. Első teendők az adminban

1. **Nyitvatartás és foglalás:** állítsd be a valódi nyitvatartást, szünetet, pufferidőt, és mentsd. Addig a weboldal nem mutat nyitvatartást.
2. **Szolgáltatások:** ellenőrizd az árakat és az időtartamokat (a belső takarítás, a kárpittisztítás, az ülés- és szőnyegtisztítás időtartama csak minta!), majd a vezérlőpulton nyomd meg az „Ellenőriztem” gombot.
3. **Nyitvatartás és foglalás → értesítési e-mail:** add meg, hova jöjjön az új foglalási igény értesítője.
4. **Tartalom és képek:** tölts fel főoldali háttérképet és referenciafotókat.
5. **Partnerek:** add meg a London Burgers és a Lajkó Mobil Wellness webcímét, logóját.
6. **Beállítások:** közösségi oldalak, később Google Analytics és Search Console.

## 8. Saját domain később

1. Vedd meg a domaint (pl. `.hu` bármely regisztrátornál).
2. Railway → weboldal → **Settings** → **Networking** → **Custom Domain** → írd be a domaint, és a kapott DNS-rekordot állítsd be a regisztrátornál.
3. Írd át a `SITE_URL` változót az új címre (pl. `https://lajkoautokozmetika.hu`). Ennyi – a sitemap, a Google-adatok és a nyelvi címek automatikusan követik.

## 9. Google-be kerülés

1. **Google Search Console** (<https://search.google.com/search-console>): add hozzá a weboldalt „URL-előtag” módszerrel, válaszd a **HTML-címke** ellenőrzést, a kódot másold az admin **Beállítások → Google Search Console** mezőbe, mentsd, majd kattints az Ellenőrzésre.
2. Ugyanott **Sitemapek** → add meg: `sitemap.xml`.
3. **Google Cégprofil** (<https://business.google.com>): a cég adatainál add meg a weboldal címét; a profil linkjét másold be az admin **Beállítások → Google Cégprofil** mezőbe. A cím és a telefonszám a Cégprofilon pontosan egyezzen a weboldalon szereplővel (6300 Kalocsa, Bátyai út 3., 06 30 484 9042).
4. **Google Analytics** (nem kötelező): hozz létre egy tulajdont, a `G-…` mérési azonosítót írd be az adminba. Csak az a látogató kerül mérésre, aki a sütisávban engedélyezi.

A helyi találatoknál a Google Cégprofil és a valódi vásárlói értékelések számítanak a legtöbbet; a weboldal ehhez adja a pontos, egységes adatokat.

## Frissítés később

Új verziónál ugyanúgy: `cd C:\lajko` → `railway up` (vagy GitHubra feltöltés). Az adatok megmaradnak; az adatbázis-módosítások maguktól lefutnak.
