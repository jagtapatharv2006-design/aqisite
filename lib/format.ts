import type { PollutantKey } from "./aqi";

const IST_OFFSET_SEC = 19800; // +5:30, fixed regardless of the viewer's timezone
const DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MON = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];
const pad = (n: number) => String(n).padStart(2, "0");

export function istParts(dtSeconds: number) {
  const d = new Date((dtSeconds + IST_OFFSET_SEC) * 1000);
  return {
    hour: d.getUTCHours(),
    day: d.getUTCDate(),
    month: d.getUTCMonth(),
    weekday: d.getUTCDay(),
    dayKey: d.getUTCFullYear() * 10000 + d.getUTCMonth() * 100 + d.getUTCDate(),
  };
}

export const formatHM = (dt: number) => `${pad(istParts(dt).hour)}:00`;
export const formatDay = (dt: number) => {
  const p = istParts(dt);
  return `${DOW[p.weekday]} ${p.day}`;
};
export const formatDayLong = (dt: number) => {
  const p = istParts(dt);
  return `${DOW[p.weekday]} ${p.day} ${MON[p.month]}`;
};

export function formatValue(key: PollutantKey, v: number): string {
  if (key === "co") return v.toFixed(2);
  return v >= 100 ? v.toFixed(0) : v.toFixed(1);
}
