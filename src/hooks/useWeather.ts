import { useQuery } from '@tanstack/react-query';
import { fetchWeather } from '../services/weather/weatherService';

export const useWeather = (lat: number, lon: number) => {
  return useQuery({
    queryKey: ['weather', lat, lon],
    queryFn: () => fetchWeather(lat, lon),
    refetchInterval: 10 * 60 * 1000, // 10 minutes
    staleTime: 5 * 60 * 1000,
    enabled: !!lat && !!lon,
  });
};
