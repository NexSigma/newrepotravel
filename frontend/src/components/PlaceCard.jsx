import { useEffect, useState } from "react";
import { placeImage } from "@/lib/api";

export default function PlaceCard({ place, index }) {
  const [img, setImg] = useState(null);

  useEffect(() => {
    let active = true;
    placeImage(place.name).then((url) => {
      if (active) setImg(url);
    }).catch(() => {});
    return () => { active = false; };
  }, [place.name]);

  const mapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place.name)}`;

  return (
    <a
      href={mapUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="tp-card block group"
      style={{ animationDelay: `${index * 60}ms` }}
      data-testid={`place-card-${index}`}
    >
      <div className="aspect-[4/3] overflow-hidden bg-[var(--tp-surface)]">
        {img && (
          <img
            src={img}
            alt={place.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
          />
        )}
      </div>
      <div className="p-5">
        <p className="font-mono-label text-[var(--tp-text-soft)] mb-2">
          {place.category || "PLACE"} · 0{index + 1}
        </p>
        <h3 className="font-display text-2xl mb-3 leading-tight">{place.name}</h3>
        <p className="text-sm text-[var(--tp-text-soft)] leading-relaxed">{place.must_visit_reason}</p>
      </div>
    </a>
  );
}
