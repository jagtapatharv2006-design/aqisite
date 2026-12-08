import { NextRequest, NextResponse } from "next/server";
import { parseLatLon } from "@/lib/validate";
import { fetchWaqiReference } from "@/lib/waqi";
import type { WaqiReferenceApiResponse } from "@/lib/types";

export async function GET(req: NextRequest) {
  const parsed = parseLatLon(req.nextUrl.searchParams);
  if (!parsed) {
    return NextResponse.json(
      { error: "lat must be -90..90 and lon must be -180..180" },
      { status: 400 },
    );
  }

  const reference = await fetchWaqiReference(parsed.lat, parsed.lon);
  const body: WaqiReferenceApiResponse = { reference };
  return NextResponse.json(body);
}
