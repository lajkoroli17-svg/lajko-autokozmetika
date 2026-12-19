import { NextResponse, type NextRequest } from "next/server";
import { currentUser } from "@/lib/auth";
import { availableSlots } from "@/lib/availability";
import { fmtTime } from "@/lib/slots";
export const dynamic = "force-dynamic";
export async function GET(req: NextRequest) {
  const u = await currentUser();
  if (!u || u.role !== "admin") return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const sp = req.nextUrl.searchParams;
  const date = sp.get("date") ?? "", duration = Number(sp.get("duration")), exclude = Number(sp.get("exclude")) || undefined;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !(duration > 0 && duration <= 1440)) return NextResponse.json({ error: "invalid" }, { status: 400 });
  const slots = await availableSlots(date, duration, { excludeBookingId: exclude, ignoreLead: true });
  return NextResponse.json({ slots: slots.map((s) => ({ label: fmtTime(s.start), end: fmtTime(s.end) })) });
}
