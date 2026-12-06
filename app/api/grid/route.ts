import { NextRequest, NextResponse } from "next/server";
import { errorResponse, owFetch } from "@/lib/openweather";
import { parseLatLon } from "@/lib/validate";
import { estimateAQI } from "@/lib/aqi";
import type { AirPollutionResponse } from "@/lib/types";

const GRID_SIZE = 5;
const DEFAULT_SPAN = 0.12;

function round(v: number) {
  return Math.round(v * 10000) / 10000;
}

export async function GET(req: NextRequest) {
  const params = req.nextUrl.searchParams;
  const parsed = parseLatLon(params);
  if (!parsed) {
    return NextResponse.json(
      { error: "lat must be -90..90 and lon must be -180..180" },
      { status: 400 },
    );
  }
  const span = Number(params.get("span") ?? DEFAULT_SPAN);
  if (!Number.isFinite(span) || span <= 0 || span > 1) {
    return NextResponse.json({ error: "span must be a positive number, at most 1" }, { status: 400 });
  }
  const { lat, lon } = parsed;

  const half = (GRID_SIZE - 1) / 2;
  const points: { lat: number; lon: number }[] = [];
  for (let row = 0; row < GRID_SIZE; row++) {
    for (let col = 0; col < GRID_SIZE; col++) {
      points.push({
        lat: round(lat + (row - half) * (span / half)),
        lon: round(lon + (col - half) * (span / half)),
      });
    }
  }

  try {
    const results = await Promise.all(
      points.map(async (p) => {
        const res = await owFetch<AirPollutionResponse>("/data/2.5/air_pollution", {
          lat: p.lat,
          lon: p.lon,
        });
        const components = res.list[0]?.components ?? null;
        const { aqi } = components ? estimateAQI(components) : { aqi: null };
        return { lat: p.lat, lon: p.lon, components, aqi, estimate: true as const };
      }),
    );
    return NextResponse.json({ points: results });
  } catch (e) {
    return errorResponse(e);
  }
}
