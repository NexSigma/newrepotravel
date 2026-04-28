// Embedded map. Uses Google Maps if REACT_APP_GOOGLE_MAPS_KEY is set,
// otherwise falls back to OpenStreetMap embed (free, no key).
export default function MapView({ places = [], destination }) {
  const gmKey = process.env.REACT_APP_GOOGLE_MAPS_KEY || "";
  const center = places.find((p) => p.lat && p.lng) || null;

  if (gmKey) {
    const q = encodeURIComponent(destination);
    return (
      <iframe
        title="map"
        src={`https://www.google.com/maps/embed/v1/search?key=${gmKey}&q=${q}`}
        className="w-full h-[600px] border border-[var(--tp-border)] grayscale-[15%]"
        loading="lazy"
        data-testid="map-google"
      />
    );
  }

  // OpenStreetMap fallback
  let bbox;
  if (center) {
    const { lat, lng } = center;
    bbox = `${lng - 0.05},${lat - 0.05},${lng + 0.05},${lat + 0.05}`;
  } else {
    bbox = "-0.2,51.45,0.0,51.55"; // London-ish default
  }
  const marker = center ? `&marker=${center.lat},${center.lng}` : "";
  const src = `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik${marker}`;

  return (
    <div className="relative">
      <iframe
        title="map"
        src={src}
        className="w-full h-[600px] border border-[var(--tp-border)]"
        loading="lazy"
        data-testid="map-osm"
      />
      {places.length > 0 && (
        <div className="mt-4 max-h-48 overflow-auto border border-[var(--tp-border)]">
          {places.map((p, i) => (
            <a
              key={i}
              href={`https://www.openstreetmap.org/search?query=${encodeURIComponent(p.name + ", " + destination)}`}
              target="_blank" rel="noopener noreferrer"
              className="flex items-center justify-between px-4 py-3 border-b border-[var(--tp-border)] last:border-b-0 hover:bg-[var(--tp-surface)]"
              data-testid={`map-list-${i}`}
            >
              <span className="font-display text-base">{p.name}</span>
              <span className="font-mono-label text-[var(--tp-primary)]">DIRECTIONS →</span>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
