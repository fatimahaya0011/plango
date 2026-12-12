import { useMemo } from 'react';
import { useData } from './useData';
import { getDrivingDistance } from '../services/routingService';

/**
 * Resolve driving distance and compute PKR trip expense breakdown from rates.json.
 */
export function useEstimate({
  departureCity,
  destination,
  days,
  travelers,
  budgetStyle,
  rates,
  isValid,
}) {
  const canRoute = Boolean(
    isValid &&
      departureCity &&
      destination &&
      typeof departureCity.lat === 'number' &&
      typeof departureCity.lng === 'number'
  );

  const {
    data: routeData,
    loading,
    error,
    refetch,
  } = useData(
    () => getDrivingDistance(departureCity, destination),
    [
      departureCity?.name,
      departureCity?.lat,
      departureCity?.lng,
      destination?.id,
    ],
    { enabled: canRoute }
  );

  const breakdown = useMemo(() => {
    if (!canRoute || !routeData || !rates || !rates[budgetStyle]) {
      return null;
    }

    const tier = rates[budgetStyle];
    const distanceKm = routeData.distanceKm;
    const roomsNeeded = Math.ceil(travelers / 2);

    const transport = Math.round(distanceKm * tier.transportPerKm * 2 * travelers);
    const accommodation = Math.round(tier.stayPerNight * days * roomsNeeded);
    const food = Math.round(tier.foodPerDay * days * travelers);
    const total = transport + accommodation + food;

    return {
      transport,
      accommodation,
      food,
      total,
      roomsNeeded,
      perTraveler: Math.round(total / travelers),
      tierRates: tier,
    };
  }, [canRoute, routeData, rates, budgetStyle, days, travelers]);

  return {
    distanceKm: routeData?.distanceKm ?? null,
    durationHours: routeData?.durationHours ?? null,
    distanceSource: routeData?.source ?? null,
    breakdown,
    loading: canRoute ? loading : false,
    error: canRoute ? error : null,
    isEstimate: true,
    refetch,
  };
}
