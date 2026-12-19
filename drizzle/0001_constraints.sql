-- Két foglalás soha nem fedheti egymást (egyszerre 1 autó). Az adatbázis maga tiltja,
-- akkor is, ha két vendég egyszerre kattint.
CREATE EXTENSION IF NOT EXISTS btree_gist;
--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_no_overlap"
  EXCLUDE USING gist (tstzrange("start_at", "block_end_at", '[)') WITH &&)
  WHERE ("status" IN ('pending', 'confirmed', 'in_progress'));
--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_status_chk"
  CHECK ("status" IN ('pending','confirmed','in_progress','completed','rejected','cancelled','no_show'));
--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_time_chk" CHECK ("end_at" > "start_at" AND "block_end_at" >= "end_at");
--> statement-breakpoint
ALTER TABLE "services" ADD CONSTRAINT "services_price_type_chk" CHECK ("price_type" IN ('fixed','per_unit','quote'));
--> statement-breakpoint
-- Fizetési zár: a rendszerben nincs fizetési modul. Ha valaki mégis megpróbálna ilyet felvenni,
-- az adatbázis elutasítja.
ALTER TABLE "modules" ADD CONSTRAINT "modules_no_payment_chk" CHECK ("key" !~* '(payment|fizetes|card|kartya|stripe|paypal|barion|simplepay)');
