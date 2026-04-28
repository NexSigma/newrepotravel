import { useEffect, useState } from "react";
import { Sun, Coffee, Sunset, Utensils, Lightbulb } from "lucide-react";
import { placeImage } from "@/lib/api";

export default function ItineraryDay({ day, index, destination }) {
  const [img, setImg] = useState(null);
  const heroQuery = day?.morning?.place || day?.afternoon?.place || destination;

  useEffect(() => {
    let active = true;
    placeImage(heroQuery).then((u) => active && setImg(u)).catch(() => {});
    return () => { active = false; };
  }, [heroQuery]);

  const Slot = ({ icon: Icon, label, item }) => (
    <div className="flex gap-4">
      <div className="pt-1">
        <Icon className="w-5 h-5 text-[var(--tp-primary)]" strokeWidth={1.4} />
      </div>
      <div className="flex-1">
        <p className="font-mono-label text-[var(--tp-text-soft)] mb-1">{label}</p>
        <p className="font-display text-xl mb-1 leading-tight">{item?.place || "—"}</p>
        {item?.cuisine && <p className="font-mono-label text-[var(--tp-secondary)] mb-1">{item.cuisine}</p>}
        {item?.what && <p className="text-sm text-[var(--tp-text-soft)] mb-1">{item.what}</p>}
        {item?.why && <p className="text-sm leading-relaxed">{item.why}</p>}
      </div>
    </div>
  );

  return (
    <article className="grid grid-cols-1 lg:grid-cols-12 gap-8" data-testid={`day-${day.day}`}>
      <div className="lg:col-span-4">
        <p className="font-mono-label text-[var(--tp-primary)] mb-3">DAY {String(day.day).padStart(2, "0")}</p>
        <h3 className="font-display text-4xl leading-none mb-6">{day.title || `Chapter ${day.day}`}</h3>
        {img && (
          <img
            src={img}
            alt={day.title || `day ${day.day}`}
            className="w-full h-64 object-cover"
            data-testid={`day-image-${day.day}`}
          />
        )}
      </div>
      <div className="lg:col-span-8 grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-8 border-l border-[var(--tp-border)] pl-8">
        <Slot icon={Sun} label="MORNING" item={day.morning} />
        <Slot icon={Coffee} label="LUNCH" item={day.lunch} />
        <Slot icon={Sunset} label="AFTERNOON" item={day.afternoon} />
        <Slot icon={Utensils} label="DINNER" item={day.dinner} />
        {day.tip && (
          <div className="md:col-span-2 flex gap-4 pt-4 border-t border-[var(--tp-border)]">
            <Lightbulb className="w-5 h-5 text-[var(--tp-secondary)] flex-none mt-1" strokeWidth={1.4} />
            <p className="italic text-[var(--tp-secondary)]">{day.tip}</p>
          </div>
        )}
      </div>
    </article>
  );
}
