import { fetchJsonWithTimeout, readSessionCache, writeSessionCache } from './cacheUtils';

const WEATHER_ENDPOINT = 'https://api.open-meteo.com/v1/forecast';

const WMO_WEATHER_MAP = {
  0: { label: 'Clear sky', kind: 'sun' },
  1: { label: 'Mainly clear', kind: 'sun' },
  2: { label: 'Partly cloudy', kind: 'cloud-sun' },
  3: { label: 'Overcast', kind: 'cloud' },
  45: { label: 'Foggy', kind: 'fog' },
  48: { label: 'Depositing rime fog', kind: 'fog' },
  51: { label: 'Light drizzle', kind: 'rain' },
  53: { label: 'Moderate drizzle', kind: 'rain' },
  55: { label: 'Dense drizzle', kind: 'rain' },
  61: { label: 'Slight rain', kind: 'rain' },
  63: { label: 'Moderate rain', kind: 'rain' },
  65: { label: 'Heavy rain', kind: 'rain' },
  71: { label: 'Slight snow', kind: 'snow' },
  73: { label: 'Moderate snow', kind: 'snow' },
  75: { label: 'Heavy snow', kind: 'snow' },
  77: { label: 'Snow grains', kind: 'snow' },
  80: { label: 'Rain showers', kind: 'rain' },
  81: { label: 'Moderate showers', kind: 'rain' },
  82: { label: 'Violent showers', kind: 'rain' },
  85: { label: 'Snow showers', kind: 'snow' },
  86: { label: 'Heavy snow showers', kind: 'snow' },
  95: { label: 'Thunderstorm', kind: 'storm' },
  96: { label: 'Thunderstorm & hail', kind: 'storm' },
  99: { label: 'Severe thunderstorm', kind: 'storm' },
};

export function describeWeatherCode(code) {
  return WMO_WEATHER_MAP[code] || { label: 'Variable conditions', kind: 'cloud' };
}

/**
 * Fetch current weather and 5-day forecast from Open-Meteo for a destination.
 * Uses sessionStorage cache with stale fallback when offline.
 */
export async function getDestinationWeather(destination) {
  if (!destination?.coordinates) {
    throw new Error('Destination coordinates are missing.');
  }

  const { lat, lng } = destination.coordinates;
  const cacheKey = `weather:${destination.id}:${lat.toFixed(2)},${lng.toFixed(2)}`;
  const cached = readSessionCache(cacheKey);
  if (cached) {
    return { ...cached, source: 'cache' };
  }

  const params = new URLSearchParams({
    latitude: String(lat),
    longitude: String(lng),
    current: 'temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max',
    timezone: 'Asia/Karachi',
    forecast_days: '5',
  });

  try {
    const raw = await fetchJsonWithTimeout(`${WEATHER_ENDPOINT}?${params.toString()}`);

    if (!raw?.current || !raw?.daily?.time) {
      throw new Error('Unexpected response format from Open-Meteo.');
    }

    const currentCondition = describeWeatherCode(raw.current.weather_code);
    const forecast = raw.daily.time.map((dateStr, idx) => ({
      date: dateStr,
      maxTemp: Math.round(raw.daily.temperature_2m_max?.[idx] ?? 0),
      minTemp: Math.round(raw.daily.temperature_2m_min?.[idx] ?? 0),
      precipChance: raw.daily.precipitation_probability_max?.[idx] ?? 0,
      condition: describeWeatherCode(raw.daily.weather_code?.[idx]),
    }));

    const formatted = {
      current: {
        temperature: Math.round(raw.current.temperature_2m),
        feelsLike: Math.round(raw.current.apparent_temperature),
        humidity: raw.current.relative_humidity_2m,
        windSpeed: Math.round(raw.current.wind_speed_10m),
        condition: currentCondition,
      },
      forecast,
      fetchedAt: new Date().toISOString(),
      source: 'live',
    };

    writeSessionCache(cacheKey, formatted, 30 * 60 * 1000);
    return formatted;
  } catch (err) {
    const stale = readSessionCache(cacheKey, { allowExpired: true });
    if (stale) {
      return { ...stale, source: 'cache' };
    }
    throw new Error(`Weather data unavailable (${err.message || 'network failure'}).`);
  }
}
