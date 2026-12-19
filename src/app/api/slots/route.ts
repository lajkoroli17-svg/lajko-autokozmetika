import { NextResponse, type NextRequest } from "next/server";
import { availableSlots } from "@/lib/availability";
import { BookingError, priceItems } from "@/lib/bookings";
import { dateStr, itemsParam } from "@/lib/booking-input";
import { fmtTime, todayLocal } from "@/lib/slots";
import { getSetting, moduleOn } from "@/lib/site";
import { rateLimit } from "@/lib/rate-limit";
import { clientIp } from "@/lib/request";

export const dynamic = "force-dynamic";
export async function GET(req: NextRequest) {
  if (!(await moduleOn("booking"))) return NextResponse.json({ error: "disabled" }, { status: 404 });
  if (!(await rateLimit(`slots:${clientIp(req)}`, 120, 300))) return NextResponse.json({ error: "rate" }, { status: 429 });
  const sp = req.nextUrl.searchParams;
  const date = dateStr.safeParse(sp.get("date"));
  const items = itemsParam.safeParse(sp.get("items") ?? "");
  if (!date.success || !items.success) return NextResponse.json({ error: "invalid" }, { status: 400 });
  const cfg = await getSetting("booking");
  const today = todayLocal();
  const max = new Date(Date.now() + cfg.maxDaysAhead * 86400_000).toISOString().slice(0, 10);
  if (date.data < today || date.data > max) return NextResponse.json({ slots: [] });
  try {
    const priced = await priceItems(items.data);
    const slots = await availableSlots(date.data, priced.duration);
    return NextResponse.json({ duration: priced.duration, slots: slots.map((s) => ({ start: s.start.toISOString(), label: fmtTime(s.start), end: fmtTime(s.end) })) });
  } catch (e) {
    if (e instanceof BookingError) return NextResponse.json({ error: e.code }, { status: 400 });
    console.error(e); return NextResponse.json({ error: "server" }, { status: 500 });
  }
}
