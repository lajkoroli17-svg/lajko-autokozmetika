import Link from "next/link";
import { adminDict } from "@/lib/admin-i18n";
import { bookableServices } from "@/lib/admin-data";
import { todayLocal } from "@/lib/slots";
import { bookingAdminCreateAction } from "../../../actions";
import Flash from "@/components/admin/Flash";
import ServicePicker from "@/components/admin/ServicePicker";

export default async function NewBooking({ searchParams }: { searchParams: Promise<{ ok?: string; err?: string }> }) {
  const sp = await searchParams;
  const { a } = await adminDict();
  const services = await bookableServices();
  return (
    <>
      <div className="admin-top"><h1>{a.nav.newBooking}</h1><Link className="btn btn-ghost btn-sm" href="/admin/bookings">← {a.common.back}</Link></div>
      <Flash sp={sp} />
      <p className="muted">Pl. telefonos foglaláshoz. Az így rögzített foglalás azonnal megerősített; az ütközést a rendszer itt is ellenőrzi.</p>
      <form action={bookingAdminCreateAction} className="grid grid-2" style={{ gap: 20, alignItems: "start" }}>
        <div className="card"><h2 style={{ fontSize: "1.2rem" }}>Szolgáltatás és időpont</h2><ServicePicker services={services} initial={{}} defaultDate={todayLocal()} /></div>
        <div className="card">
          <h2 style={{ fontSize: "1.2rem" }}>Vendég és autó</h2>
          <div className="field"><label>Név *</label><input name="customerName" className="input" required /></div>
          <div className="form-grid">
            <div className="field"><label>Telefon *</label><input name="phone" className="input" required /></div>
            <div className="field"><label>E-mail</label><input name="email" type="email" className="input" /></div>
            <div className="field"><label>Márka *</label><input name="carBrand" className="input" required /></div>
            <div className="field"><label>Típus *</label><input name="carModel" className="input" required /></div>
            <div className="field"><label>Évjárat</label><input name="carYear" type="number" min={1950} max={2100} className="input" /></div>
            <div className="field"><label>Rendszám</label><input name="plate" className="input" /></div>
            <div className="field"><label>Értesítések nyelve</label><select name="locale" className="input"><option value="hu">Magyar</option><option value="de">Német</option><option value="en">Angol</option></select></div>
          </div>
          <div className="field"><label>Megjegyzés</label><textarea name="notes" rows={2} className="input" /></div>
          <label className="checkbox" style={{ marginBottom: 12 }}><input type="checkbox" name="notify" defaultChecked /> Visszaigazoló e-mail a vendégnek (ha van e-mail-cím)</label>
          <button className="btn btn-gold">Foglalás rögzítése</button>
        </div>
      </form>
    </>
  );
}
