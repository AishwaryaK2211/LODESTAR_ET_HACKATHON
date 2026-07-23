import { NextResponse } from "next/server";

// Windy Point Forecast v2 — proxied server-side to protect the API key
// Docs: https://api.windy.com/point-forecast

const WINDY_API = "https://api.windy.com/api/point-forecast/v2";

// 30-minute server-side cache
let windyCache: { data: object; ts: number } | null = null;
const CACHE_TTL = 30 * 60 * 1000;

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const lat = parseFloat(searchParams.get("lat") || "26.56");
  const lon = parseFloat(searchParams.get("lon") || "56.25");
  const model = searchParams.get("model") || "gfs";

  const now = Date.now();
  if (windyCache && now - windyCache.ts < CACHE_TTL) {
    return NextResponse.json(windyCache.data);
  }

  const apiKey = process.env.NEXT_PUBLIC_WINDY_API_KEY;
  if (!apiKey || apiKey.includes("INSERT_")) {
    return NextResponse.json({ error: "Windy API key not configured" }, { status: 503 });
  }

  try {
    const resp = await fetch(WINDY_API, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        lat,
        lon,
        model,
        parameters: ["wind", "windGust", "pressure", "temp", "waves", "swell1"],
        levels: ["surface"],
        key: apiKey,
      }),
    });

    if (!resp.ok) {
      const errText = await resp.text();
      console.error(`[Windy API] ${resp.status}: ${errText.slice(0, 200)}`);
      return NextResponse.json({ error: `Windy ${resp.status}` }, { status: resp.status });
    }

    const data = await resp.json();

    // Extract first timestep values for the current conditions summary
    const windU = data["wind_u-surface"] ?? [];
    const windV = data["wind_v-surface"] ?? [];
    const pressure = data["pressure-surface"] ?? [];
    const temp = data["temp-surface"] ?? [];
    const waves = data["waves-surface"] ?? [];
    const ts = data["ts"] ?? [];

    const windSpeedMs =
      windU.length && windV.length
        ? Math.sqrt(windU[0] ** 2 + windV[0] ** 2)
        : null;

    const summary = {
      lat,
      lon,
      model,
      wind_speed_ms: windSpeedMs ? parseFloat(windSpeedMs.toFixed(2)) : null,
      wind_speed_knots: windSpeedMs ? parseFloat((windSpeedMs * 1.94384).toFixed(1)) : null,
      pressure_hpa: pressure[0] ?? null,
      temp_celsius: temp[0] ? parseFloat((temp[0] - 273.15).toFixed(1)) : null,
      wave_height_m: waves[0] ?? null,
      timestamp: ts[0] ?? null,
      source: "windy_api",
      lastUpdated: new Date().toISOString(),
      raw: data, // full data for multi-timestep animations
    };

    windyCache = { data: summary, ts: now };
    return NextResponse.json(summary);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error("[Windy Route Error]:", msg);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
