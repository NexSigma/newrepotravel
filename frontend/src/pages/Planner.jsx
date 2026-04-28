import { useEffect, useMemo, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { format } from "date-fns";
import { Calendar as CalendarIcon, ArrowRight, ArrowLeft, Compass } from "lucide-react";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { toast } from "sonner";
import { suggestDestinations, generatePlan, searchFlights, savePlan } from "@/lib/api";

const FOOD_OPTIONS = [
  "Vegetarian", "Vegan", "Halal", "Kosher", "Gluten-free",
  "Street food", "Fine dining", "Local specialties", "Seafood", "Spicy",
];

export default function Planner() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [destination, setDestination] = useState("");
  const [origin, setOrigin] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [range, setRange] = useState({ from: undefined, to: undefined });
  const [foods, setFoods] = useState([]);
  const [travelers, setTravelers] = useState(2);
  const [loading, setLoading] = useState(false);
  const [loadingMsg, setLoadingMsg] = useState("");

  useEffect(() => {
    let active = true;
    const t = setTimeout(async () => {
      try {
        const data = await suggestDestinations(destination);
        if (active) setSuggestions(data);
      } catch (_) {}
    }, 200);
    return () => { active = false; clearTimeout(t); };
  }, [destination]);

  const canStep1 = destination.trim().length > 1;
  const canStep2 = !!range?.from && !!range?.to;
  const dateLabel = useMemo(() => {
    if (range?.from && range?.to) return `${format(range.from, "MMM d")} → ${format(range.to, "MMM d, yyyy")}`;
    if (range?.from) return `${format(range.from, "MMM d, yyyy")} → …`;
    return "Pick your dates";
  }, [range]);

  const toggleFood = (f) => {
    setFoods((cur) => cur.includes(f) ? cur.filter((x) => x !== f) : [...cur, f]);
  };

  const onSubmit = async () => {
    if (!canStep1 || !canStep2) return;
    setLoading(true);
    try {
      setLoadingMsg("Writing your day-by-day journal…");
      const plan = await generatePlan({
        destination,
        origin_city: origin || undefined,
        start_date: format(range.from, "yyyy-MM-dd"),
        end_date: format(range.to, "yyyy-MM-dd"),
        food_preferences: foods,
        travelers,
      });

      setLoadingMsg("Looking up flight options…");
      let flights = [];
      try {
        flights = await searchFlights({
          origin: origin || "Your city",
          destination,
          depart_date: format(range.from, "yyyy-MM-dd"),
          return_date: format(range.to, "yyyy-MM-dd"),
          travelers,
        });
      } catch (e) { /* non-blocking */ }

      const payload = {
        destination,
        origin: origin || "Your city",
        start_date: format(range.from, "yyyy-MM-dd"),
        end_date: format(range.to, "yyyy-MM-dd"),
        food_preferences: foods,
        travelers,
        plan,
        flights,
      };

      // Persist to DB so the trip gets a shareable URL.
      let saved;
      try {
        saved = await savePlan(payload);
      } catch (e) {
        // Non-blocking: still allow viewing via sessionStorage if save fails.
        saved = null;
      }
      sessionStorage.setItem("travelPlan", JSON.stringify(payload));
      if (saved?.id) navigate(`/results/${saved.id}`);
      else navigate("/results");
    } catch (e) {
      toast.error(e?.response?.data?.detail || "Couldn't generate plan. Check your GROQ_API_KEY in /app/backend/.env");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen relative">
      <header className="px-6 md:px-12 lg:px-24 py-6 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2" data-testid="link-home">
          <Compass className="w-5 h-5 text-[var(--tp-primary)]" strokeWidth={1.5} />
          <span className="font-mono-label">AI · TRAVEL PLANNER</span>
        </Link>
        <p className="font-mono-label text-[var(--tp-text-soft)]" data-testid="step-indicator">
          STEP {step} / 3
        </p>
      </header>

      <div className="tp-divider mx-6 md:mx-12 lg:mx-24" />

      <main className="px-6 md:px-12 lg:px-24 py-16 md:py-20 max-w-5xl">
        {step === 1 && (
          <section className="tp-fade-up" data-testid="step-1">
            <p className="font-mono-label text-[var(--tp-text-soft)] mb-6">CHAPTER 01 — DESTINATION</p>
            <h1 className="font-display text-5xl sm:text-6xl lg:text-7xl leading-none mb-12">
              Where to,
              <br />
              <em className="text-[var(--tp-primary)] not-italic">traveler?</em>
            </h1>

            <label className="font-mono-label text-[var(--tp-text-soft)] block mb-2">DESTINATION</label>
            <input
              className="tp-input text-2xl md:text-3xl font-display"
              placeholder="e.g. Kyoto, Japan"
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              data-testid="input-destination"
            />

            <div className="mt-10">
              <p className="font-mono-label text-[var(--tp-text-soft)] mb-4">SUGGESTIONS</p>
              <div className="flex flex-wrap gap-3">
                {suggestions.map((s) => (
                  <button
                    key={s.name}
                    onClick={() => setDestination(s.name)}
                    className={`px-4 py-2 border text-sm transition ${
                      destination === s.name
                        ? "bg-[var(--tp-text)] text-[var(--tp-bg)] border-[var(--tp-text)]"
                        : "border-[var(--tp-border)] hover:border-[var(--tp-text)]"
                    }`}
                    data-testid={`suggestion-${s.name}`}
                  >
                    <span className="font-display text-base">{s.name}</span>
                    <span className="font-mono-label ml-2 opacity-60">{s.tag}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-8">
              <div>
                <label className="font-mono-label text-[var(--tp-text-soft)] block mb-2">ORIGIN CITY (OPTIONAL)</label>
                <input
                  className="tp-input"
                  placeholder="e.g. New York"
                  value={origin}
                  onChange={(e) => setOrigin(e.target.value)}
                  data-testid="input-origin"
                />
              </div>
              <div>
                <label className="font-mono-label text-[var(--tp-text-soft)] block mb-2">TRAVELERS</label>
                <input
                  type="number" min={1} max={20}
                  className="tp-input"
                  value={travelers}
                  onChange={(e) => setTravelers(Math.max(1, +e.target.value || 1))}
                  data-testid="input-travelers"
                />
              </div>
            </div>

            <div className="mt-16 flex justify-end">
              <button className="tp-btn" disabled={!canStep1} onClick={() => setStep(2)} data-testid="btn-next-1">
                Continue <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </section>
        )}

        {step === 2 && (
          <section className="tp-fade-up" data-testid="step-2">
            <p className="font-mono-label text-[var(--tp-text-soft)] mb-6">CHAPTER 02 — DATES</p>
            <h1 className="font-display text-5xl sm:text-6xl lg:text-7xl leading-none mb-12">
              When does the
              <br />
              <em className="text-[var(--tp-primary)] not-italic">story</em> begin?
            </h1>

            <Popover>
              <PopoverTrigger asChild>
                <button
                  className="border border-[var(--tp-border)] px-6 py-5 flex items-center gap-4 hover:border-[var(--tp-text)] transition"
                  data-testid="btn-pick-dates"
                >
                  <CalendarIcon className="w-5 h-5 text-[var(--tp-primary)]" strokeWidth={1.4} />
                  <span className="font-display text-2xl">{dateLabel}</span>
                </button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0 border-[var(--tp-border)]" align="start">
                <Calendar
                  mode="range"
                  selected={range}
                  onSelect={setRange}
                  numberOfMonths={2}
                  data-testid="calendar-range"
                />
              </PopoverContent>
            </Popover>

            <div className="mt-16 flex justify-between">
              <button className="tp-btn tp-btn-ghost" onClick={() => setStep(1)} data-testid="btn-back-2">
                <ArrowLeft className="w-4 h-4" /> Back
              </button>
              <button className="tp-btn" disabled={!canStep2} onClick={() => setStep(3)} data-testid="btn-next-2">
                Continue <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </section>
        )}

        {step === 3 && (
          <section className="tp-fade-up" data-testid="step-3">
            <p className="font-mono-label text-[var(--tp-text-soft)] mb-6">CHAPTER 03 — TASTE</p>
            <h1 className="font-display text-5xl sm:text-6xl lg:text-7xl leading-none mb-6">
              How do you
              <br />
              <em className="text-[var(--tp-primary)] not-italic">eat</em>?
            </h1>
            <p className="text-[var(--tp-text-soft)] max-w-xl mb-10">
              Select all that apply. We&rsquo;ll match restaurants and meals to your taste.
            </p>

            <div className="grid grid-cols-2 md:grid-cols-5 gap-px bg-[var(--tp-border)] border border-[var(--tp-border)]">
              {FOOD_OPTIONS.map((f) => {
                const active = foods.includes(f);
                return (
                  <button
                    key={f}
                    onClick={() => toggleFood(f)}
                    className={`px-4 py-6 text-left transition ${
                      active ? "bg-[var(--tp-text)] text-[var(--tp-bg)]" : "bg-[var(--tp-bg)] hover:bg-[var(--tp-surface)]"
                    }`}
                    data-testid={`food-${f}`}
                  >
                    <p className="font-mono-label opacity-60">{active ? "SELECTED" : "TAP TO ADD"}</p>
                    <p className="font-display text-xl mt-2">{f}</p>
                  </button>
                );
              })}
            </div>

            <div className="mt-16 flex justify-between">
              <button className="tp-btn tp-btn-ghost" onClick={() => setStep(2)} data-testid="btn-back-3">
                <ArrowLeft className="w-4 h-4" /> Back
              </button>
              <button className="tp-btn" disabled={loading} onClick={onSubmit} data-testid="btn-generate">
                {loading ? "Writing your journal…" : "Generate my journey"} <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </section>
        )}
      </main>

      {loading && (
        <div className="fixed inset-0 z-50 bg-[var(--tp-bg)]/95 backdrop-blur flex items-center justify-center" data-testid="loading-overlay">
          <div className="text-center max-w-md px-6">
            <div className="font-mono-label text-[var(--tp-primary)] mb-6">PLEASE HOLD…</div>
            <p className="font-display text-3xl md:text-4xl leading-tight">{loadingMsg}</p>
            <div className="mt-8 h-px w-full bg-[var(--tp-border)] overflow-hidden">
              <div className="h-full bg-[var(--tp-primary)] animate-pulse w-1/2"></div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
