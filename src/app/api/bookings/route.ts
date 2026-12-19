import { NextResponse, type NextRequest } from "next/server";
import { bookingBody } from "@/lib/booking-input";
import { BookingError, createBookingRequest } from "@/lib/bookings";
import { moduleOn } from "@/lib/site";
import { rateLimit } from "@/lib/rate-limit";
import { clientIp, sameOrigin } from "@/lib/request";

export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  if (!(await moduleOn("booking"))) return NextResponse.json({ error: "disabled" }, { status: 404 });
  if (!(await rateLimit(`book:${clientIp(req)}`, 5, 600))) return NextResponse.json({ error: "rate" }, { status: 429 });
  let json: unknown;
  try { json = await req.json(); } catch { return NextResponse.json({ error: "invalid" }, { status: 400 }); }
  const parsed = bookingBody.safeParse(json);
  if (!parsed.success) return NextResponse.json({ error: "invalid", fields: parsed.error.issues.map((i) => i.path.join(".")) }, { status: 400 });
  const { privacy: _p, website: _w, ...input } = parsed.data;
  try {
    const b = await createBookingRequest(input);
    return NextResponse.json({ code: b.code, status: b.status });
  } catch (e) {
    if (e instanceof BookingError) return NextResponse.json({ error: e.code }, { status: e.code === "slot_taken" ? 409 : 400 });
    console.error(e); return NextResponse.json({ error: "server" }, { status: 500 });
  }
}
