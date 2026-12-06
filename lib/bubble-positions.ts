import type { PollutantKey } from "./aqi";

// Fixed screen-space offsets (% of the map stage) around the city centre — not geographic
// points. Ported from design/prototype.html's BUBPOS / BUBPOS_M.
export const BUBBLE_POSITIONS: Record<PollutantKey, [number, number]> = {
  pm2_5: [63, 50],
  pm10: [41, 71],
  o3: [32, 27],
  no2: [49, 21],
  so2: [76, 24],
  co: [24, 66],
  nh3: [80, 73],
};

export const BUBBLE_POSITIONS_MOBILE: Record<PollutantKey, [number, number]> = {
  pm2_5: [66, 50],
  pm10: [32, 74],
  o3: [30, 24],
  no2: [70, 24],
  so2: [72, 76],
  co: [28, 50],
  nh3: [70, 64],
};

/** Bubble diameter in px, 124 to 220, scaling with the sub-index (0-500). */
export function bubbleDiameter(subIndexValue: number): number {
  return Math.round(124 + (subIndexValue / 500) * 96);
}
