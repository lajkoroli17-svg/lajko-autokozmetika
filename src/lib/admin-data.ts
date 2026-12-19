import "server-only";
import { and, asc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { pick } from "./i18n";
export async function bookableServices() {
  const rows = await db.select({ s: schema.services }).from(schema.services)
    .innerJoin(schema.serviceCategories, eq(schema.serviceCategories.id, schema.services.categoryId))
    .where(and(eq(schema.services.active, true), eq(schema.services.bookable, true), eq(schema.serviceCategories.module, "cosmetics")))
    .orderBy(asc(schema.serviceCategories.sort), asc(schema.services.sort));
  return rows.map(({ s }) => ({ id: s.id, name: pick(s.name, "hu"), priceType: s.priceType, durationMin: s.durationMin }));
}
