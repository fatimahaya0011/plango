import { fetchJsonWithTimeout, readSessionCache, writeSessionCache } from './cacheUtils';
import { getDistances } from './dataService';

const OSRM_BASE = 'https://router.project-osrm.org/route/v1/driving';
const ORS_BASE = 'https://api.openrouteservice.org/v2/directions/driving-car';

function buildRouteCacheKey(fromCity, toDestination) {
  const lat1 = Number(fromCity.lat).toFixed(3);
  const lng1 = Number(fromCity.lng).toFixed(3);
  const lat2 = Number(toDestination.coordinates.lat).toFixed(3);
  const lng2 = Number(toDestination.coordinates.lng).toFixed(3);
  return `route:${lat1},${lng1}->${lat2},${lng2}`;
}

async function fetchOrsDistance(fromCity, toDestination, apiKey) {
  const params = new URLSearchParams({
    api_key: apiKey,
    start: `${fromCity.lng},${fromCity.lat}`,
    end: `${toDestination.coordinates.lng},${toDestination.coordinates.lat}`,
  });
  const data = await fetchJsonWithTimeout(`${ORS_BASE}?${params.toString()}`);
  const summary = data?.features?.[0]?.properties?.summary;
  if (!summary || typeof summary.distance !== 'number') {
    throw new Error('Invalid OpenRouteService routing response.');
  }
  return {
    distanceKm: Math.round(summary.distance / 1000),
    durationHours: Number((summary.duration / 3600).toFixed(1)),
    source: 'live-ors',
  };
}

async function fetchOsrmDistance(fromCity, toDestination) {
  const coords = `${fromCity.lng},${fromCity.lat};${toDestination.coordinates.lng},${toDestination.coordinates.lat}`;
  const data = await fetchJsonWithTimeout(`${OSRM_BASE}/${coords}?overview=false`);
  const route = data?.routes?.[0];
  if (!route || typeof route.distance !== 'number') {
    throw new Error('Invalid OSRM routing response.');
  }
  return {
    distanceKm: Math.round(route.distance / 1000),
    durationHours: Number((route.duration / 3600).toFixed(1)),
    source: 'live-osrm',
  };
}

async function lookupFallbackDistance(fromCity, toDestination) {
  const distances = await getDistances();
  const cityKey = Object.keys(distances).find(
    (key) => key.toLowerCase() === fromCity.name.trim().toLowerCase()
  );
  if (!cityKey) return null;

  const km = distances[cityKey]?.[toDestination.id];
  if (typeof km !== 'number') return null;

  return {
    distanceKm: km,
    durationHours: Number((km / 65).toFixed(1)),
    source: 'fallback-json',
  };
}

/**
 * Resolve driving distance (km) using fallback chain:
 * sessionStorage cache -> live routing API (ORS if key set, else OSRM) -> stale cache -> distances.json -> error.
 */
export async function getDrivingDistance(fromCity, toDestination) {
  if (!fromCity || !toDestination) {
    throw new Error('Both departure city and destination are required to calculate distance.');
  }

  const cacheKey = buildRouteCacheKey(fromCity, toDestination);
  const freshCache = readSessionCache(cacheKey);
  if (freshCache) {
    return { ...freshCache, source: 'cache' };
  }

  const orsKey = import.meta.env.VITE_ORS_API_KEY?.trim();

  try {
    const liveResult = orsKey
      ? await fetchOrsDistance(fromCity, toDestination, orsKey)
      : await fetchOsrmDistance(fromCity, toDestination);

    writeSessionCache(cacheKey, liveResult, 24 * 60 * 60 * 1000);
    return liveResult;
  } catch (liveErr) {
    const staleCache = readSessionCache(cacheKey, { allowExpired: true });
    if (staleCache) {
      return { ...staleCache, source: 'cache' };
    }

    try {
      const jsonFallback = await lookupFallbackDistance(fromCity, toDestination);
      if (jsonFallback) {
        return jsonFallback;
      }
    } catch {
      // distances.json missing or malformed — fall through to explicit unavailable error
    }

    throw new Error(
      `Driving distance data unavailable (${liveErr.message || 'routing service unreachable'}).`
    );
  }
}
