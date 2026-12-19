import "server-only";
import { cookies } from "next/headers";

const hu = {
  nav: { dashboard: "Vezérlőpult", bookings: "Foglalások", newBooking: "Új foglalás", services: "Szolgáltatások", categories: "Kategóriák", hours: "Nyitvatartás és foglalás", modules: "Modulok", content: "Tartalom és képek", partners: "Partnerek", settings: "Beállítások", log: "Napló", site: "Weboldal megnyitása", logout: "Kijelentkezés" },
  status: { pending: "Függőben – jóváhagyásra vár", confirmed: "Megerősített", in_progress: "Folyamatban", completed: "Befejezett", rejected: "Elutasítva", cancelled: "Lemondott", no_show: "Nem jelent meg" },
  statusShort: { pending: "Függőben", confirmed: "Megerősített", in_progress: "Folyamatban", completed: "Befejezett", rejected: "Elutasítva", cancelled: "Lemondott", no_show: "Nem jelent meg" },
  action: { confirmed: "Jóváhagyás", rejected: "Elutasítás", in_progress: "Munka megkezdése", completed: "Befejezettre állítás", cancelled: "Lemondás", no_show: "Nem jelent meg" },
  common: { save: "Mentés", saved: "Mentve.", cancel: "Mégse", delete: "Törlés", edit: "Szerkesztés", add: "Hozzáadás", back: "Vissza", yes: "Igen", no: "Nem", search: "Keresés", all: "Összes", active: "Aktív", inactive: "Inaktív", name: "Név", actions: "Műveletek", date: "Dátum", time: "Időpont", none: "Nincs adat.", hu: "Magyar", de: "Német", en: "Angol", required: "kötelező", language: "Nyelv" },
  dash: { title: "Vezérlőpult", pending: "Jóváhagyásra vár", today: "Mai foglalások", upcoming: "Következő 7 nap", expected: "Várható bevétel (következő 7 nap)", doneMonth: "Befejezett munkák ebben a hónapban", revenueNote: "A bevétel a befejezett foglalások becsült összegéből számolódik; a pénzügyi modul a 7. szakaszban bővül.", popular: "Legnépszerűbb szolgáltatások (90 nap)", warnHours: "A nyitvatartás még nincs megerősítve: a weboldal addig nem mutat nyitvatartást, a foglaló a mintanyitvatartással (H–P 08:00–20:00) számol.", warnSamples: "Az induló árak és időtartamok mintaadatok. Ellenőrizd őket a Szolgáltatások menüben.", warnSmtp: "Nincs e-mail-küldés beállítva (SMTP): az értesítések csak a naplóba kerülnek.", warnUrl: "A SITE_URL nincs beállítva: a keresőknek küldött címek localhost-ra mutatnak.", open: "Megnyitás", revenueToday: "Mai bevétel", revenueWeek: "Heti bevétel", revenueMonth: "Havi bevétel" },
  login: { title: "Admin belépés", email: "E-mail-cím", password: "Jelszó", submit: "Belépés", error: "Hibás e-mail-cím vagy jelszó.", rate: "Túl sok próbálkozás. Próbáld újra 15 perc múlva." },
};
type AdminDict = typeof hu;
type Partial2<T> = { [K in keyof T]?: Partial<T[K]> };

const de: Partial2<AdminDict> = {
  nav: { dashboard: "Übersicht", bookings: "Buchungen", newBooking: "Neue Buchung", services: "Leistungen", categories: "Kategorien", hours: "Öffnungszeiten & Buchung", modules: "Module", content: "Inhalte & Bilder", partners: "Partner", settings: "Einstellungen", log: "Protokoll", site: "Website öffnen", logout: "Abmelden" },
  status: { pending: "Ausstehend – wartet auf Freigabe", confirmed: "Bestätigt", in_progress: "In Arbeit", completed: "Abgeschlossen", rejected: "Abgelehnt", cancelled: "Storniert", no_show: "Nicht erschienen" },
  statusShort: { pending: "Ausstehend", confirmed: "Bestätigt", in_progress: "In Arbeit", completed: "Abgeschlossen", rejected: "Abgelehnt", cancelled: "Storniert", no_show: "Nicht erschienen" },
  action: { confirmed: "Freigeben", rejected: "Ablehnen", in_progress: "Arbeit beginnen", completed: "Abschließen", cancelled: "Stornieren", no_show: "Nicht erschienen" },
  common: { save: "Speichern", saved: "Gespeichert.", cancel: "Abbrechen", delete: "Löschen", edit: "Bearbeiten", add: "Hinzufügen", back: "Zurück", yes: "Ja", no: "Nein", search: "Suchen", all: "Alle", active: "Aktiv", inactive: "Inaktiv", name: "Name", actions: "Aktionen", date: "Datum", time: "Zeit", none: "Keine Daten.", language: "Sprache" },
  dash: { title: "Übersicht", pending: "Wartet auf Freigabe", today: "Heutige Buchungen", upcoming: "Nächste 7 Tage", open: "Öffnen" },
  login: { title: "Admin-Anmeldung", email: "E-Mail", password: "Passwort", submit: "Anmelden", error: "E-Mail oder Passwort falsch.", rate: "Zu viele Versuche. Bitte in 15 Minuten erneut versuchen." },
};
const en: Partial2<AdminDict> = {
  nav: { dashboard: "Dashboard", bookings: "Bookings", newBooking: "New booking", services: "Services", categories: "Categories", hours: "Hours & booking", modules: "Modules", content: "Content & images", partners: "Partners", settings: "Settings", log: "Log", site: "Open website", logout: "Log out" },
  status: { pending: "Pending – awaiting approval", confirmed: "Confirmed", in_progress: "In progress", completed: "Completed", rejected: "Rejected", cancelled: "Cancelled", no_show: "No-show" },
  statusShort: { pending: "Pending", confirmed: "Confirmed", in_progress: "In progress", completed: "Completed", rejected: "Rejected", cancelled: "Cancelled", no_show: "No-show" },
  action: { confirmed: "Approve", rejected: "Reject", in_progress: "Start work", completed: "Mark completed", cancelled: "Cancel", no_show: "No-show" },
  common: { save: "Save", saved: "Saved.", cancel: "Cancel", delete: "Delete", edit: "Edit", add: "Add", back: "Back", yes: "Yes", no: "No", search: "Search", all: "All", active: "Active", inactive: "Inactive", name: "Name", actions: "Actions", date: "Date", time: "Time", none: "No data.", language: "Language" },
  dash: { title: "Dashboard", pending: "Awaiting approval", today: "Today's bookings", upcoming: "Next 7 days", open: "Open" },
  login: { title: "Admin login", email: "E-mail", password: "Password", submit: "Log in", error: "Wrong e-mail or password.", rate: "Too many attempts. Try again in 15 minutes." },
};

export type AdminLocale = "hu" | "de" | "en";
function merge(extra: Partial2<AdminDict>): AdminDict {
  const out = structuredClone(hu) as Record<string, Record<string, string>>;
  for (const [k, v] of Object.entries(extra)) Object.assign(out[k], v);
  return out as unknown as AdminDict;
}
const dicts: Record<AdminLocale, AdminDict> = { hu, de: merge(de), en: merge(en) };

/** Az admin nyelve: alapértelmezetten magyar; a nem lefordított feliratok magyarul jelennek meg. */
export async function adminDict() {
  const l = (await cookies()).get("admin_lang")?.value as AdminLocale | undefined;
  const locale: AdminLocale = l && l in dicts ? l : "hu";
  return { a: dicts[locale], locale };
}
