import { NextRequest, NextResponse } from "next/server";
import { errorResponse, owFetch } from "@/lib/openweather";
import type { GeocodingResult } from "@/lib/types";

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q")?.trim();
  if (!q) {
    return NextResponse.json({ error: "Missing q" }, { status: 400 });
  }

  try {
    const results = await owFetch<GeocodingResult[]>("/geo/1.0/direct", {
      q,
      limit: 5,
    });
    return NextResponse.json(
      results.map((r) => ({
        name: r.name,
        state: r.state ?? null,
        country: r.country,
        lat: r.lat,
        lon: r.lon,
      })),
    );
  } catch (e) {
    return errorResponse(e);
  }
}
