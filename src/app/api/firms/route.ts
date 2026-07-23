import { NextResponse } from "next/server";

// NASA FIRMS API — active fire / thermal anomalies proxy
// Docs: https://firms.modaps.eosdis.nasa.gov/api/

let firmsCache: { data: object; ts: number } | null = null;
const CACHE_TTL = 60 * 60 * 1000; // 1 hour

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const lat = parseFloat(searchParams.get("lat") || "26.56");
  const lng = parseFloat(searchParams.get("lng") || "56.25");
  const radiusKm = parseFloat(searchParams.get("radius") || "500");

  const now = Date.now();
  if (firmsCache && now - firmsCache.ts < CACHE_TTL) {
    return NextResponse.json(firmsCache.data);
  }

  const mapKey = process.env.NASA_FIRMS_API_KEY;
  if (!mapKey || mapKey.includes("INSERT_")) {
    return NextResponse.json({ events: [], source: "no_key" });
  }

  const degOffset = radiusKm / 111.0;
  const area = `${(lng - degOffset).toFixed(2)},${(lat - degOffset).toFixed(2)},${(lng + degOffset).toFixed(2)},${(lat + degOffset).toFixed(2)}`;
  const url = `https://firms.modaps.eosdis.nasa.gov/api/area/csv/${mapKey}/VIIRS_SNPP_NRT/${area}/1`;

  try {
    const resp = await fetch(url, { signal: AbortSignal.timeout(10000) });

    if (!resp.ok) {
      console.error(`[NASA FIRMS] ${resp.status}`);
      return NextResponse.json({ events: [], source: "api_error", status: resp.status });
    }

    const text = await resp.text();
    const lines = text.trim().split("\n");

    if (lines.length <= 1) {
      return NextResponse.json({ events: [], source: "nasa_firms", area, lastUpdated: new Date().toISOString() });
    }

    const headers = lines[0].split(",").map((h) => h.trim());
    const events = lines
      .slice(1)
      .map((row) => {
        const parts = row.split(",");
        if (parts.length < headers.length) return null;
        const rec = Object.fromEntries(headers.map((h, i) => [h, parts[i]]));
        try {
          return {
            lat: parseFloat(rec.latitude),
            lng: parseFloat(rec.longitude),
            brightness: parseFloat(rec.bright_ti4 ?? rec.brightness ?? "0"),
            frp: parseFloat(rec.frp ?? "0"),
            confidence: rec.confidence ?? "n",
            acq_date: rec.acq_date ?? "",
            satellite: "VIIRS S-NPP",
          };
        } catch {
          return null;
        }
      })
      .filter(Boolean)
      .slice(0, 100);

    const result = {
      events,
      source: "nasa_firms",
      area,
      lastUpdated: new Date().toISOString(),
    };

    firmsCache = { data: result, ts: now };
    return NextResponse.json(result);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error("[NASA FIRMS Route Error]:", msg);
    return NextResponse.json({ events: [], source: "error", error: msg });
  }
}
