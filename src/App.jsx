import { useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import HeroSection from './components/HeroSection';
import TripForm from './components/TripForm';
import EstimatePanel from './components/EstimatePanel';
import WeatherPanel from './components/WeatherPanel';
import DestinationGallery from './components/DestinationGallery';
import { useData } from './hooks/useData';
import { useWeather } from './hooks/useWeather';
import { useEstimate } from './hooks/useEstimate';
import { getCities, getDestinations, getRates } from './services/dataService';
import { getDestinationSummary } from './services/imageService';
import { getDestinationTheme, getThemeCssVars } from './themes/destinationThemes';

function AppSkeleton() {
  return (
    <div className="min-h-screen bg-[#F6F8F7]" aria-busy="true" aria-label="Loading PlanGo data">
      <div className="h-72 animate-pulse border-b border-slate-200 bg-white" />
      <main className="mx-auto max-w-6xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="h-96 animate-pulse rounded-md border border-slate-200 bg-white lg:col-span-6" />
          <div className="h-96 animate-pulse rounded-md border border-slate-200 bg-white lg:col-span-6" />
        </div>
        <div className="h-72 animate-pulse rounded-md border border-slate-200 bg-white" />
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[...Array(6)].map((_, idx) => (
            <div
              key={idx}
              className="h-72 animate-pulse rounded-md border border-slate-200 bg-white"
            />
          ))}
        </div>
      </main>
    </div>
  );
}

function parsePositiveInt(rawValue) {
  const trimmed = String(rawValue).trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const num = Number.parseInt(trimmed, 10);
  return num >= 1 ? num : null;
}

function isSamePlace(city, destination) {
  if (!city || !destination) return false;
  const normalizedCity = city.name.trim().toLowerCase();
  const normalizedDest = destination.name.trim().toLowerCase();
  if (normalizedCity === normalizedDest) return true;

  const latDiff = Math.abs(Number(city.lat) - Number(destination.coordinates.lat));
  const lngDiff = Math.abs(Number(city.lng) - Number(destination.coordinates.lng));
  return latDiff < 0.05 && lngDiff < 0.05;
}

export default function App() {
  const plannerRef = useRef(null);
  const galleryRef = useRef(null);

  const {
    data: appData,
    loading: bootLoading,
    error: bootError,
    refetch: reloadBootData,
  } = useData(async () => {
    const [destinations, cities, rates] = await Promise.all([
      getDestinations(),
      getCities(),
      getRates(),
    ]);
    return { destinations, cities, rates };
  }, []);

  const [departureCity, setDepartureCity] = useState(null);
  const [selectedDestinationId, setSelectedDestinationId] = useState('');
  const [daysInput, setDaysInput] = useState('4');
  const [travelersInput, setTravelersInput] = useState('2');
  const [budgetStyle, setBudgetStyle] = useState('midRange');

  useEffect(() => {
    if (!appData) return;
    if (!departureCity && appData.cities.length > 0) {
      setDepartureCity({ ...appData.cities[0], source: 'cities.json' });
    }
    if (!selectedDestinationId && appData.destinations.length > 0) {
      setSelectedDestinationId(appData.destinations[0].id);
    }
  }, [appData, departureCity, selectedDestinationId]);

  const selectedDestination = useMemo(() => {
    if (!appData?.destinations?.length) return null;
    return (
      appData.destinations.find((d) => d.id === selectedDestinationId) || appData.destinations[0]
    );
  }, [appData, selectedDestinationId]);

  const activeTheme = useMemo(
    () => getDestinationTheme(selectedDestination?.id),
    [selectedDestination?.id]
  );

  const themeVars = useMemo(() => getThemeCssVars(activeTheme), [activeTheme]);

  const parsedDays = parsePositiveInt(daysInput);
  const parsedTravelers = parsePositiveInt(travelersInput);

  const validationErrors = useMemo(() => {
    const errors = {};
    if (!parsedDays) {
      errors.days = 'Enter a positive whole number of days (1 or more).';
    }
    if (!parsedTravelers) {
      errors.travelers = 'Enter a positive whole number of travelers (1 or more).';
    }
    if (!departureCity) {
      errors.route = 'Please select a departure city from the list.';
    } else if (selectedDestination && isSamePlace(departureCity, selectedDestination)) {
      errors.route = `Departure city (${departureCity.name}) and destination (${selectedDestination.name}) must differ.`;
    }
    return errors;
  }, [parsedDays, parsedTravelers, departureCity, selectedDestination]);

  const isFormValid = Object.keys(validationErrors).length === 0;

  const { data: wikiSummary, loading: wikiLoading } = useData(
    () => getDestinationSummary(selectedDestination),
    [selectedDestination?.id],
    { enabled: Boolean(selectedDestination) }
  );

  const weatherState = useWeather(selectedDestination);

  const estimate = useEstimate({
    departureCity,
    destination: selectedDestination,
    days: parsedDays || 1,
    travelers: parsedTravelers || 1,
    budgetStyle,
    rates: appData?.rates,
    isValid: isFormValid,
  });

  const scrollToPlanner = () => {
    plannerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const scrollToGallery = () => {
    galleryRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSelectGalleryDestination = (destination) => {
    setSelectedDestinationId(destination.id);
    scrollToPlanner();
  };

  if (bootLoading) {
    return <AppSkeleton />;
  }

  if (bootError || !appData) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F6F8F7] px-4">
        <div
          role="alert"
          className="max-w-md rounded-2xl border border-rose-200 bg-white p-7 text-center shadow-sm"
        >
          <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-rose-50 text-rose-700">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </span>
          <h1 className="mt-4 font-display text-lg font-bold text-slate-900">
            Unable to Load PlanGo Data
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            {bootError || 'Required static JSON files could not be loaded.'}
          </p>
          <button
            type="button"
            onClick={reloadBootData}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Retry Loading
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      style={{
        ...themeVars,
        backgroundColor: 'var(--theme-page-bg)',
        color: 'var(--theme-heading)',
      }}
      className="min-h-screen transition-colors duration-300"
    >
      <a href="#planner" className="skip-link">
        Skip to trip planner
      </a>
      <HeroSection
        destinationCount={appData.destinations.length}
        cityCount={appData.cities.length}
        selectedDestination={selectedDestination}
        wikiSummary={wikiSummary}
        activeTheme={activeTheme}
        onStartPlanning={scrollToPlanner}
        onExplore={scrollToGallery}
      />

      <main className="mx-auto max-w-6xl space-y-10 px-4 py-10 sm:px-6 lg:px-8">
        <section
          id="planner"
          ref={plannerRef}
          aria-label="Trip planner and expense estimator"
          className="scroll-mt-20 grid gap-6 lg:grid-cols-12"
        >
          <div className="lg:col-span-6">
            <TripForm
              cities={appData.cities}
              destinations={appData.destinations}
              rates={appData.rates}
              departureCity={departureCity}
              onDepartureCityChange={setDepartureCity}
              selectedDestinationId={selectedDestination?.id || ''}
              onDestinationChange={setSelectedDestinationId}
              daysInput={daysInput}
              onDaysChange={setDaysInput}
              travelersInput={travelersInput}
              onTravelersChange={setTravelersInput}
              budgetStyle={budgetStyle}
              onBudgetStyleChange={setBudgetStyle}
              validationErrors={validationErrors}
            />
          </div>

          <div className="lg:col-span-6">
            <EstimatePanel
              departureCity={departureCity}
              destination={selectedDestination}
              days={parsedDays || 1}
              travelers={parsedTravelers || 1}
              budgetStyle={budgetStyle}
              estimate={estimate}
              hasValidationError={!isFormValid}
            />
          </div>
        </section>

        <WeatherPanel
          destination={selectedDestination}
          wikiSummary={wikiSummary}
          wikiLoading={wikiLoading}
          weatherState={weatherState}
          activeTheme={activeTheme}
        />

        <div ref={galleryRef}>
          <DestinationGallery
            destinations={appData.destinations}
            selectedDestinationId={selectedDestination?.id || ''}
            onSelectDestination={handleSelectGalleryDestination}
          />
        </div>
      </main>

      <footer
        className="border-t py-6 text-center text-xs transition-colors duration-300"
        style={{
          backgroundColor: 'var(--theme-surface)',
          borderColor: 'var(--theme-border)',
          color: 'var(--theme-muted)',
        }}
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          PlanGo · Domestic Pakistan Travel Estimator · Weather by Open-Meteo · Routing by
          OSRM/OpenRouteService · Summaries by Wikipedia
        </div>
      </footer>
    </div>
  );
}
