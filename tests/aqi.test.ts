import { describe, expect, it } from "vitest";
import { aggregate, computeAQI, subIndex } from "../lib/aqi";
import type { AirPollutionComponents, AirPollutionListItem } from "../lib/types";

const FULL: AirPollutionComponents = {
  co: 500,
  no: 1,
  no2: 20,
  o3: 40,
  so2: 5,
  pm2_5: 20,
  pm10: 30,
  nh3: 10,
};

function makeWindow(
  hours: number,
  overrides?: (i: number) => Partial<AirPollutionComponents>,
): AirPollutionListItem[] {
  return Array.from({ length: hours }, (_, i) => ({
    dt: i * 3600,
    main: { aqi: 1 },
    components: { ...FULL, ...overrides?.(i) },
  }));
}

describe("subIndex", () => {
  it("PM2.5 45 -> sub-index 75", () => {
    expect(subIndex("pm2_5", 45).value).toBe(75);
  });

  it("PM10 120 -> 114", () => {
    expect(subIndex("pm10", 120).value).toBe(114);
  });

  it("CO 1.5 mg/m3 -> 73", () => {
    expect(subIndex("co", 1.5).value).toBe(73);
  });

  it("a value in a band gap goes to the higher band", () => {
    // PM2.5 30.4 sits between band 0 (..30) and band 1 (31..) — the CPCB table has no 30-31 band.
    const r = subIndex("pm2_5", 30.4);
    expect(r.gap).toBe(true);
    expect(r.k).toBe(1); // Satisfactory, the higher band
  });

  it("caps the Severe band at 500", () => {
    const r = subIndex("pm2_5", 500); // far past the assumed 380 upper edge
    expect(r.capped).toBe(true);
    expect(r.value).toBe(500);
  });
});

describe("computeAQI", () => {
  it("returns no AQI with fewer than 3 qualifying pollutants", () => {
    // Zero out everything except the two PM pollutants -> only 2 qualify.
    const window = makeWindow(24, () => ({
      no2: null,
      so2: null,
      co: null,
      o3: null,
      nh3: null,
    }));
    const result = computeAQI(window);
    expect(result.valid).toBe(false);
    expect(result.aqi).toBeNull();
  });

  it("returns no AQI when no PM2.5 or PM10 is present", () => {
    const window = makeWindow(24, () => ({ pm2_5: null, pm10: null }));
    const result = computeAQI(window);
    expect(result.count).toBeGreaterThanOrEqual(3);
    expect(result.valid).toBe(false);
    expect(result.aqi).toBeNull();
  });

  it("drops a pollutant with fewer than 16 hours of data, but keeps the rest", () => {
    const window = makeWindow(24, (i) => ({ pm2_5: i < 10 ? 20 : null }));
    expect(aggregate("pm2_5", window)).toBeNull();
    const result = computeAQI(window);
    expect(result.subs.pm2_5).toBeUndefined();
    expect(result.subs.pm10).toBeDefined();
    expect(result.valid).toBe(true);
  });
});
