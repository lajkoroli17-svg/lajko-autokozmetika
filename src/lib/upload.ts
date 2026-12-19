import "server-only";
import { randomUUID } from "node:crypto";
import sharp from "sharp";
import { db, schema } from "@/db";
import { putObject } from "./storage";

const MAX = 12 * 1024 * 1024;
/** Képfeltöltés: valódi képformátum ellenőrzése, átméretezés, metaadatok (pl. GPS) eltávolítása, WebP. */
export async function saveImage(file: File, opts: { isPublic: boolean; maxWidth?: number }) {
  if (!file || file.size === 0) throw new Error("Nincs fájl.");
  if (file.size > MAX) throw new Error("A kép legfeljebb 12 MB lehet.");
  const input = Buffer.from(await file.arrayBuffer());
  const meta = await sharp(input).metadata().catch(() => null);
  if (!meta || !["jpeg", "png", "webp", "heif", "avif", "gif"].includes(meta.format ?? "")) throw new Error("Csak JPG, PNG, WebP, HEIC vagy AVIF kép tölthető fel.");
  const out = await sharp(input).rotate().resize({ width: opts.maxWidth ?? 1920, withoutEnlargement: true }).webp({ quality: 82 }).toBuffer();
  const key = `${opts.isPublic ? "public" : "private"}/${new Date().toISOString().slice(0, 7)}/${randomUUID()}.webp`;
  await putObject(key, out, "image/webp");
  const [m] = await db.insert(schema.media).values({ storageKey: key, mime: "image/webp", size: out.length, isPublic: opts.isPublic }).returning();
  return m;
}
