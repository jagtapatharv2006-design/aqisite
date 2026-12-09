// CPCB Indian AQI. Ported from design/prototype.html's <script id="logic"> block — keep behaviour identical.
import type { AirPollutionComponents, AirPollutionListItem } from "./types";

export type PollutantKey =
  | "pm2_5"
  | "pm10"
  | "no2"
  | "so2"
  | "co"
  | "o3"
  | "nh3";

export const POLLUTANT_KEYS: PollutantKey[] = [
  "pm2_5",
  "pm10",
  "no2",
  "so2",
  "co",
  "o3",
  "nh3",
];

export interface Category {
  name: string;
  color: string;
  lo: number;
  hi: number;
}

export const CATEGORIES: Category[] = [
  { name: "Good", color: "#00B050", lo: 0, hi: 50 },
  { name: "Satisfactory", color: "#92D050", lo: 51, hi: 100 },
  { name: "Moderate", color: "#FFFF00", lo: 101, hi: 200 },
  { name: "Poor", color: "#FF9900", lo: 201, hi: 300 },
  { name: "Very Poor", color: "#FF0000", lo: 301, hi: 400 },
  { name: "Severe", color: "#C00000", lo: 401, hi: 500 },
];

export interface Breakpoint {
  label: string;
  full: string;
  unit: string;
  kind: "mean24" | "max8";
  window: string;
  /** [low, high] per category. The Severe band is open-ended in the CPCB table;
   * its high edge here is an assumption used only for interpolation. */
  bands: [number, number][];
}

export const BREAKPOINTS: Record<PollutantKey, Breakpoint> = {
  pm2_5: {
    label: "PM₂.₅",
    full: "fine particles",
    unit: "µg/m³",
    kind: "mean24",
    window: "24-hour mean",
    bands: [
      [0, 30],
      [31, 60],
      [61, 90],
      [91, 120],
      [121, 250],
      [250, 380],
    ],
  },
  pm10: {
    label: "PM₁₀",
    full: "coarse particles",
    unit: "µg/m³",
    kind: "mean24",
    window: "24-hour mean",
    bands: [
      [0, 50],
      [51, 100],
      [101, 250],
      [251, 350],
      [351, 430],
      [430, 510],
    ],
  },
  no2: {
    label: "NO₂",
    full: "nitrogen dioxide",
    unit: "µg/m³",
    kind: "mean24",
    window: "24-hour mean",
    bands: [
      [0, 40],
      [41, 80],
      [81, 180],
      [181, 280],
      [281, 400],
      [400, 520],
    ],
  },
  so2: {
    label: "SO₂",
    full: "sulphur dioxide",
    unit: "µg/m³",
    kind: "mean24",
    window: "24-hour mean",
    bands: [
      [0, 40],
      [41, 80],
      [81, 380],
      [381, 800],
      [801, 1600],
      [1600, 2400],
    ],
  },
  co: {
    label: "CO",
    full: "carbon monoxide",
    unit: "mg/m³",
    kind: "max8",
    window: "highest 8-hour mean in the last 24 hours",
    bands: [
      [0, 1],
      [1.1, 2],
      [2.1, 10],
      [10.1, 17],
      [17.1, 34],
      [34, 51],
    ],
  },
  o3: {
    label: "O₃",
    full: "ozone",
    unit: "µg/m³",
    kind: "max8",
    window: "highest 8-hour mean in the last 24 hours",
    bands: [
      [0, 50],
      [51, 100],
      [101, 168],
      [169, 208],
      [209, 748],
      [748, 1000],
    ],
  },
  nh3: {
    label: "NH₃",
    full: "ammonia",
    unit: "µg/m³",
    kind: "mean24",
    window: "24-hour mean",
    bands: [
      [0, 200],
      [201, 400],
      [401, 800],
      [801, 1200],
      [1201, 1800],
      [1800, 2400],
    ],
  },
};

const mean = (a: number[]): number => a.reduce((s, v) => s + v, 0) / a.length;

export function bandIndex(key: PollutantKey, c: number): number {
  const b = BREAKPOINTS[key].bands;
  for (let k = 0; k < 6; k++) if (c <= b[k][1]) return k;
  return 5;
}

/** A value in a gap between two listed bands (e.g. PM2.5 = 30.4) goes into the higher band. */
export function inGap(key: PollutantKey, c: number): boolean {
  const b = BREAKPOINTS[key].bands;
  const k = bandIndex(key, c);
  return k > 0 && c > b[k - 1][1] && c < b[k][0];
}

export interface SubIndexResult {
  k: number;
  value: number;
  raw: number;
  bl: number;
  bh: number;
  il: number;
  ih: number;
  c: number;
  capped: boolean;
  gap: boolean;
}

export function subIndex(key: PollutantKey, c: number): SubIndexResult {
  const b = BREAKPOINTS[key].bands;
  const k = bandIndex(key, c);
  const bl = b[k][0];
  const bh = b[k][1];
  const il = CATEGORIES[k].lo;
  const ih = CATEGORIES[k].hi;
  const raw = Math.max(il, ((ih - il) / (bh - bl)) * (c - bl) + il);
  const capped = raw >= 500 || c > b[5][1];
  return {
    k,
    value: Math.min(500, Math.round(raw)),
    raw: Math.min(500, raw),
    bl,
    bh,
    il,
    ih,
    c,
    capped,
    gap: inGap(key, c),
  };
}

export interface AggregateResult {
  v: number;
  raw: number;
  from?: number;
  to?: number;
}

/** window = hourly rows (oldest first, up to 24) with {dt, components}. Null if fewer than 16 hours. */
export function aggregate(
  key: PollutantKey,
  window: AirPollutionListItem[],
): AggregateResult | null {
  const vals = window
    .map((r) => r.components[key])
    .filter((v): v is number => v != null);
  if (vals.length < 16) return null;
  if (BREAKPOINTS[key].kind === "mean24") {
    const m = mean(vals);
    return { v: m, raw: m };
  }
  let best = -1;
  let at = 0;
  for (let i = 0; i + 8 <= vals.length; i++) {
    const m = mean(vals.slice(i, i + 8));
    if (m > best) {
      best = m;
      at = i;
    }
  }
  return {
    v: key === "co" ? best / 1000 : best,
    raw: best,
    from: window[at].dt,
    to: window[at + 7].dt,
  };
}

export interface ComputeAQIResult {
  valid: boolean;
  aqi: number | null;
  dominant: PollutantKey | null;
  subs: Partial<Record<PollutantKey, { agg: AggregateResult; sub: SubIndexResult }>>;
  count: number;
}

export function computeAQI(window: AirPollutionListItem[]): ComputeAQIResult {
  const subs: ComputeAQIResult["subs"] = {};
  let count = 0;
  let aqi = -1;
  let dominant: PollutantKey | null = null;
  for (const key of POLLUTANT_KEYS) {
    const agg = aggregate(key, window);
    if (!agg) continue;
    const sub = subIndex(key, agg.v);
    subs[key] = { agg, sub };
    count++;
    if (sub.value > aqi) {
      aqi = sub.value;
      dominant = key;
    }
  }
  const valid = count >= 3 && !!(subs.pm2_5 || subs.pm10);
  return {
    valid,
    aqi: valid ? aqi : null,
    dominant: valid ? dominant : null,
    subs,
    count,
  };
}

export function categoryOf(aqi: number): number {
  const idx = CATEGORIES.findIndex((c) => aqi <= c.hi);
  return idx === -1 ? CATEGORIES.length - 1 : idx;
}

const BAND_LO = [0, 50, 100, 200, 300, 400];

/** Where a 0-500-ish AQI-shaped value sits on the CPCB-coloured gauge ring. UI-only — not
 * part of the ported CPCB science above. Used for Hawa's own AQI, and, as a generic
 * severity ramp rather than a CPCB category claim, for WAQI's live reading too. */
export function gaugePosition(value: number): { k: number; knobDeg: number } {
  const k = categoryOf(value);
  const lo = BAND_LO[k];
  const frac = Math.max(0, Math.min(1, (value - lo) / (CATEGORIES[k].hi - lo)));
  return { k, knobDeg: k * 30 + frac * 30 };
}

export interface AnalysedPoint extends ComputeAQIResult {
  dt: number;
}

/** rows = hourly rows oldest first. Each point's AQI uses the trailing 24-hour window. */
export function analyse(rows: AirPollutionListItem[]): AnalysedPoint[] {
  return rows.map((r, i) => ({
    dt: r.dt,
    ...computeAQI(rows.slice(Math.max(0, i - 23), i + 1)),
  }));
}

export interface EstimateResult {
  aqi: number | null;
  dominant: PollutantKey | null;
}

/** Rough AQI from a single hourly reading (no 24h/8h averaging) — used where only "current" data
 * is available, e.g. the map's grid heat layer. Callers must label this an estimate in the UI. */
export function estimateAQI(components: AirPollutionComponents): EstimateResult {
  let aqi = -1;
  let dominant: PollutantKey | null = null;
  let count = 0;
  for (const key of POLLUTANT_KEYS) {
    const raw = components[key];
    if (raw == null) continue;
    const c = key === "co" ? raw / 1000 : raw;
    const sub = subIndex(key, c);
    count++;
    if (sub.value > aqi) {
      aqi = sub.value;
      dominant = key;
    }
  }
  const valid = count >= 3 && (components.pm2_5 != null || components.pm10 != null);
  return { aqi: valid ? aqi : null, dominant: valid ? dominant : null };
}
