import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Calendar, Compass, MapPin } from 'lucide-react';

export default function HeroSection({
  destinationCount,
  cityCount,
  selectedDestination,
  wikiSummary,
  activeTheme,
  onStartPlanning,
  onExplore,
}) {
  const heroImage = wikiSummary?.imageUrl || selectedDestination?.image || '';
  const [imgSrc, setImgSrc] = useState(heroImage);

  useEffect(() => {
    setImgSrc(wikiSummary?.imageUrl || selectedDestination?.image || '');
  }, [wikiSummary?.imageUrl, selectedDestination?.image]);

  return (
    <header className="relative overflow-hidden bg-slate-950 text-white">
      {/* Full-Bleed Scenic Background */}
      {imgSrc && (
        <img
          src={imgSrc}
          alt={`${selectedDestination?.name || 'Pakistan'} landscape`}
          onError={() => {
            if (selectedDestination?.image && imgSrc !== selectedDestination.image) {
              setImgSrc(selectedDestination.image);
            }
          }}
          className="absolute inset-0 h-full w-full object-cover transition-opacity duration-700"
        />
      )}

      {/* Atmospheric Dark Scrim + Subtle Theme Tint */}
      <div
        aria-hidden="true"
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(180deg, rgba(10,18,28,0.52) 0%, rgba(10,18,28,0.38) 45%, rgba(10,18,28,0.82) 100%)',
        }}
      />

      {/* Minimal Top Navigation */}
      <nav
        aria-label="Primary"
        className="relative z-20 mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-5 sm:px-6 lg:px-8"
      >
        <div className="flex items-center gap-2.5">
          <span
            className="flex h-8 w-8 items-center justify-center rounded-lg text-white shadow-sm"
            style={{ backgroundColor: 'var(--theme-primary)' }}
          >
            <Compass className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="font-display text-base font-bold tracking-wider uppercase text-white">
            PlanGo
          </span>
        </div>

        <div className="ml-auto flex items-center gap-1 text-sm font-medium text-white/90 sm:gap-4">
          <a href="#planner" className="flex min-h-[44px] items-center px-2 transition hover:text-white">
            Estimator
          </a>
          <a href="#destination-brief" className="hidden min-h-[44px] items-center px-2 transition hover:text-white sm:flex">
            Weather
          </a>
          <a href="#destinations" className="flex min-h-[44px] items-center px-2 transition hover:text-white">
            Destinations
          </a>
        </div>
      </nav>

      {/* Hero Editorial Content */}
      <div className="relative z-10 mx-auto max-w-6xl px-4 pb-10 pt-8 sm:px-6 sm:pb-12 sm:pt-14 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-12 lg:items-end">
          <motion.div
            key={selectedDestination?.id || 'hero'}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="lg:col-span-9"
          >
            <h1 className="font-display text-4xl font-bold leading-[1.1] tracking-tight text-white sm:text-5xl lg:text-6xl">
              {selectedDestination
                ? `Your local guide to ${selectedDestination.name}`
                : 'Your local guide across Pakistan'}
            </h1>

            <p className="mt-4 max-w-xl text-base leading-relaxed text-white/85 sm:text-lg">
              {selectedDestination?.description ||
                'From northern valleys to coastal highways, estimate PKR travel budgets and check live weather forecasts.'}
            </p>

            <dl className="mt-7 flex flex-wrap gap-x-7 gap-y-3 text-sm text-white/85">
              <div>
                <dt className="text-xs text-white/60">Destinations</dt>
                <dd className="mt-1 font-semibold tabular-nums text-white">{destinationCount}</dd>
              </div>
              <div>
                <dt className="text-xs text-white/60">Origin cities</dt>
                <dd className="mt-1 font-semibold tabular-nums text-white">{cityCount}+</dd>
              </div>
              <div>
                <dt className="text-xs text-white/60">Best season</dt>
                <dd className="mt-1 font-semibold text-white">
                  {selectedDestination?.bestSeason || 'Year-round'}
                </dd>
              </div>
            </dl>
          </motion.div>
        </div>

        <div className="mt-8 grid grid-cols-1 items-center gap-px overflow-hidden rounded-xl border border-white/20 bg-white/10 backdrop-blur-md sm:grid-cols-2 lg:grid-cols-4">
          <div className="px-4 py-3 text-left">
            <p className="text-[11px] font-medium text-white/70">Destination</p>
            <p className="mt-0.5 flex items-center gap-1.5 text-sm font-semibold text-white">
              <MapPin className="h-3.5 w-3.5 text-white/80" aria-hidden="true" />
              {selectedDestination?.name || 'Select'}
            </p>
          </div>

          <div className="px-4 py-3 text-left sm:border-l sm:border-white/15">
            <p className="text-[11px] font-medium text-white/70">Region</p>
            <p className="mt-0.5 text-sm font-semibold text-white">
              {selectedDestination?.region || 'Pakistan'}
            </p>
          </div>

          <div className="px-4 py-3 text-left sm:border-l sm:border-white/15">
            <p className="text-[11px] font-medium text-white/70">Best Season</p>
            <p className="mt-0.5 flex items-center gap-1.5 text-sm font-semibold text-white">
              <Calendar className="h-3.5 w-3.5 text-white/80" aria-hidden="true" />
              {selectedDestination?.bestSeason || 'Flexible'}
            </p>
          </div>

          <div className="p-2 sm:col-span-2 lg:col-span-1">
            <button
              type="button"
              onClick={onStartPlanning}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-bold text-slate-950 shadow-sm transition hover:bg-white/90 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              Estimate Trip
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
