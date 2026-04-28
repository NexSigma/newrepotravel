import { Plane } from "lucide-react";

export default function FlightCard({ flight, index }) {
  return (
    <div className="bg-[var(--tp-bg)] p-6 hover:bg-[var(--tp-surface)] transition" data-testid={`flight-${index}`}>
      <div className="flex items-start justify-between">
        <div>
          <p className="font-mono-label text-[var(--tp-text-soft)]">{flight.airline} · {flight.flight_no}</p>
          <p className="font-display text-3xl mt-2 leading-none">
            {flight.depart_time} <span className="text-[var(--tp-text-soft)]">→</span> {flight.arrive_time}
          </p>
        </div>
        <Plane className="w-5 h-5 text-[var(--tp-primary)]" strokeWidth={1.4} />
      </div>
      <div className="mt-4 flex items-center justify-between text-sm">
        <p className="text-[var(--tp-text-soft)]">
          {flight.duration} · {flight.stops === 0 ? "Non-stop" : `${flight.stops} stop`}
        </p>
        <p className="font-display text-2xl">${flight.price_usd}</p>
      </div>
      <p className="font-mono-label text-[var(--tp-text-soft)] mt-2">{flight.cabin}</p>
    </div>
  );
}
