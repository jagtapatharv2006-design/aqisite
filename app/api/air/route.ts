import { NextRequest, NextResponse } from "next/server";
import { errorResponse, owFetch } from "@/lib/openweather";
import { parseLatLon } from "@/lib/validate";
import { analyse } from "@/lib/aqi";
import type { AirPoint, AirPollutionListItem, AirPollutionResponse } from "@/lib/types";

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
    const nowSec = Math.floor(Date.now() / 1000);
    const start = nowSec - 8 * 24 * 3600;

    const [current, history, forecast] = await Promise.all([
      owFetch<AirPollutionResponse>("/data/2.5/air_pollution", { lat, lon }),
      owFetch<AirPollutionResponse>("/data/2.5/air_pollution/history", {
        lat,
        lon,
        start,
        end: nowSec,
      }),
      owFetch<AirPollutionResponse>("/data/2.5/air_pollution/forecast", { lat, lon }),
    ]);

    // De-dupe by hour — current's reading can overlap history's/forecast's last entry.
    const byDt = new Map<number, AirPollutionListItem>();
    for (const r of history.list) byDt.set(r.dt, r);
    for (const r of forecast.list) byDt.set(r.dt, r);
    for (const r of current.list) byDt.set(r.dt, r); // freshest wins
    const rows = [...byDt.values()].sort((a, b) => a.dt - b.dt);

    const analysis = analyse(rows);
    const points: AirPoint[] = rows.map((r, i) => ({
      dt: r.dt,
      components: r.components,
      aqi: analysis[i],
    }));

    const nowDt = current.list[current.list.length - 1]?.dt;
    const nowIndex = Math.max(
      0,
      nowDt != null ? rows.findIndex((r) => r.dt === nowDt) : points.length - 1,
    );

    return NextResponse.json({
      coord: { lat, lon },
      current: points[nowIndex],
      history: points.slice(0, nowIndex + 1),
      forecast: points.slice(nowIndex + 1),
    });
  } catch (e) {
    return errorResponse(e);
  }
}
