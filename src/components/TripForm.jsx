import { useEffect, useId, useMemo, useState } from 'react';
import { AlertCircle, Calendar, Loader2, MapPin, Search, Users } from 'lucide-react';
import { useDebounce } from '../hooks/useDebounce';
import { searchPakistaniCities } from '../services/geocodingService';

const BUDGET_META = [
  { key: 'economy', label: 'Economy', hint: 'Buses & guesthouses' },
  { key: 'midRange', label: 'Mid-Range', hint: 'Sedan & 3-star stay' },
  { key: 'luxury', label: 'Luxury', hint: '4x4 SUV & resorts' },
];

export default function TripForm({
  cities,
  destinations,
  rates,
  departureCity,
  onDepartureCityChange,
  selectedDestinationId,
  onDestinationChange,
  daysInput,
  onDaysChange,
  travelersInput,
  onTravelersChange,
  budgetStyle,
  onBudgetStyleChange,
  validationErrors,
}) {
  const [cityQuery, setCityQuery] = useState(departureCity?.name || '');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [remoteCities, setRemoteCities] = useState([]);
  const [geoLoading, setGeoLoading] = useState(false);
  const [geoError, setGeoError] = useState(null);

  const debouncedQuery = useDebounce(cityQuery, 350);
  const listboxId = useId();
  const cityInputId = useId();
  const destSelectId = useId();
  const daysId = useId();
  const travelersId = useId();

  useEffect(() => {
    if (departureCity?.name) {
      setCityQuery(departureCity.name);
    }
  }, [departureCity?.name]);

  const localMatches = useMemo(() => {
    const q = cityQuery.trim().toLowerCase();
    if (!q) return cities.map((c) => ({ ...c, source: 'cities.json' }));
    return cities
      .filter((c) => c.name.toLowerCase().includes(q))
      .map((c) => ({ ...c, source: 'cities.json' }));
  }, [cities, cityQuery]);

  useEffect(() => {
    const trimmed = debouncedQuery.trim();
    const exactLocal = cities.find((c) => c.name.toLowerCase() === trimmed.toLowerCase());

    if (!trimmed || trimmed.length < 2 || exactLocal) {
      setRemoteCities([]);
      setGeoError(null);
      setGeoLoading(false);
      return;
    }

    let cancelled = false;
    setGeoLoading(true);
    setGeoError(null);

    searchPakistaniCities(trimmed)
      .then((results) => {
        if (!cancelled) {
          setRemoteCities(results);
          setGeoLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setRemoteCities([]);
          setGeoError(err.message || 'Unable to look up city.');
          setGeoLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [debouncedQuery, cities]);

  const combinedOptions = useMemo(() => {
    const seen = new Set(localMatches.map((c) => c.name.toLowerCase()));
    const merged = [...localMatches];
    for (const remote of remoteCities) {
      const key = remote.name.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        merged.push(remote);
      }
    }
    return merged;
  }, [localMatches, remoteCities]);

  const handleSelectCity = (city) => {
    setCityQuery(city.name);
    setDropdownOpen(false);
    setActiveIndex(-1);
    setGeoError(null);
    onDepartureCityChange(city);
  };

  const handleCityKeyDown = (e) => {
    if (!dropdownOpen && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      setDropdownOpen(true);
      return;
    }
    if (!dropdownOpen) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1 < combinedOptions.length ? prev + 1 : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 >= 0 ? prev - 1 : combinedOptions.length - 1));
    } else if (e.key === 'Enter' && activeIndex >= 0 && combinedOptions[activeIndex]) {
      e.preventDefault();
      handleSelectCity(combinedOptions[activeIndex]);
    } else if (e.key === 'Escape') {
      setDropdownOpen(false);
      setActiveIndex(-1);
    }
  };

  return (
    <section
      aria-labelledby="trip-form-heading"
      className="theme-surface h-full rounded-md p-6 sm:p-7"
    >
      <div
        className="mb-6 border-b pb-4"
        style={{ borderColor: 'var(--theme-border)' }}
      >
        <p
          className="text-[11px] font-semibold uppercase tracking-[0.14em]"
          style={{ color: 'var(--theme-primary)' }}
        >
          01 / Trip Parameters
        </p>
        <h2
          id="trip-form-heading"
          className="mt-1 font-display text-xl font-bold"
          style={{ color: 'var(--theme-heading)' }}
        >
          Configure Your Trip
        </h2>
      </div>

      <form onSubmit={(e) => e.preventDefault()} noValidate className="space-y-5">
        {/* Departure City Autocomplete */}
        <div className="relative">
          <label
            htmlFor={cityInputId}
            className="mb-1.5 block text-xs font-semibold uppercase tracking-wider"
            style={{ color: 'var(--theme-muted)' }}
          >
            Departure City
          </label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2"
              style={{ color: 'var(--theme-muted)' }}
              aria-hidden="true"
            />
            <input
              id={cityInputId}
              type="text"
              role="combobox"
              aria-expanded={dropdownOpen}
              aria-controls={listboxId}
              aria-autocomplete="list"
              aria-activedescendant={
                activeIndex >= 0 ? `${listboxId}-opt-${activeIndex}` : undefined
              }
              value={cityQuery}
              onFocus={() => setDropdownOpen(true)}
              onBlur={() => {
                setTimeout(() => setDropdownOpen(false), 150);
              }}
              onChange={(e) => {
                setCityQuery(e.target.value);
                setDropdownOpen(true);
                setActiveIndex(-1);
              }}
              onKeyDown={handleCityKeyDown}
              placeholder="Search e.g. Peshawar, Islamabad, Skardu..."
              className="theme-input w-full rounded-xl py-2.5 pl-10 pr-10 text-sm placeholder-slate-400"
            />
            {geoLoading && (
              <Loader2
                className="absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin"
                style={{ color: 'var(--theme-primary)' }}
                aria-label="Searching cities"
              />
            )}
          </div>

          {departureCity && (
            <p
              className="mt-1.5 flex items-center gap-1.5 text-xs"
              style={{ color: 'var(--theme-muted)' }}
            >
              <MapPin
                className="h-3.5 w-3.5"
                style={{ color: 'var(--theme-primary)' }}
                aria-hidden="true"
              />
              <span>
                Origin:{' '}
                <strong className="font-semibold" style={{ color: 'var(--theme-heading)' }}>
                  {departureCity.name}
                </strong>
              </span>
              <span>·</span>
              <span>
                {departureCity.source === 'geocoding-api' ? 'Open-Meteo Geocoding' : 'cities.json'}
              </span>
            </p>
          )}

          {dropdownOpen && (
            <ul
              id={listboxId}
              role="listbox"
              aria-label="Departure cities in Pakistan"
              className="absolute z-20 mt-1.5 max-h-60 w-full overflow-auto rounded-xl border py-1.5 shadow-xl"
              style={{
                backgroundColor: 'var(--theme-surface)',
                borderColor: 'var(--theme-border)',
              }}
            >
              {combinedOptions.map((city, idx) => {
                const isActive = idx === activeIndex;
                return (
                  <li
                    key={`${city.name}-${city.lat}-${city.lng}`}
                    id={`${listboxId}-opt-${idx}`}
                    role="option"
                    aria-selected={departureCity?.name === city.name}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      handleSelectCity(city);
                    }}
                    className="flex cursor-pointer items-center justify-between px-3.5 py-2 text-sm transition"
                    style={{
                      backgroundColor: isActive ? 'var(--theme-accent-soft)' : 'transparent',
                      color: isActive ? 'var(--theme-accent-text)' : 'var(--theme-heading)',
                    }}
                  >
                    <span>
                      {city.name}
                      {city.admin1 ? (
                        <span className="ml-1.5 text-xs opacity-70">· {city.admin1}</span>
                      ) : null}
                    </span>
                    <span
                      className="rounded-md border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider"
                      style={{
                        backgroundColor: 'var(--theme-surface-muted)',
                        borderColor: 'var(--theme-border)',
                        color: 'var(--theme-muted)',
                      }}
                    >
                      {city.source === 'geocoding-api' ? 'Live' : 'Preset'}
                    </span>
                  </li>
                );
              })}

              {!geoLoading && combinedOptions.length === 0 && (
                <li className="px-3.5 py-2.5 text-xs" style={{ color: 'var(--theme-body)' }}>
                  {geoError || 'No matching Pakistani city found.'}
                </li>
              )}

              {geoError && combinedOptions.length > 0 && (
                <li
                  className="border-t px-3.5 py-2 text-xs text-amber-700"
                  style={{ borderColor: 'var(--theme-border)' }}
                >
                  {geoError}
                </li>
              )}
            </ul>
          )}
        </div>

        {/* Destination Select */}
        <div>
          <label
            htmlFor={destSelectId}
            className="mb-1.5 block text-xs font-semibold uppercase tracking-wider"
            style={{ color: 'var(--theme-muted)' }}
          >
            Destination
          </label>
          <select
            id={destSelectId}
            value={selectedDestinationId}
            onChange={(e) => onDestinationChange(e.target.value)}
            className="theme-input w-full rounded-xl px-3.5 py-2.5 text-sm font-medium"
          >
            {destinations.map((dest) => (
              <option key={dest.id} value={dest.id}>
                {dest.name} — {dest.region}
              </option>
            ))}
          </select>
        </div>

        {validationErrors.route && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{validationErrors.route}</span>
          </div>
        )}

        {/* Days & Travelers */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor={daysId}
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider"
              style={{ color: 'var(--theme-muted)' }}
            >
              Days
            </label>
            <div className="relative">
              <Calendar
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2"
                style={{ color: 'var(--theme-muted)' }}
                aria-hidden="true"
              />
              <input
                id={daysId}
                type="number"
                min="1"
                step="1"
                inputMode="numeric"
                value={daysInput}
                onChange={(e) => onDaysChange(e.target.value)}
                aria-invalid={Boolean(validationErrors.days)}
                className={`theme-input w-full rounded-xl py-2.5 pl-10 pr-3 text-sm tabular-nums ${
                  validationErrors.days ? 'border-rose-400' : ''
                }`}
              />
            </div>
            {validationErrors.days && (
              <p role="alert" className="mt-1 text-xs font-medium text-rose-700">
                {validationErrors.days}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor={travelersId}
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider"
              style={{ color: 'var(--theme-muted)' }}
            >
              Travelers
            </label>
            <div className="relative">
              <Users
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2"
                style={{ color: 'var(--theme-muted)' }}
                aria-hidden="true"
              />
              <input
                id={travelersId}
                type="number"
                min="1"
                step="1"
                inputMode="numeric"
                value={travelersInput}
                onChange={(e) => onTravelersChange(e.target.value)}
                aria-invalid={Boolean(validationErrors.travelers)}
                className={`theme-input w-full rounded-xl py-2.5 pl-10 pr-3 text-sm tabular-nums ${
                  validationErrors.travelers ? 'border-rose-400' : ''
                }`}
              />
            </div>
            {validationErrors.travelers && (
              <p role="alert" className="mt-1 text-xs font-medium text-rose-700">
                {validationErrors.travelers}
              </p>
            )}
          </div>
        </div>

        {/* Budget Style Selector */}
        <fieldset>
          <legend
            className="mb-2 block text-xs font-semibold uppercase tracking-wider"
            style={{ color: 'var(--theme-muted)' }}
          >
            Budget Style
          </legend>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            {BUDGET_META.map((tier) => {
              const selected = budgetStyle === tier.key;
              const tierRates = rates?.[tier.key];
              return (
                <button
                  key={tier.key}
                  type="button"
                  onClick={() => onBudgetStyleChange(tier.key)}
                  aria-pressed={selected}
                  className="flex flex-col justify-between rounded-xl border p-3.5 text-left transition-all duration-200 focus:outline-none focus-visible:ring-2"
                  style={{
                    backgroundColor: selected ? 'var(--theme-primary)' : 'var(--theme-surface-muted)',
                    borderColor: selected ? 'var(--theme-primary)' : 'var(--theme-border)',
                    color: selected ? 'var(--theme-primary-contrast)' : 'var(--theme-heading)',
                    boxShadow: selected ? '0 8px 18px -8px rgba(15, 23, 42, 0.35)' : 'none',
                  }}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-sm font-semibold">{tier.label}</span>
                      {selected && (
                        <span className="h-2 w-2 rounded-full bg-white" aria-hidden="true" />
                      )}
                    </div>
                    <p className={`mt-1 text-[11px] ${selected ? 'text-white/85' : 'opacity-75'}`}>
                      {tier.hint}
                    </p>
                  </div>
                  {tierRates && (
                    <p
                      className={`mt-2.5 border-t pt-2 text-[11px] font-semibold tabular-nums ${
                        selected ? 'border-white/20 text-white' : ''
                      }`}
                      style={
                        selected
                          ? undefined
                          : { borderColor: 'var(--theme-border)', color: 'var(--theme-primary)' }
                      }
                    >
                      PKR {tierRates.stayPerNight.toLocaleString('en-PK')}/night
                    </p>
                  )}
                </button>
              );
            })}
          </div>
        </fieldset>
      </form>
    </section>
  );
}
