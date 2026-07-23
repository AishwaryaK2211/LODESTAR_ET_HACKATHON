import axios from "axios";
import { MarketPrices } from "../../types";
import { FALLBACK_PRICES } from "../../constants";

const ALPHA_VANTAGE_BASE_URL = "https://www.alphavantage.co/query";

// Simple in-memory cache to save API credits (25 requests per day limit)
let cachedPrices: MarketPrices | null = null;
let lastFetchTime = 0;
const CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour caching

export const alphaVantageService = {
  async fetchOilPrices(): Promise<MarketPrices> {
    const now = Date.now();
    
    // Return cached data if valid
    if (cachedPrices && now - lastFetchTime < CACHE_TTL_MS) {
      console.log("[Alpha Vantage] Returning cached prices.");
      return cachedPrices;
    }

    const apiKey = process.env.ALPHA_VANTAGE_API_KEY;
    if (!apiKey) {
      throw new Error("ALPHA_VANTAGE_API_KEY is not defined in the environment.");
    }

    try {
      console.log("[Alpha Vantage] Fetching Brent and WTI prices from API...");
      
      // Fetch Brent Crude
      const brentRes = await axios.get(ALPHA_VANTAGE_BASE_URL, {
        params: {
          function: "BRENT",
          apikey: apiKey,
        },
      });

      // Fetch WTI Crude
      const wtiRes = await axios.get(ALPHA_VANTAGE_BASE_URL, {
        params: {
          function: "WTI",
          apikey: apiKey,
        },
      });

      const brentData = brentRes.data?.data || [];
      const wtiData = wtiRes.data?.data || [];

      if (brentData.length < 2 || wtiData.length < 2) {
        console.warn("[Alpha Vantage] API response structure invalid or empty. Returning cached or fallback.");
        return cachedPrices || FALLBACK_PRICES;
      }

      const latestBrent = parseFloat(brentData[0].value);
      const prevBrent = parseFloat(brentData[1].value);
      const latestWti = parseFloat(wtiData[0].value);
      const prevWti = parseFloat(wtiData[1].value);

      const brentChange = latestBrent - prevBrent;
      const wtiChange = latestWti - prevWti;

      cachedPrices = {
        brent: isNaN(latestBrent) ? FALLBACK_PRICES.brent : latestBrent,
        wti: isNaN(latestWti) ? FALLBACK_PRICES.wti : latestWti,
        brentChange: isNaN(brentChange) ? FALLBACK_PRICES.brentChange : parseFloat(brentChange.toFixed(2)),
        wtiChange: isNaN(wtiChange) ? FALLBACK_PRICES.wtiChange : parseFloat(wtiChange.toFixed(2)),
        lastUpdated: new Date().toISOString(),
      };
      
      lastFetchTime = now;
      return cachedPrices;
    } catch (error) {
      console.error("[Alpha Vantage] Failed to fetch prices, using fallback:", error);
      return cachedPrices || FALLBACK_PRICES;
    }
  },
};
