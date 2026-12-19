/** Csak az elkészült modulok kapcsolhatók be. Fizetési modul nem létezik és nem is hozható létre. */
export const BUILT_MODULES: readonly string[] = ["cosmetics", "booking", "reviews", "partners", "carservice"];
export const CONTENT_KEYS = ["home.heroTitle", "home.heroText", "home.introTitle", "home.introText", "home.offers", "privacy"] as const;
export const MODULE_INFO: Record<string, { name: string; desc: string; phase?: string }> = {
  cosmetics: { name: "Autókozmetika", desc: "Szolgáltatások és árak a weboldalon." },
  booking: { name: "Időpontfoglalás", desc: "Online foglalási igények, admin jóváhagyással." },
  reviews: { name: "Értékelési rendszer", desc: "Értékeléseink oldal és főoldali gomb. Beküldés és moderálás: 4. szakasz." },
  partners: { name: "Partnerek", desc: "Partnereink oldal és főoldali gomb." },
  carservice: { name: "Autószerviz", desc: "Ki / „Hamarosan” felirattal / Be. Szervizszolgáltatások az „Autószerviz” modulú kategóriákban." },
  accounts: { name: "Vendégfiókok", desc: "Regisztráció, belépés, saját autók.", phase: "3. szakasz" },
  intake_photos: { name: "Autóátvételi fotózás", desc: "Mobilos átvétel, előtte–utána fotók.", phase: "4. szakasz" },
  coupons: { name: "Kuponrendszer", desc: "Egyedi, egyszer használható kuponkódok.", phase: "5. szakasz" },
  wheel: { name: "Szerencsekerék", desc: "Szerveroldali sorsolás befejezett munka után.", phase: "5. szakasz" },
  loyalty: { name: "Hűségprogram", desc: "Pontgyűjtés, születésnapi kupon, ajánlói rendszer.", phase: "5. szakasz" },
  gift_vouchers: { name: "Ajándékutalvány", desc: "Címletek, személyes készpénzes értékesítés.", phase: "5. szakasz" },
  marketplace: { name: "Piactér", desc: "Autós termékek és hirdetések – csak az admin tölthet fel.", phase: "6. szakasz" },
  car_sales: { name: "Saját autók értékesítése", desc: "Autóhirdetések a piactéren belül.", phase: "6. szakasz" },
  sms: { name: "SMS-értesítések", desc: "Emlékeztetők SMS-ben, SMS-szolgáltató bekötése után.", phase: "SMS-szolgáltató szükséges" },
};
