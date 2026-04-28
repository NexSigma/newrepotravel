import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Compass, Plane, MapPin, Sun, Sunset, Coffee, Utensils, Sparkles, ArrowLeft, Share2, Check } from "lucide-react";
import { toast } from "sonner";
import MapView from "@/components/MapView";
import PlaceCard from "@/components/PlaceCard";
import FlightCard from "@/components/FlightCard";
import ItineraryDay from "@/components/ItineraryDay";
import { getPlan } from "@/lib/api";

export default function Results() {
  const navigate = useNavigate();
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      if (id) {
        try {
          const fetched = await getPlan(id);
          if (active) setData(fetched);
          return;
        } catch (e) {
          toast.error("Trip not found.");
          navigate("/plan", { replace: true });
          return;
        }
      }
      const raw = sessionStorage.getItem("travelPlan");
      if (!raw) {
        navigate("/plan", { replace: true });
        return;
      }
      if (active) setData(JSON.parse(raw));
    })();
    return () => { active = false; };
  }, [id, navigate]);

  const onShare = async () => {
    if (!id) {
      toast.error("This plan hasn't been saved yet.");
      return;
    }
    const url = `${window.location.origin}/results/${id}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast.success("Share link copied");
      setTimeout(() => setCopied(false), 2000);
    } catch (e) {
      toast.error("Couldn't copy. URL: " + url);
    }
  };

  if (!data) return null;

  const { plan, flights = [], destination, origin, start_date, end_date, travelers, food_preferences = [] } = data;
  const places = plan?.places || [];
  const itinerary = plan?.itinerary || [];

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="px-6 md:px-12 lg:px-24 py-6 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2" data-testid="link-home">
          <Compass className="w-5 h-5 text-[var(--tp-primary)]" strokeWidth={1.5} />
          <span className="font-mono-label">AI · TRAVEL PLANNER</span>
        </Link>
        <div className="flex items-center gap-3">
          {id && (
            <button onClick={onShare} className="tp-btn tp-btn-ghost" data-testid="btn-share">
              {copied ? <><Check className="w-4 h-4" /> Copied</> : <><Share2 className="w-4 h-4" /> Share</>}
            </button>
          )}
          <Link to="/plan" className="tp-btn tp-btn-ghost" data-testid="link-replan">
            <ArrowLeft className="w-4 h-4" /> New plan
          </Link>
        </div>
      </header>

      {/* Cover */}
      <section className="px-6 md:px-12 lg:px-24 pt-8 pb-16 md:pb-24">
        <p className="font-mono-label text-[var(--tp-text-soft)] mb-6" data-testid="cover-eyebrow">
          ISSUE NO. 01 — A {itinerary.length}-DAY JOURNAL
        </p>
        <h1 className="font-display text-5xl sm:text-7xl lg:text-[7rem] leading-[0.9]" data-testid="cover-destination">
          {destination}.
        </h1>
        <p className="mt-8 max-w-2xl text-lg text-[var(--tp-text-soft)] leading-relaxed" data-testid="cover-summary">
          {plan?.summary}
        </p>

        <div className="mt-10 grid grid-cols-2 md:grid-cols-4 gap-px bg-[var(--tp-border)] border border-[var(--tp-border)]">
          <Stat label="From" value={origin || "—"} />
          <Stat label="Dates" value={`${start_date} → ${end_date}`} />
          <Stat label="Travelers" value={travelers} />
          <Stat label="Taste" value={food_preferences.length ? food_preferences.join(", ") : "Open to all"} />
        </div>

        {plan?.best_time_note && (
          <p className="mt-8 italic text-[var(--tp-secondary)] flex items-center gap-2" data-testid="best-time">
            <Sparkles className="w-4 h-4" /> {plan.best_time_note}
          </p>
        )}
      </section>

      <div className="tp-divider mx-6 md:mx-12 lg:mx-24" />

      {/* Flights */}
      <section className="px-6 md:px-12 lg:px-24 py-16 md:py-20">
        <div className="flex items-end justify-between mb-10">
          <div>
            <p className="font-mono-label text-[var(--tp-text-soft)] mb-3">— FLIGHTS</p>
            <h2 className="font-display text-4xl sm:text-5xl">Getting there.</h2>
          </div>
          <Plane className="w-10 h-10 text-[var(--tp-primary)] hidden md:block" strokeWidth={1.2} />
        </div>
        {flights.length === 0 ? (
          <p className="text-[var(--tp-text-soft)]" data-testid="no-flights">No flights available right now.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-px bg-[var(--tp-border)] border border-[var(--tp-border)]">
            {flights.map((f, i) => <FlightCard key={i} flight={f} index={i} />)}
          </div>
        )}
      </section>

      <div className="tp-divider mx-6 md:mx-12 lg:mx-24" />

      {/* Places + Map */}
      <section className="px-6 md:px-12 lg:px-24 py-16 md:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-7">
            <p className="font-mono-label text-[var(--tp-text-soft)] mb-3">— PLACES TO VISIT</p>
            <h2 className="font-display text-4xl sm:text-5xl mb-10">Must-see, by us.</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6" data-testid="places-grid">
              {places.map((p, i) => <PlaceCard key={i} place={p} index={i} />)}
            </div>
          </div>
          <div className="lg:col-span-5">
            <p className="font-mono-label text-[var(--tp-text-soft)] mb-3">— THE MAP</p>
            <h2 className="font-display text-4xl sm:text-5xl mb-10 flex items-center gap-3">
              <MapPin className="w-8 h-8 text-[var(--tp-primary)]" strokeWidth={1.4} /> Lay of the land.
            </h2>
            <MapView places={places} destination={destination} />
          </div>
        </div>
      </section>

      <div className="tp-divider mx-6 md:mx-12 lg:mx-24" />

      {/* Itinerary */}
      <section className="px-6 md:px-12 lg:px-24 py-16 md:py-24">
        <p className="font-mono-label text-[var(--tp-text-soft)] mb-3">— DAY BY DAY</p>
        <h2 className="font-display text-4xl sm:text-5xl mb-12">The full journal.</h2>

        <div className="space-y-16">
          {itinerary.map((day, i) => (
            <ItineraryDay key={i} day={day} index={i} destination={destination} />
          ))}
        </div>
      </section>

      {/* Tips */}
      {plan?.tips?.length > 0 && (
        <>
          <div className="tp-divider mx-6 md:mx-12 lg:mx-24" />
          <section className="px-6 md:px-12 lg:px-24 py-16 md:py-20">
            <p className="font-mono-label text-[var(--tp-text-soft)] mb-3">— LOCAL TIPS</p>
            <h2 className="font-display text-4xl sm:text-5xl mb-10">A few small things.</h2>
            <ol className="space-y-4 max-w-2xl">
              {plan.tips.map((t, i) => (
                <li key={i} className="flex gap-4" data-testid={`tip-${i}`}>
                  <span className="font-mono-label text-[var(--tp-primary)] pt-1">0{i + 1}</span>
                  <span className="text-lg leading-relaxed">{t}</span>
                </li>
              ))}
            </ol>
          </section>
        </>
      )}

      <footer className="border-t border-[var(--tp-border)] px-6 md:px-12 lg:px-24 py-10 flex flex-col md:flex-row justify-between gap-4">
        <p className="font-mono-label text-[var(--tp-text-soft)]">© AI TRAVEL PLANNER · END OF ISSUE</p>
        <p className="font-mono-label text-[var(--tp-text-soft)]">CRAFTED WITH AI · MAPS · UNSPLASH</p>
      </footer>
    </div>
  );
}

function Stat({ label, value }) {
  return (
    <div className="bg-[var(--tp-bg)] p-6">
      <p className="font-mono-label text-[var(--tp-text-soft)] mb-2">{label}</p>
      <p className="font-display text-lg leading-tight" data-testid={`stat-${label.toLowerCase()}`}>{value}</p>
    </div>
  );
}

// Re-export icons used internally just so tree-shaking is clean
export { Sun, Sunset, Coffee, Utensils };
