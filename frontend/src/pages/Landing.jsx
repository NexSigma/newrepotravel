import { Link } from "react-router-dom";
import { ArrowRight, Compass, MapPin, Utensils } from "lucide-react";

export default function Landing() {
  return (
    <div className="relative min-h-screen overflow-hidden">
      {/* Header */}
      <header className="relative z-10 px-6 md:px-12 lg:px-24 py-6 flex items-center justify-between">
        <div className="flex items-center gap-2" data-testid="brand-mark">
          <Compass className="w-5 h-5 text-[var(--tp-primary)]" strokeWidth={1.5} />
          <span className="font-mono-label">AI · TRAVEL PLANNER</span>
        </div>
        <nav className="hidden md:flex items-center gap-8 font-mono-label">
          <a href="#how" className="hover:text-[var(--tp-primary)]">How it works</a>
          <a href="#destinations" className="hover:text-[var(--tp-primary)]">Destinations</a>
        </nav>
      </header>

      {/* Hero */}
      <section className="relative px-6 md:px-12 lg:px-24 pt-12 pb-24 md:pb-32">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-end">
          <div className="lg:col-span-7 tp-fade-up">
            <p className="font-mono-label text-[var(--tp-text-soft)] mb-6" data-testid="hero-eyebrow">
              EST. 2026 — ISSUE NO. 01
            </p>
            <h1 className="font-display text-5xl sm:text-7xl lg:text-[8rem] leading-[0.92] font-medium">
              Plan a trip
              <br />
              that <em className="text-[var(--tp-primary)] not-italic">reads</em>
              <br />
              like a journal.
            </h1>
            <p className="mt-8 max-w-xl text-lg text-[var(--tp-text-soft)] leading-relaxed">
              Pick a destination, a few dates, and the food you actually love.
              We&rsquo;ll write you a day-by-day itinerary worth bookmarking — flights,
              must-visit places, lunch, dinner and the small reasons each one matters.
            </p>
            <div className="mt-10 flex flex-wrap items-center gap-4">
              <Link to="/plan" className="tp-btn" data-testid="cta-start-planning">
                Start planning <ArrowRight className="w-4 h-4" />
              </Link>
              <a href="#how" className="tp-btn tp-btn-ghost" data-testid="cta-how-it-works">
                How it works
              </a>
            </div>
          </div>

          <div className="lg:col-span-5 tp-fade-up" style={{ animationDelay: "0.15s" }}>
            <div className="relative">
              <img
                src="https://images.pexels.com/photos/31692570/pexels-photo-31692570.jpeg"
                alt="Snowy mountains, Tromsø"
                className="w-full h-[420px] md:h-[560px] object-cover"
                data-testid="hero-image"
              />
              <div className="absolute -bottom-6 -left-6 bg-[var(--tp-bg)] border border-[var(--tp-border)] px-5 py-4 hidden md:block">
                <p className="font-mono-label text-[var(--tp-text-soft)]">CHAPTER 01</p>
                <p className="font-display text-2xl">Tromsø, in winter</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="tp-divider mx-6 md:mx-12 lg:mx-24" />

      {/* How it works */}
      <section id="how" className="px-6 md:px-12 lg:px-24 py-20 md:py-28">
        <p className="font-mono-label text-[var(--tp-text-soft)] mb-6">— THE METHOD</p>
        <h2 className="font-display text-4xl sm:text-5xl lg:text-6xl max-w-3xl">
          Three small choices. One thoughtful plan.
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-px bg-[var(--tp-border)] mt-16 border border-[var(--tp-border)]">
          {[
            { i: "01", icon: MapPin, title: "Pick a place", body: "Type any city or pick from our hand-curated suggestions." },
            { i: "02", icon: Compass, title: "Choose your days", body: "A simple calendar — we'll size the itinerary to fit." },
            { i: "03", icon: Utensils, title: "Set your taste", body: "Vegetarian, street food, fine dining — we'll match restaurants." },
          ].map(({ i, icon: Icon, title, body }) => (
            <div key={i} className="bg-[var(--tp-bg)] p-10" data-testid={`how-step-${i}`}>
              <p className="font-mono-label text-[var(--tp-primary)]">STEP {i}</p>
              <Icon className="w-7 h-7 my-6 text-[var(--tp-secondary)]" strokeWidth={1.4} />
              <h3 className="font-display text-2xl mb-3">{title}</h3>
              <p className="text-[var(--tp-text-soft)]">{body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Destinations preview */}
      <section id="destinations" className="px-6 md:px-12 lg:px-24 pb-24">
        <div className="flex items-end justify-between mb-10">
          <div>
            <p className="font-mono-label text-[var(--tp-text-soft)] mb-4">— DESTINATIONS</p>
            <h2 className="font-display text-4xl sm:text-5xl">Where shall we go?</h2>
          </div>
          <Link to="/plan" className="hidden md:inline-flex tp-btn-ghost tp-btn" data-testid="cta-explore">
            Explore <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          <div className="md:col-span-7">
            <img
              src="https://images.pexels.com/photos/33100918/pexels-photo-33100918.jpeg"
              alt="Vienna street"
              className="w-full h-[380px] object-cover"
            />
            <p className="font-mono-label text-[var(--tp-text-soft)] mt-3">VIENNA · AUSTRIA</p>
            <p className="font-display text-2xl">Coffeehouse afternoons.</p>
          </div>
          <div className="md:col-span-5 grid grid-cols-1 gap-6">
            <div>
              <img
                src="https://images.pexels.com/photos/18382278/pexels-photo-18382278.png"
                alt="Kyiv cobblestone"
                className="w-full h-[180px] object-cover"
              />
              <p className="font-mono-label text-[var(--tp-text-soft)] mt-3">KYIV · UKRAINE</p>
            </div>
            <div>
              <img
                src="https://images.unsplash.com/photo-1611110128271-bfb86aae0dc2"
                alt="House in Lisbon"
                className="w-full h-[180px] object-cover"
              />
              <p className="font-mono-label text-[var(--tp-text-soft)] mt-3">LISBON · PORTUGAL</p>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-[var(--tp-border)] px-6 md:px-12 lg:px-24 py-10 flex flex-col md:flex-row justify-between gap-4">
        <p className="font-mono-label text-[var(--tp-text-soft)]">© AI TRAVEL PLANNER — 2026</p>
        <p className="font-mono-label text-[var(--tp-text-soft)]">CRAFTED WITH AI · MAPS · UNSPLASH</p>
      </footer>
    </div>
  );
}
