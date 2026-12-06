import { NextRequest, NextResponse } from "next/server";
import { errorResponse, owFetch } from "@/lib/openweather";
import { parseLatLon } from "@/lib/validate";
import type { GeocodingResult } from "@/lib/types";

const SAMPLE_COUNT = 6;
const SAMPLE_RADIUS_DEG = 0.07;

function round(v: number) {
  return Math.round(v * 10000) / 10000;
}

function samplePoints(lat: number, lon: number) {
  return Array.from({ length: SAMPLE_COUNT }, (_, i) => {
    const angle = (i / SAMPLE_COUNT) * 2 * Math.PI;
    return {
      lat: round(lat + SAMPLE_RADIUS_DEG * Math.cos(angle)),
      lon: round(lon + SAMPLE_RADIUS_DEG * Math.sin(angle)),
    };
  });
}

export async function GET(req: NextRequest) {
  const parsed = parseLatLon(req.nextUrl.searchParams);
  if (!parsed) {
    return NextResponse.json(
      { error: "lat must be -90..90 and lon must be -180..180" },
      { status: 400 },
    );
  }
  const { lat, lon } = parsed;

  try {
    const points = samplePoints(lat, lon);
    const named = await Promise.all(
      points.map(async (p, i) => {
        const results = await owFetch<GeocodingResult[]>("/geo/1.0/reverse", {
          lat: p.lat,
          lon: p.lon,
          limit: 1,
        });
        return {
          lat: p.lat,
          lon: p.lon,
          name: results[0]?.name ?? `Sample point ${i + 1}`,
        };
      }),
    );
    return NextResponse.json({ points: named });
  } catch (e) {
    return errorResponse(e);
  }
}
