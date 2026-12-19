import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { getObject } from "@/lib/storage";
import { currentUser } from "@/lib/auth";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id)) return new NextResponse("Not found", { status: 404 });
  const m = await db.query.media.findFirst({ where: eq(schema.media.id, id) });
  if (!m) return new NextResponse("Not found", { status: 404 });
  if (!m.isPublic) {
    // privát kép (pl. átvételi fotó): csak jogosult admin – a vendégjogosultság a 4. szakaszban bővül
    const u = await currentUser();
    if (!u || u.role !== "admin") return new NextResponse("Not found", { status: 404 });
  }
  const body = await getObject(m.storageKey);
  if (!body) return new NextResponse("Not found", { status: 404 });
  return new NextResponse(new Uint8Array(body), { headers: {
    "Content-Type": m.mime, "Cache-Control": m.isPublic ? "public, max-age=31536000, immutable" : "private, no-store",
    "X-Content-Type-Options": "nosniff",
  } });
}
