import type { I18n } from "@/db/schema";
// Alapértelmezett tájékoztató-vázlat. Élesítés előtt jogi szakemberrel ellenőriztetni kell,
// és ki kell egészíteni a vállalkozás hiányzó adataival. Az adminban szerkeszthető.
export const privacyDefault: I18n = {
  hu: `Utolsó frissítés: [dátum]

## 1. Az adatkezelő
Lajkó Autókozmetika – 6300 Kalocsa, Bátyai út 3. Telefon: 06 30 484 9042.
Cégnév / egyéni vállalkozó neve, adószám, e-mail-cím: [kitöltendő].

## 2. Milyen adatokat kezelünk?
Időpontfoglaláskor: név, e-mail-cím, telefonszám, az autó márkája, típusa, évjárata, rendszáma (nem kötelező), megjegyzés, a választott szolgáltatások és időpont.

## 3. Az adatkezelés célja és jogalapja
A foglalás teljesítése és a kapcsolattartás (szerződés előkészítése és teljesítése, GDPR 6. cikk (1) b) pont). Számviteli kötelezettség esetén jogi kötelezettség teljesítése (GDPR 6. cikk (1) c) pont).

## 4. Megőrzési idő
A foglalási adatokat [kitöltendő] ideig őrizzük meg, a jogszabály által előírt bizonylatokat a jogszabályban meghatározott ideig.

## 5. Adatfeldolgozók
Tárhely: Railway (EU-régió). E-mail-küldés: [kitöltendő]. Az adatokat harmadik félnek nem adjuk el.

## 6. Sütik
A weboldal a működéshez szükséges sütiket (nyelvválasztás, sütibeállítás, adminbelépés) használja. Statisztikai sütiket (Google Analytics) csak az Ön hozzájárulásával töltünk be; a hozzájárulás a lábléc „Sütibeállítások” gombjával bármikor módosítható. A térkép (Google Maps) csak az Ön kattintására töltődik be.

## 7. Az Ön jogai
Kérhet tájékoztatást, helyesbítést, törlést, az adatkezelés korlátozását, tiltakozhat, és élhet az adathordozhatóság jogával. Panasszal a Nemzeti Adatvédelmi és Információszabadság Hatósághoz (NAIH, www.naih.hu) fordulhat.`,
  de: `Letzte Aktualisierung: [Datum]

## 1. Verantwortlicher
Lajkó Autókozmetika – 6300 Kalocsa, Bátyai út 3., Ungarn. Telefon: +36 30 484 9042.

## 2. Welche Daten verarbeiten wir?
Bei der Terminbuchung: Name, E-Mail-Adresse, Telefonnummer, Marke, Modell, Baujahr und Kennzeichen (optional) des Autos, Anmerkung, gewählte Leistungen und Termin.

## 3. Zweck und Rechtsgrundlage
Durchführung der Buchung und Kontakt (Art. 6 Abs. 1 lit. b DSGVO); gesetzliche Pflichten (Art. 6 Abs. 1 lit. c DSGVO).

## 4. Cookies
Wir verwenden notwendige Cookies. Statistik-Cookies (Google Analytics) nur mit Ihrer Einwilligung; Änderung jederzeit über „Cookie-Einstellungen“ in der Fußzeile. Die Karte (Google Maps) wird erst nach Ihrem Klick geladen.

## 5. Ihre Rechte
Auskunft, Berichtigung, Löschung, Einschränkung, Widerspruch, Datenübertragbarkeit. Beschwerden: ungarische Datenschutzbehörde NAIH (www.naih.hu).

Maßgeblich ist die ungarische Fassung.`,
  en: `Last updated: [date]

## 1. Controller
Lajkó Autókozmetika – 6300 Kalocsa, Bátyai út 3., Hungary. Phone: +36 30 484 9042.

## 2. What data we process
When booking: name, e-mail address, phone number, the car's make, model, year and licence plate (optional), notes, the chosen services and time.

## 3. Purpose and legal basis
Fulfilling the booking and contacting you (GDPR Art. 6(1)(b)); legal obligations (GDPR Art. 6(1)(c)).

## 4. Cookies
We use cookies necessary for the site to work. Statistics cookies (Google Analytics) are loaded only with your consent, which you can change at any time via "Cookie settings" in the footer. The map (Google Maps) loads only when you click it.

## 5. Your rights
Access, rectification, erasure, restriction, objection and data portability. Complaints: Hungarian data protection authority NAIH (www.naih.hu).

The Hungarian version prevails.`,
};
