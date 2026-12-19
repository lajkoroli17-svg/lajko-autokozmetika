import "server-only";
import { mkdir, readFile, writeFile, unlink } from "node:fs/promises";
import path from "node:path";
import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";

/** S3-kompatibilis tároló (pl. Cloudflare R2), ha be van állítva; különben helyi mappa (fejlesztéshez). */
const s3 = process.env.S3_BUCKET ? new S3Client({
  region: process.env.S3_REGION ?? "auto", endpoint: process.env.S3_ENDPOINT,
  credentials: { accessKeyId: process.env.S3_ACCESS_KEY_ID ?? "", secretAccessKey: process.env.S3_SECRET_ACCESS_KEY ?? "" },
}) : null;
const dir = process.env.STORAGE_DIR ?? path.join(process.cwd(), "storage");

export async function putObject(key: string, body: Buffer, contentType: string) {
  if (s3) { await s3.send(new PutObjectCommand({ Bucket: process.env.S3_BUCKET, Key: key, Body: body, ContentType: contentType })); return; }
  const p = path.join(dir, key); await mkdir(path.dirname(p), { recursive: true }); await writeFile(p, body);
}
export async function getObject(key: string): Promise<Buffer | null> {
  try {
    if (s3) { const r = await s3.send(new GetObjectCommand({ Bucket: process.env.S3_BUCKET, Key: key })); return Buffer.from(await r.Body!.transformToByteArray()); }
    return await readFile(path.join(dir, key));
  } catch { return null; }
}
export async function deleteObject(key: string) {
  try { if (s3) await s3.send(new DeleteObjectCommand({ Bucket: process.env.S3_BUCKET, Key: key })); else await unlink(path.join(dir, key)); } catch {}
}
export const storageMode = () => (s3 ? "s3" : "local");
