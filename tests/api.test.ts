import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { GET as geocodeGET } from "../app/api/geocode/route";
import { GET as airGET } from "../app/api/air/route";

process.env.OPENWEATHER_API_KEY = "test-key";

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
