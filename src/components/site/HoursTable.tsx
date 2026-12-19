import type { Locale } from "@/lib/i18n";
import { getDict } from "@/lib/dict";
import { getHours, getFlag } from "@/lib/site";

export default async function HoursTable({ locale }: { locale: Locale }) {
  const t = getDict(locale);
  const confirmed = await getFlag("hours_confirmed");
  if (!confirmed) return <p className="muted small">{t.common.hoursNotSet}</p>;
  const { hours, breaks } = await getHours();
  return (
    <table className="hours">
      <tbody>
        {hours.map((h) => {
          const b = breaks.filter((x) => x.weekday === h.weekday);
          return (
            <tr key={h.weekday}>
              <td>{t.common.weekdays[h.weekday - 1]}</td>
              <td>{h.closed || !h.open ? t.common.closed : `${h.open}–${h.close}`}{!h.closed && b.length > 0 && <span className="muted small"> ({b.map((x) => `${x.start}–${x.end}`).join(", ")} ✕)</span>}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
