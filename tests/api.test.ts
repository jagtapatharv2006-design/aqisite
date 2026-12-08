import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { GET as geocodeGET } from "../app/api/geocode/route";
import { GET as airGET } from "../app/api/air/route";
import { GET as waqiReferenceGET } from "../app/api/waqi-reference/route";

process.env.OPENWEATHER_API_KEY = "test-key";
process.env.WAQI_API_TOKEN = "test-token";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("GET /api/geocode", () => {
  it("400s without a query", async () => {
    const res = await geocodeGET(new NextRequest("http://localhost/api/geocode"));
    expect(res.status).toBe(400);
  });

  it("maps OpenWeather's geocoding shape on a mocked response", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        new Response(
          JSON.stringify([{ name: "Pune", state: "Maharashtra", country: "IN", lat: 18.52, lon: 73.85 }]),
          { status: 200 },
        ),
      ),
    );
    const res = await geocodeGET(new NextRequest("http://localhost/api/geocode?q=pune"));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body).toEqual([
      { name: "Pune", state: "Maharashtra", country: "IN", lat: 18.52, lon: 73.85 },
    ]);
  });

  it("turns an upstream rate limit into a friendly error", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("slow down", { status: 429 })),
    );
    const res = await geocodeGET(new NextRequest("http://localhost/api/geocode?q=pune"));
    expect(res.status).toBe(429);
    const body = await res.json();
    expect(body.error).toBeTruthy();
  });
});

describe("GET /api/air", () => {
  it("400s on an out-of-range latitude without calling OpenWeather", async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    const res = await airGET(new NextRequest("http://localhost/api/air?lat=999&lon=0"));
    expect(res.status).toBe(400);
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});

describe("GET /api/waqi-reference", () => {
  it("400s on an out-of-range longitude without calling WAQI", async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    const res = await waqiReferenceGET(
      new NextRequest("http://localhost/api/waqi-reference?lat=0&lon=999"),
    );
    expect(res.status).toBe(400);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("maps a WAQI feed response to a reference reading", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            status: "ok",
            data: {
              aqi: 153,
              dominentpol: "pm25",
              city: { name: "Khadakpada, Kalyan, India", url: "https://aqicn.org/city/india/kalyan/khadakpada" },
              time: { v: 1796702400 },
            },
          }),
          { status: 200 },
        ),
      ),
    );
    const res = await waqiReferenceGET(
      new NextRequest("http://localhost/api/waqi-reference?lat=19.25&lon=73.14"),
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.reference).toEqual({
      aqi: 153,
      dominantPollutant: "pm25",
      stationName: "Khadakpada, Kalyan, India",
      stationUrl: "https://aqicn.org/city/india/kalyan/khadakpada",
      dt: 1796702400,
    });
  });

  it("returns a null reference instead of an error when WAQI has no valid reading", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        new Response(JSON.stringify({ status: "ok", data: { aqi: "-" } }), { status: 200 }),
      ),
    );
    const res = await waqiReferenceGET(
      new NextRequest("http://localhost/api/waqi-reference?lat=19.25&lon=73.14"),
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.reference).toBeNull();
  });

  it("returns a null reference instead of throwing when WAQI is unreachable", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new Error("network down");
      }),
    );
    const res = await waqiReferenceGET(
      new NextRequest("http://localhost/api/waqi-reference?lat=19.25&lon=73.14"),
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.reference).toBeNull();
  });
});
