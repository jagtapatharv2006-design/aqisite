import { NextResponse } from "next/server";
import { CACHE_SECONDS } from "./config";

const BASE = "https://api.openweathermap.org";
const REVALIDATE_SECONDS = CACHE_SECONDS; // OpenWeather free tier allows ~60 calls/min; cache every call for 10 minutes.

export class OpenWeatherError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

function apiKey(): string {
  const key = process.env.OPENWEATHER_API_KEY;
  if (!key) throw new OpenWeatherError("Server is missing OPENWEATHER_API_KEY", 500);
  return key;
}

export async function owFetch<T>(
  path: string,
  params: Record<string, string | number>,
): Promise<T> {
  const url = new URL(BASE + path);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, String(v));
  url.searchParams.set("appid", apiKey());

  let res: Response;
  try {
    res = await fetch(url, { next: { revalidate: REVALIDATE_SECONDS } });
  } catch {
    throw new OpenWeatherError("Could not reach OpenWeather", 502);
  }
  if (!res.ok) {
    if (res.status === 429) throw new OpenWeatherError("OpenWeather rate limit hit, try again shortly", 429);
    throw new OpenWeatherError(`OpenWeather request failed (${res.status})`, 502);
  }
  return (await res.json()) as T;
}

export function errorResponse(e: unknown) {
  if (e instanceof OpenWeatherError) {
    return NextResponse.json({ error: e.message }, { status: e.status });
  }
  return NextResponse.json({ error: "Unexpected server error" }, { status: 500 });
}
