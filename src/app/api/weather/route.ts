import { NextResponse } from "next/server";
import { fetchWeather } from "../../../services/weather/weatherService";
import { FALLBACK_WEATHER } from "../../../constants";

export async function GET() {
  try {
    // Strait of Hormuz coordinates: 26.56, 56.25
    const data = await fetchWeather(26.56, 56.25);
    
    // Map the returned WeatherData properties (temp, windSpeed, windDeg, pressure, visibility, description) 
    // to match the app's internal WeatherData types if they differ
    return NextResponse.json({
      temperature: data.temp,
      windSpeed: data.windSpeed,
      windDirection: data.windDeg,
      pressure: data.pressure,
      visibility: data.visibility / 1000, // convert to km
      clouds: 20, // default if not provided
      rain: 0,
      stormAlerts: data.description.toLowerCase().includes("storm") || data.description.toLowerCase().includes("rain")
        ? "Severe Squall Warning"
        : null,
      lastUpdated: new Date().toISOString(),
    });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    console.error("[Weather API Route Error]:", msg);
    // Return mock fallback data with a 200 to keep UI running during rate limits
    return NextResponse.json({
      ...FALLBACK_WEATHER,
      stormAlerts: "API Limit Reached - Running on Safe Baseline",
    });
  }
}
