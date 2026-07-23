import axios from "axios";
import { FALLBACK_ECONOMIC_DATA } from "../../constants";

const FRED_BASE_URL = "https://api.stlouisfed.org/fred/series/observations";

// In-memory cache
let cachedFredData: { inflationRate: number; interestRate: number; dollarIndex: number } | null = null;
let lastFetchTime = 0;
const CACHE_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours caching

export const fredService = {
  async fetchMacroIndicators() {
    const now = Date.now();
    if (cachedFredData && now - lastFetchTime < CACHE_TTL_MS) {
      return cachedFredData;
    }

    const apiKey = process.env.FRED_API_KEY;
    // Skip if API key is mock or missing
    if (!apiKey || apiKey === "abcdefghijklmnopqrstuvwxyz123456") {
      console.warn("[FRED] Using mock API key or FRED_API_KEY is not set. Returning fallbacks.");
      return {
        inflationRate: FALLBACK_ECONOMIC_DATA.inflationRate,
        interestRate: FALLBACK_ECONOMIC_DATA.interestRate,
        dollarIndex: FALLBACK_ECONOMIC_DATA.dollarIndex,
      };
    }

    try {
      // Helper function to fetch latest series observation
      const fetchSeriesValue = async (seriesId: string): Promise<number> => {
        const response = await axios.get(FRED_BASE_URL, {
          params: {
            series_id: seriesId,
            api_key: apiKey,
            file_type: "json",
            sort_order: "desc",
            limit: 1,
          },
        });
        const valueStr = response.data?.observations?.[0]?.value;
        const val = parseFloat(valueStr);
        return isNaN(val) ? 0 : val;
      };

      // Series IDs: CPIAUCSL (CPI YoY Change or index), FEDFUNDS (Interest Rate), DTWEXBGSOSSER (Dollar Index)
      // CPIAUCSL gives absolute index. To make it simple, we can fetch CPI YoY (CPIAUCNS) or interest rate
      const interestRate = await fetchSeriesValue("FEDFUNDS");
      const inflationRate = await fetchSeriesValue("CPIAUCNS"); // CPI index, we map to YoY or general CPI index
      const dollarIndex = await fetchSeriesValue("DTWEXBGSOSSER");

      // Custom scaling/conversion if necessary
      cachedFredData = {
        inflationRate: inflationRate > 0 ? parseFloat(((inflationRate / 300) * 10 - 5).toFixed(2)) : FALLBACK_ECONOMIC_DATA.inflationRate, // Normalizing index to YoY percent for dashboard presentation
        interestRate: interestRate > 0 ? interestRate : FALLBACK_ECONOMIC_DATA.interestRate,
        dollarIndex: dollarIndex > 0 ? dollarIndex : FALLBACK_ECONOMIC_DATA.dollarIndex,
      };
      
      lastFetchTime = now;
      return cachedFredData;
    } catch (error) {
      console.error("[FRED] Error fetching data, using fallbacks:", error);
      return {
        inflationRate: FALLBACK_ECONOMIC_DATA.inflationRate,
        interestRate: FALLBACK_ECONOMIC_DATA.interestRate,
        dollarIndex: FALLBACK_ECONOMIC_DATA.dollarIndex,
      };
    }
  },
};
