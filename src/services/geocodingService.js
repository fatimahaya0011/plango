import { fetchJsonWithTimeout, readSessionCache, writeSessionCache } from './cacheUtils';

const GEOCODE_ENDPOINT = 'https://geocoding-api.open-meteo.com/v1/search';

/**
 * Look up Pakistani cities not present in cities.json via Open-Meteo Geocoding API.
 */
export async function searchPakistaniCities(query) {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];

  const cacheKey = `geocode:pk:${trimmed.toLowerCase()}`;
  const cached = readSessionCache(cacheKey);
  if (cached) {
    return cached;
  }

  const params = new URLSearchParams({
    name: trimmed,
    count: '6',
    language: 'en',
    format: 'json',
    countryCode: 'PK',
  });

  try {
    const payload = await fetchJsonWithTimeout(`${GEOCODE_ENDPOINT}?${params.toString()}`);
    const results = Array.isArray(payload?.results) ? payload.results : [];

    const normalized = results
      .filter((item) => item.country_code === 'PK' || !item.country_code)
      .map((item) => ({
        name: item.name,
        admin1: item.admin1 || '',
        lat: item.latitude,
        lng: item.longitude,
        source: 'geocoding-api',
      }));

    if (normalized.length === 0) {
      throw new Error(`City "${trimmed}" was not found in Pakistan.`);
    }

    writeSessionCache(cacheKey, normalized, 60 * 60 * 1000);
    return normalized;
  } catch (err) {
    const stale = readSessionCache(cacheKey, { allowExpired: true });
    if (stale) return stale;
    throw err;
  }
}
