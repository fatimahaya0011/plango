import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Calendar,
  Cloud,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSnow,
  CloudSun,
  Droplets,
  ExternalLink,
  MapPin,
  RefreshCw,
  Sun,
  Wind,
} from 'lucide-react';

function WeatherIcon({ kind, className = 'h-5 w-5' }) {
  switch (kind) {
    case 'sun':
      return <Sun className={className} aria-hidden="true" />;
    case 'cloud-sun':
      return <CloudSun className={className} aria-hidden="true" />;
    case 'rain':
      return <CloudRain className={className} aria-hidden="true" />;
    case 'snow':
      return <CloudSnow className={className} aria-hidden="true" />;
    case 'storm':
      return <CloudLightning className={className} aria-hidden="true" />;
    case 'fog':
      return <CloudFog className={className} aria-hidden="true" />;
    default:
      return <Cloud className={className} aria-hidden="true" />;
  }
}

function formatShortDay(dateStr) {
  const date = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(date.getTime())) return dateStr;
  return date.toLocaleDateString('en-US', { weekday: 'short', day: 'numeric' });
}

export default function WeatherPanel({
  destination,
  wikiSummary,
  wikiLoading,
  weatherState,
  activeTheme,
}) {
  const { weather, loading: weatherLoading, error: weatherError, refetch } = weatherState;

  const resolvedImg = wikiSummary?.imageUrl || destination?.image;
  const [imgSrc, setImgSrc] = useState(resolvedImg);

  useEffect(() => {
    setImgSrc(wikiSummary?.imageUrl || destination?.image || '');
  }, [wikiSummary?.imageUrl, destination?.image]);

  if (!destination) return null;

  return (
    <motion.section
      id="destination-brief"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      aria-labelledby="destination-brief-heading"
      className="theme-surface scroll-mt-20 rounded-md p-6 sm:p-7"
    >
      <div
        className="mb-6 flex flex-wrap items-end justify-between gap-3 border-b pb-4"
        style={{ borderColor: 'var(--theme-border)' }}
      >
        <div>
          <p
            className="text-[11px] font-semibold uppercase tracking-[0.14em]"
            style={{ color: 'var(--theme-primary)' }}
          >
            03 / Destination Brief &amp; Forecast
          </p>
          <h2
            id="destination-brief-heading"
            className="mt-1 font-display text-xl font-bold"
            style={{ color: 'var(--theme-heading)' }}
          >
            {destination.name}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span
            className="inline-flex items-center gap-1 rounded-full border px-3 py-1 font-semibold"
            style={{
              backgroundColor: 'var(--theme-accent-soft)',
              borderColor: 'var(--theme-border)',
              color: 'var(--theme-accent-text)',
            }}
          >
            <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
            {destination.region}
          </span>
          <span
            className="inline-flex items-center gap-1 rounded-full border px-3 py-1 font-semibold"
            style={{
              backgroundColor: 'var(--theme-surface-muted)',
              borderColor: 'var(--theme-border)',
              color: 'var(--theme-heading)',
            }}
          >
            <Calendar
              className="h-3.5 w-3.5"
              style={{ color: 'var(--theme-secondary)' }}
              aria-hidden="true"
            />
            Best: {destination.bestSeason}
          </span>
        </div>
      </div>

      <div className="grid gap-7 lg:grid-cols-12">
        {/* Destination Visual + Wikipedia Summary */}
        <div className="flex flex-col gap-4 lg:col-span-6">
          <div
            className="relative h-56 overflow-hidden rounded-xl border sm:h-64"
            style={{
              borderColor: 'var(--theme-border)',
              backgroundColor: 'var(--theme-surface-muted)',
            }}
          >
            <img
              src={imgSrc}
              alt={`${destination.name}, ${destination.region}`}
              onError={() => {
                if (imgSrc !== destination.image) {
                  setImgSrc(destination.image);
                }
              }}
              className="h-full w-full object-cover"
            />
          </div>

          <div className="space-y-3">
            {wikiLoading ? (
              <div className="space-y-2" aria-busy="true" aria-label="Loading destination summary">
                <div className="h-4 w-full animate-pulse rounded bg-slate-100" />
                <div className="h-4 w-5/6 animate-pulse rounded bg-slate-100" />
                <div className="h-4 w-2/3 animate-pulse rounded bg-slate-100" />
              </div>
            ) : (
              <>
                <p className="text-sm leading-relaxed" style={{ color: 'var(--theme-body)' }}>
                  {wikiSummary?.extract || destination.description}
                </p>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex flex-wrap gap-1.5">
                    {destination.tags?.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-md border px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider"
                        style={{
                          backgroundColor: 'var(--theme-surface-muted)',
                          borderColor: 'var(--theme-border)',
                          color: 'var(--theme-muted)',
                        }}
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                  {wikiSummary?.wikiUrl && (
                    <a
                      href={wikiSummary.wikiUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold hover:underline focus:outline-none focus-visible:ring-2"
                      style={{ color: 'var(--theme-primary)' }}
                    >
                      Wikipedia summary
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  )}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Weather Panel */}
        <div
          className="flex flex-col justify-between rounded-xl border p-5 lg:col-span-6"
          style={{
            backgroundColor: 'var(--theme-surface-muted)',
            borderColor: 'var(--theme-border)',
          }}
        >
          <div>
            <div className="flex items-center justify-between gap-2">
              <h3
                className="font-display text-sm font-bold uppercase tracking-wider"
                style={{ color: 'var(--theme-heading)' }}
              >
                5-Day Weather Outlook
              </h3>
              {weather?.source && (
                <span
                  className="rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider"
                  style={{
                    backgroundColor: 'var(--theme-surface)',
                    borderColor: 'var(--theme-border)',
                    color: 'var(--theme-muted)',
                  }}
                >
                  {weather.source === 'cache' ? 'Cached' : 'Open-Meteo Live'}
                </span>
              )}
            </div>

            {weatherLoading ? (
              <div className="mt-4 space-y-3" aria-busy="true" aria-label="Loading weather forecast">
                <div className="h-24 animate-pulse rounded-xl bg-slate-200/70" />
                <div className="grid grid-cols-5 gap-2">
                  {[...Array(5)].map((_, idx) => (
                    <div key={idx} className="h-24 animate-pulse rounded-xl bg-slate-200/70" />
                  ))}
                </div>
              </div>
            ) : weatherError ? (
              <div
                role="alert"
                className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"
              >
                <p className="font-semibold">Live weather data unavailable</p>
                <p className="mt-1 text-xs text-amber-800">{weatherError}</p>
                <p className="mt-2 text-xs text-slate-700">
                  Recommended travel window: <strong>{destination.bestSeason}</strong>.
                </p>
                <button
                  type="button"
                  onClick={refetch}
                  className="theme-btn-primary mt-3 inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold focus:outline-none focus-visible:ring-2"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  Retry Weather
                </button>
              </div>
            ) : weather ? (
              <>
                <div
                  className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-xl border p-4 shadow-sm"
                  style={{
                    backgroundColor: 'var(--theme-surface)',
                    borderColor: 'var(--theme-border)',
                  }}
                >
                  <div className="flex items-center gap-3.5">
                    <span
                      className="flex h-12 w-12 items-center justify-center rounded-xl border"
                      style={{
                        backgroundColor: 'var(--theme-accent-soft)',
                        borderColor: 'var(--theme-border)',
                        color: 'var(--theme-primary)',
                      }}
                    >
                      <WeatherIcon kind={weather.current.condition.kind} className="h-6 w-6" />
                    </span>
                    <div>
                      <p
                        className="font-display text-3xl font-bold tabular-nums"
                        style={{ color: 'var(--theme-heading)' }}
                      >
                        {weather.current.temperature}°C
                      </p>
                      <p className="text-xs font-medium" style={{ color: 'var(--theme-body)' }}>
                        {weather.current.condition.label} · Feels {weather.current.feelsLike}°C
                      </p>
                    </div>
                  </div>

                  <div
                    className="flex gap-4 text-xs font-semibold tabular-nums"
                    style={{ color: 'var(--theme-body)' }}
                  >
                    <div className="flex items-center gap-1.5">
                      <Droplets
                        className="h-4 w-4"
                        style={{ color: 'var(--theme-secondary)' }}
                        aria-hidden="true"
                      />
                      <span>{weather.current.humidity}%</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Wind
                        className="h-4 w-4"
                        style={{ color: 'var(--theme-primary)' }}
                        aria-hidden="true"
                      />
                      <span>{weather.current.windSpeed} km/h</span>
                    </div>
                  </div>
                </div>

                {/* 5-day forecast grid */}
                <div
                  className="mt-3 grid grid-cols-2 divide-y overflow-hidden rounded-xl border sm:grid-cols-5 sm:divide-x sm:divide-y-0"
                  style={{
                    backgroundColor: 'var(--theme-surface)',
                    borderColor: 'var(--theme-border)',
                  }}
                >
                  {weather.forecast.map((day) => (
                    <div
                      key={day.date}
                      className="flex flex-col items-center justify-between p-3 text-center"
                      style={{ borderColor: 'var(--theme-border)' }}
                    >
                      <span
                        className="text-[11px] font-semibold"
                        style={{ color: 'var(--theme-muted)' }}
                      >
                        {formatShortDay(day.date)}
                      </span>
                      <span className="my-2.5" style={{ color: 'var(--theme-primary)' }}>
                        <WeatherIcon kind={day.condition.kind} className="h-5 w-5" />
                      </span>
                      <span
                        className="text-xs font-bold tabular-nums"
                        style={{ color: 'var(--theme-heading)' }}
                      >
                        {day.maxTemp}°{' '}
                        <span className="font-normal opacity-55">/ {day.minTemp}°</span>
                      </span>
                      <span
                        className="mt-1 text-[10px] font-medium tabular-nums"
                        style={{ color: 'var(--theme-secondary)' }}
                      >
                        {day.precipChance}% rain
                      </span>
                    </div>
                  ))}
                </div>
              </>
            ) : null}
          </div>

        </div>
      </div>
    </motion.section>
  );
}
