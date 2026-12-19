import "server-only";
import { cache } from "react";
import { asc, eq } from "drizzle-orm";
import { db, schema } from "@/db";

export type BusinessInfo = {
  name: string; street: string; postalCode: string; city: string; country: string;
  phone: string; phoneIntl: string; email: string | null; lat: number | null; lng: number | null;
};
export type BookingSettings = {
  slotStepMin: number; bufferMin: number; breakMode: "pause" | "avoid";
  minLeadHours: number; maxDaysAhead: number; adminNotifyEmail: string | null;
};
export type SeoSettings = { gaId: string | null; gscVerification: string | null; googleBusinessUrl: string | null };

export const defaults = {
  business: {
    name: "Lajkó Autókozmetika", street: "Bátyai út 3.", postalCode: "6300", city: "Kalocsa", country: "HU",
    phone: "06 30 484 9042", phoneIntl: "+36304849042", email: null, lat: null, lng: null,
  } as BusinessInfo,
  booking: { slotStepMin: 30, bufferMin: 30, breakMode: "pause", minLeadHours: 2, maxDaysAhead: 60, adminNotifyEmail: null } as BookingSettings,
  seo: { gaId: null, gscVerification: null, googleBusinessUrl: null } as SeoSettings,
  images: { heroId: null, references: [] } as { heroId: number | null; references: number[] },
};

export const getSetting = cache(async <K extends keyof typeof defaults>(key: K): Promise<(typeof defaults)[K]> => {
  const row = await db.query.settings.findFirst({ where: eq(schema.settings.key, key) });
  return { ...defaults[key], ...((row?.value as object) ?? {}) } as (typeof defaults)[K];
});

export const getFlag = cache(async (key: string): Promise<boolean> => {
  const row = await db.query.settings.findFirst({ where: eq(schema.settings.key, key) });
  return row?.value === true;
});

export type ModuleState = { enabled: boolean; mode: string };
export const getModules = cache(async (): Promise<Record<string, ModuleState>> => {
  const rows = await db.select().from(schema.modules).orderBy(asc(schema.modules.sort));
  return Object.fromEntries(rows.map((r) => [r.key, { enabled: r.enabled, mode: r.mode }]));
});
export async function moduleOn(key: string) { return (await getModules())[key]?.enabled === true; }

export const getContent = cache(async () => {
  const rows = await db.select().from(schema.contentBlocks);
  return Object.fromEntries(rows.map((r) => [r.key, r.value]));
});

export const getHours = cache(async () => {
  const hours = await db.select().from(schema.businessHours).orderBy(asc(schema.businessHours.weekday));
  const brk = await db.select().from(schema.breaks);
  return { hours, breaks: brk };
});

export const getSocialLinks = cache(async () => db.select().from(schema.socialLinks).orderBy(asc(schema.socialLinks.sort)));

export function siteUrl(): string {
  return (process.env.SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
}
