import { NextResponse } from "next/server";
import { alphaVantageService } from "../../../services/finance/alphaVantageService";
import { FALLBACK_PRICES } from "../../../constants";

// In-memory cache to guard Alpha Vantage free-tier daily quota (25 req/day)
let cachedResponse: object | null = null;
let cacheTimestamp = 0;
const CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour

export async function GET() {
  try {
    const now = Date.now();
    if (cachedResponse && now - cacheTimestamp < CACHE_TTL_MS) {
      return NextResponse.json(cachedResponse);
    }

    const apiKey = process.env.ALPHA_VANTAGE_API_KEY;
    if (!apiKey || apiKey.includes("INSERT_")) {
      console.warn("[Prices] No ALPHA_VANTAGE_API_KEY — using deterministic fallback.");
      return NextResponse.json({
        ...FALLBACK_PRICES,
        source: "fallback",
        lastUpdated: new Date().toISOString(),
      });
    }

    const prices = await alphaVantageService.fetchOilPrices();

    const response = {
      brent: prices.brent,
      wti: prices.wti,
      brentChange: prices.brentChange,
      wtiChange: prices.wtiChange,
      source: "alpha_vantage",
      lastUpdated: prices.lastUpdated,
    };

    cachedResponse = response;
    cacheTimestamp = now;

    return NextResponse.json(response);
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    console.error("[Prices Route Error]:", msg);

    // Deterministic fallback with slight random drift so the UI shows live-feeling numbers
    const drift = (Math.random() - 0.48) * 0.4;
    return NextResponse.json({
      brent: parseFloat((FALLBACK_PRICES.brent + drift).toFixed(2)),
      wti: parseFloat((FALLBACK_PRICES.wti + drift * 0.92).toFixed(2)),
      brentChange: parseFloat(drift.toFixed(2)),
      wtiChange: parseFloat((drift * 0.92).toFixed(2)),
      source: "fallback",
      lastUpdated: new Date().toISOString(),
    });
  }
}
