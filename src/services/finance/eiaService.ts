import axios from "axios";
import { FALLBACK_ECONOMIC_DATA } from "../../constants";

const EIA_BASE_URL = "https://api.eia.gov/v2";

let cachedEiaData: { petroleumInventory: number; crudeProduction: number } | null = null;
let lastFetchTime = 0;
const CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

export const eiaService = {
  async fetchEnergyStats() {
    const now = Date.now();
    if (cachedEiaData && now - lastFetchTime < CACHE_TTL_MS) {
      return cachedEiaData;
    }

    const apiKey = process.env.EIA_API_KEY;
    if (!apiKey) {
      console.warn("[EIA] API key is missing. Returning fallbacks.");
      return {
        petroleumInventory: FALLBACK_ECONOMIC_DATA.petroleumInventory,
        crudeProduction: FALLBACK_ECONOMIC_DATA.crudeProduction,
      };
    }

    try {
      console.log("[EIA] Fetching weekly crude stocks...");

      // Correct EIA v2 endpoint for weekly crude oil stocks
      const response = await axios.get(`${EIA_BASE_URL}/petroleum/stoc/wstk/data/`, {
        params: {
          api_key: apiKey,
          frequency: "weekly",
          "data[0]": "value",
          "facets[duoarea][]": "NUS",
          "facets[product][]": "EPC0",
          "sort[0][column]": "period",
          "sort[0][direction]": "desc",
          length: 1,
        },
        timeout: 8000,
      });

      const records = response.data?.response?.data || [];
      let inventoryVal = FALLBACK_ECONOMIC_DATA.petroleumInventory;
      if (records.length > 0) {
        const rawVal = parseFloat(records[0].value);
        inventoryVal = !isNaN(rawVal)
          ? parseFloat((rawVal / 1000).toFixed(1))
          : FALLBACK_ECONOMIC_DATA.petroleumInventory;
      }

      const prodResponse = await axios.get(`${EIA_BASE_URL}/petroleum/prod/wdprd/data/`, {
        params: {
          api_key: apiKey,
          frequency: "weekly",
          "data[0]": "value",
          "facets[duoarea][]": "NUS",
          "facets[product][]": "EPC0",
          "sort[0][column]": "period",
          "sort[0][direction]": "desc",
          length: 1,
        },
        timeout: 8000,
      });

      const prodRecords = prodResponse.data?.response?.data || [];
      let productionVal = FALLBACK_ECONOMIC_DATA.crudeProduction;
      if (prodRecords.length > 0) {
        const rawProd = parseFloat(prodRecords[0].value);
        productionVal = !isNaN(rawProd)
          ? parseFloat((rawProd / 1000).toFixed(2))
          : FALLBACK_ECONOMIC_DATA.crudeProduction;
      }

      cachedEiaData = { petroleumInventory: inventoryVal, crudeProduction: productionVal };
      lastFetchTime = now;
      return cachedEiaData;

    } catch (error) {
      console.warn("[EIA] Fetch failed — using fallback data:", (error as Error).message);
      return {
        petroleumInventory: FALLBACK_ECONOMIC_DATA.petroleumInventory,
        crudeProduction: FALLBACK_ECONOMIC_DATA.crudeProduction,
      };
    }
  },
};
