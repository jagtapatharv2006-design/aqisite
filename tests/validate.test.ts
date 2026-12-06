import { describe, expect, it } from "vitest";
import { parseLatLon } from "../lib/validate";

describe("parseLatLon", () => {
  it("accepts valid coordinates", () => {
    expect(parseLatLon(new URLSearchParams({ lat: "18.52", lon: "73.85" }))).toEqual({
      lat: 18.52,
      lon: 73.85,
    });
  });

  it("rejects out-of-range latitude", () => {
    expect(parseLatLon(new URLSearchParams({ lat: "95", lon: "0" }))).toBeNull();
  });

  it("rejects out-of-range longitude", () => {
    expect(parseLatLon(new URLSearchParams({ lat: "0", lon: "200" }))).toBeNull();
  });

  it("rejects non-numeric input", () => {
    expect(parseLatLon(new URLSearchParams({ lat: "x", lon: "0" }))).toBeNull();
  });
});
