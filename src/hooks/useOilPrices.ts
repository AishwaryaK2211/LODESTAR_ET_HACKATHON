import { useQuery } from '@tanstack/react-query';
import apiClient from '../lib/apiClient';

export const useOilPrices = () => {
  return useQuery({
    queryKey: ['oilPrices'],
    queryFn: async () => {
      const response = await apiClient.get('/prices');
      return response.data;
    },
    refetchInterval: 15 * 60 * 1000,
    staleTime: 10 * 60 * 1000,
  });
};
