import { useData } from './useData';
import { getDestinationWeather } from '../services/weatherService';

/**
 * Fetch live + cached weather conditions and forecast for the selected destination.
 */
export function useWeather(destination) {
  const { data, loading, error, refetch } = useData(
    () => getDestinationWeather(destination),
    [destination?.id],
    { enabled: Boolean(destination?.coordinates) }
  );

  return {
    weather: data,
    loading,
    error,
    source: data?.source || null,
    refetch,
  };
}
