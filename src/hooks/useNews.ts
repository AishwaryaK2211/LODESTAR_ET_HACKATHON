import { useQuery } from '@tanstack/react-query';
import { fetchNews, fetchGdeltEvents } from '../services/news/newsService';

export const useNews = () => {
  return useQuery({
    queryKey: ['news'],
    queryFn: fetchNews,
    refetchInterval: 5 * 60 * 1000, // Refetch every 5 minutes
    staleTime: 4 * 60 * 1000,
  });
};

export const useGdelt = () => {
  return useQuery({
    queryKey: ['gdelt'],
    queryFn: fetchGdeltEvents,
    refetchInterval: 5 * 60 * 1000,
    staleTime: 4 * 60 * 1000,
  });
};
