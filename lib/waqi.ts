import { CACHE_SECONDS } from "./config";
import type { WaqiReference } from "./types";

const BASE = "https://api.waqi.info";

interface WaqiFeedResponse {
  status: string;
  data?: {
    aqi?: number | string; // "-" when the station has no valid reading
    dominentpol?: string;
    city?: { name?: string; url?: string };
    time?: { v?: number };
  };
}

// Optional secondary feature: any failure here (missing token, network error, bad
// response, no valid reading) just means no reference is shown — it must never break
// the page the way a core OpenWeather failure does.
export async function fetchWaqiReference(lat: number, lon: number): Promise<WaqiReference | null> {
  const token = process.env.WAQI_API_TOKEN;
  if (!token) return null;

  try {
    const url = new URL(`${BASE}/feed/geo:${lat};${lon}/`);
    url.searchParams.set("token", token);
    const res = await fetch(url, { next: { revalidate: CACHE_SECONDS } });
    if (!res.ok) return null;

    const body = (await res.json()) as WaqiFeedResponse;
    if (body.status !== "ok" || !body.data || typeof body.data.aqi !== "number") return null;

    return {
      aqi: body.data.aqi,
      dominantPollutant: body.data.dominentpol ?? null,
      stationName: body.data.city?.name ?? "Unknown station",
      stationUrl: body.data.city?.url ?? null,
      dt: typeof body.data.time?.v === "number" ? body.data.time.v : null,
    };
  } catch {
    return null;
  }
}
