"use client";
import { useState } from "react";
import { bookingStatusAction } from "@/app/admin/actions";
/** Állapotváltó gombok: minden gomb saját űrlap, így a választott állapot mindig biztosan elküldődik. */
export default function StatusButtons({ id, options }: { id: number; options: { to: string; label: string; kind: "gold" | "outline" | "ghost"; confirm?: string }[] }) {
  const [note, setNote] = useState("");
  return (
    <>
      <div className="field"><label htmlFor="note">Megjegyzés a vendégnek / naplóba (pl. elutasítás oka)</label><textarea id="note" rows={2} className="input" maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} /></div>
      <div className="btn-row">
        {options.map((o) => (
          <form key={o.to} action={bookingStatusAction} onSubmit={(e) => { if (o.confirm && !window.confirm(o.confirm)) e.preventDefault(); }}>
            <input type="hidden" name="id" value={id} /><input type="hidden" name="to" value={o.to} /><input type="hidden" name="note" value={note} />
            <button className={`btn btn-sm btn-${o.kind}`}>{o.label}</button>
          </form>
        ))}
      </div>
    </>
  );
}
