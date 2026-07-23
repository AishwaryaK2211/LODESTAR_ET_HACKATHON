import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { useLodestarStore } from "../store/useLodestarStore";
import { EconomicIndicators } from "../types";

export function useEconomicData() {
  const setEconomicData = useLodestarStore((state) => state.setEconomicData);

  const query = useQuery<EconomicIndicators>({
    queryKey: ["economicData"],
    queryFn: async () => {
      const res = await fetch("/api/indicators");
      if (!res.ok) {
        throw new Error("Failed to fetch macroeconomic indicators");
      }
      return res.json();
    },
    refetchInterval: 600000, // Refresh every 10 minutes
    retry: 2,
  });

  useEffect(() => {
    if (query.data) {
      setEconomicData(query.data);
    }
  }, [query.data, setEconomicData]);

  return {
    economicData: query.data || useLodestarStore.getState().economicData,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
  };
}
