/**
 * Static JSON data loader with in-memory caching and structural validation.
 * Loads files via fetch("/data/<file>.json") at runtime.
 */

const memoryCache = new Map();
const inFlightRequests = new Map();

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function validateDestinations(data) {
  if (!Array.isArray(data) || data.length === 0) {
    throw new Error('Malformed destinations.json: expected a non-empty array of destinations.');
  }
  for (const item of data) {
    if (
      !isPlainObject(item) ||
      typeof item.id !== 'string' ||
      typeof item.name !== 'string' ||
      !isPlainObject(item.coordinates) ||
      typeof item.coordinates.lat !== 'number' ||
      typeof item.coordinates.lng !== 'number'
    ) {
      throw new Error('Malformed destinations.json: destination entries must include id, name, and numeric coordinates.');
    }
  }
  const baseUrl = import.meta.env.BASE_URL || '/';
  return data.map((item) => ({
    ...item,
    image:
      typeof item.image === 'string'
        ? `${baseUrl}${item.image.replace(/^\/+/, '')}`
        : item.image,
  }));
}

function validateCities(data) {
  if (!Array.isArray(data) || data.length === 0) {
    throw new Error('Malformed cities.json: expected a non-empty array of departure cities.');
  }
  for (const city of data) {
    if (
      !isPlainObject(city) ||
      typeof city.name !== 'string' ||
      typeof city.lat !== 'number' ||
      typeof city.lng !== 'number'
    ) {
      throw new Error('Malformed cities.json: each city must include name, lat, and lng.');
    }
  }
  return data;
}

function validateRates(data) {
  if (!isPlainObject(data)) {
    throw new Error('Malformed rates.json: expected an object keyed by budget tier.');
  }
  const requiredTiers = ['economy', 'midRange', 'luxury'];
  const requiredFields = ['transportPerKm', 'stayPerNight', 'foodPerDay'];

  for (const tier of requiredTiers) {
    if (!isPlainObject(data[tier])) {
      throw new Error(`Malformed rates.json: missing "${tier}" tier.`);
    }
    for (const field of requiredFields) {
      if (typeof data[tier][field] !== 'number' || data[tier][field] < 0) {
        throw new Error(`Malformed rates.json: "${tier}.${field}" must be a non-negative number.`);
      }
    }
  }
  return data;
}

function validateDistances(data) {
  if (!isPlainObject(data)) {
    throw new Error('Malformed distances.json: expected an object mapping cities to destination distances.');
  }
  return data;
}

async function fetchStaticJson(fileName, validator) {
  if (memoryCache.has(fileName)) {
    return memoryCache.get(fileName);
  }

  if (inFlightRequests.has(fileName)) {
    return inFlightRequests.get(fileName);
  }

  const requestPromise = (async () => {
    let response;
    const dataUrl = `${import.meta.env.BASE_URL || '/'}data/${fileName}`;
    try {
      response = await fetch(dataUrl);
    } catch (networkErr) {
      throw new Error(`Failed to fetch ${dataUrl}: ${networkErr.message || 'network error'}.`);
    }

    if (!response.ok) {
      throw new Error(`Missing or unreadable /data/${fileName} (HTTP ${response.status}).`);
    }

    let parsed;
    try {
      parsed = await response.json();
    } catch {
      throw new Error(`Malformed JSON in /data/${fileName}: unable to parse response.`);
    }

    const validated = validator(parsed);
    memoryCache.set(fileName, validated);
    return validated;
  })();

  inFlightRequests.set(fileName, requestPromise);

  try {
    return await requestPromise;
  } finally {
    inFlightRequests.delete(fileName);
  }
}

export function getDestinations() {
  return fetchStaticJson('destinations.json', validateDestinations);
}

export function getCities() {
  return fetchStaticJson('cities.json', validateCities);
}

export function getRates() {
  return fetchStaticJson('rates.json', validateRates);
}

export function getDistances() {
  return fetchStaticJson('distances.json', validateDistances);
}
