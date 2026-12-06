"use client";
import { useMemo } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { CATEGORIES, categoryOf } from "@/lib/aqi";
import type { AirApiResponse, AirPoint } from "@/lib/types";
import { formatDay, formatHM, istParts } from "@/lib/format";
import { useNarrow } from "@/hooks/useNarrow";
import { useReducedMotion } from "@/hooks/useReducedMotion";

const BAND_WIDTHS = [50, 50, 100, 100, 100, 100]; // Good..Severe, sums to 500 — the chart's fixed y-domain

function colorOf(aqi: number) {
  return CATEGORIES[categoryOf(aqi)].color;
}

interface HourlyRow {
  idx: number;
  dt: number;
  aqi: number | null;
  measured: number | null;
  forecast: number | null;
  isForecast: boolean;
}

function prepHourly(air: AirApiResponse): { rows: HourlyRow[]; nowIndex: number } {
  const merged: AirPoint[] = [...air.history, ...air.forecast];
  const nowIndex = air.history.length - 1;
  const start = Math.max(0, nowIndex - 24);
  const end = Math.min(merged.length, nowIndex + 49);
  const rows = merged.slice(start, end).map((p, i) => {
    const idx = start + i;
    const value = p.aqi.aqi;
    return {
      idx: i,
      dt: p.dt,
      aqi: value,
      measured: idx <= nowIndex ? value : null,
      forecast: idx >= nowIndex ? value : null,
      isForecast: idx > nowIndex,
    };
  });
  return { rows, nowIndex: nowIndex - start };
}

interface DailyRow {
  dt: number;
  label: string;
  aqi: number;
  forecast: boolean;
}

function prepDaily(air: AirApiResponse): DailyRow[] {
  const merged: AirPoint[] = [...air.history, ...air.forecast];
  const nowDt = air.current.dt;
  const todayKey = istParts(nowDt).dayKey;
  const groups = new Map<number, AirPoint[]>();
  for (const p of merged) {
    if (p.aqi.aqi == null) continue;
    const key = istParts(p.dt).dayKey;
    const arr = groups.get(key) ?? [];
    arr.push(p);
    groups.set(key, arr);
  }
  const days: DailyRow[] = [];
  for (const [key, arr] of groups) {
    if (arr.length < 20) continue;
    const vals = arr.map((p) => p.aqi.aqi as number);
    const avg = Math.round(vals.reduce((s, v) => s + v, 0) / vals.length);
    days.push({
      dt: arr[0].dt,
      label: key === todayKey ? "Today" : formatDay(arr[0].dt),
      aqi: avg,
      forecast: arr[0].dt > nowDt,
    });
  }
  return days.sort((a, b) => a.dt - b.dt);
}

function CategoryStrip() {
  return (
    <div
      className="absolute right-0 top-0 bottom-0 w-2 flex flex-col rounded-full overflow-hidden"
      aria-hidden="true"
    >
      {[...CATEGORIES].reverse().map((c, i) => (
        <div
          key={c.name}
          style={{ flexGrow: [...BAND_WIDTHS].reverse()[i], background: c.color }}
        />
      ))}
    </div>
  );
}

function CategoryDot(props: {
  cx?: number;
  cy?: number;
  payload?: HourlyRow;
}) {
  const { cx, cy, payload } = props;
  if (cx == null || cy == null || payload?.aqi == null) return null;
  return <circle cx={cx} cy={cy} r={3.5} fill={colorOf(payload.aqi)} stroke="#fff" strokeWidth={1} />;
}

function HourlyTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: { payload: HourlyRow }[];
}) {
  if (!active || !payload?.length) return null;
  const row = payload[0].payload;
  if (row.aqi == null) return null;
  return (
    <div className="bg-ink text-white text-xs font-mono rounded-lg px-2.5 py-2 shadow-lg">
      {formatHM(row.dt)} IST · AQI {row.aqi} · {CATEGORIES[categoryOf(row.aqi)].name}
      {row.isForecast ? " (forecast)" : ""}
    </div>
  );
}

function DailyTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: { payload: DailyRow }[];
}) {
  if (!active || !payload?.length) return null;
  const row = payload[0].payload;
  return (
    <div className="bg-ink text-white text-xs font-mono rounded-lg px-2.5 py-2 shadow-lg">
      Average AQI {row.aqi} · {CATEGORIES[categoryOf(row.aqi)].name}
      {row.forecast ? " (forecast)" : ""}
    </div>
  );
}

export default function ForecastCard({
  air,
  tab,
  onTabChange,
}: {
  air: AirApiResponse;
  tab: "hourly" | "daily";
  onTabChange: (t: "hourly" | "daily") => void;
}) {
  const narrow = useNarrow();
  const reduceMotion = useReducedMotion();
  const { rows, nowIndex } = useMemo(() => prepHourly(air), [air]);
  const dailyRows = useMemo(() => prepDaily(air), [air]);

  const tickEvery = narrow ? 12 : 6;
  const tickIndices = useMemo(
    () => rows.filter((r) => istParts(r.dt).hour % tickEvery === 0).map((r) => r.idx),
    [rows, tickEvery],
  );
  const tickFormatter = (idx: number) => {
    const r = rows[idx];
    if (!r) return "";
    const h = istParts(r.dt).hour;
    return h === 0 ? formatDay(r.dt) : `${String(h).padStart(2, "0")}:00`;
  };

  const nowValue = rows[nowIndex]?.aqi ?? null;
  const forecastRows = rows.slice(nowIndex + 1).filter((r) => r.aqi != null);
  const peak = forecastRows.reduce<HourlyRow | null>(
    (best, r) => (best == null || (r.aqi as number) > (best.aqi as number) ? r : best),
    null,
  );

  const summary =
    tab === "hourly"
      ? nowValue != null
        ? `AQI ${nowValue} now.${
            peak
              ? ` Highest in the next 48 hours is ${peak.aqi} (${
                  CATEGORIES[categoryOf(peak.aqi as number)].name
                }) around ${formatDay(peak.dt)} ${formatHM(peak.dt)}.`
              : ""
          } Dashed line is forecast.`
        : "Not enough data for a forecast right now."
      : "Solid bars are measured days, pale bars are forecast days. Monthly and yearly views are not offered: the free API does not provide that range.";

  return (
    <div className="p-5 pb-3 min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <h3 className="font-bold text-[1.05rem]">Air quality forecast</h3>
        <div
          className="inline-flex bg-tint border border-line rounded-full p-[3px]"
          role="group"
          aria-label="Forecast range"
        >
          {(["hourly", "daily"] as const).map((t) => (
            <button
              key={t}
              type="button"
              aria-pressed={tab === t}
              onClick={() => onTabChange(t)}
              className={`text-xs font-semibold px-4 py-1.5 rounded-full capitalize cursor-pointer ${
                tab === t ? "bg-white text-ink shadow-sm" : "text-muted"
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>
      <div className="relative h-[236px] mt-2.5 pr-3" role="img" aria-label={summary}>
        <ResponsiveContainer width="100%" height="100%">
          {tab === "hourly" ? (
            <LineChart data={rows} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke="#EEF1F5" />
              <XAxis
                dataKey="idx"
                type="number"
                domain={[0, rows.length - 1]}
                ticks={tickIndices}
                tickFormatter={tickFormatter}
                tick={{ fontSize: 11, fontFamily: "var(--font-mono)", fill: "#6A7280" }}
                axisLine={{ stroke: "#E4E8EE" }}
                tickLine={false}
              />
              <YAxis
                domain={[0, 500]}
                ticks={[0, 100, 200, 300, 400, 500]}
                tick={{ fontSize: 11, fontFamily: "var(--font-mono)", fill: "#6A7280" }}
                axisLine={false}
                tickLine={false}
                width={32}
                label={{ value: "Indian AQI", angle: -90, position: "insideLeft", fill: "#6A7280", fontSize: 11 }}
              />
              <Tooltip content={<HourlyTooltip />} />
              <ReferenceLine x={nowIndex} stroke="rgba(20,24,31,.35)" strokeDasharray="3 4" />
              <Line
                type="monotone"
                dataKey="aqi"
                stroke="rgba(20,24,31,.16)"
                strokeWidth={6.5}
                dot={false}
                isAnimationActive={!reduceMotion}
                animationDuration={600}
              />
              <Line
                type="monotone"
                dataKey="measured"
                stroke="#4F46E5"
                strokeWidth={3.2}
                dot={<CategoryDot />}
                isAnimationActive={!reduceMotion}
                animationDuration={600}
              />
              <Line
                type="monotone"
                dataKey="forecast"
                stroke="#4F46E5"
                strokeWidth={3.2}
                strokeDasharray="6 5"
                dot={<CategoryDot />}
                isAnimationActive={!reduceMotion}
                animationDuration={600}
              />
            </LineChart>
          ) : (
            <BarChart data={dailyRows} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke="#EEF1F5" />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 11, fontFamily: "var(--font-mono)", fill: "#6A7280" }}
                axisLine={{ stroke: "#E4E8EE" }}
                tickLine={false}
              />
              <YAxis
                domain={[0, 500]}
                ticks={[0, 100, 200, 300, 400, 500]}
                tick={{ fontSize: 11, fontFamily: "var(--font-mono)", fill: "#6A7280" }}
                axisLine={false}
                tickLine={false}
                width={32}
              />
              <Tooltip content={<DailyTooltip />} />
              <Bar
                dataKey="aqi"
                radius={[6, 6, 0, 0]}
                maxBarSize={46}
                isAnimationActive={!reduceMotion}
                animationDuration={600}
              >
                {dailyRows.map((d) => (
                  <Cell
                    key={d.dt}
                    fill={colorOf(d.aqi)}
                    fillOpacity={d.forecast ? 0.55 : 1}
                    stroke="rgba(20,24,31,.4)"
                  />
                ))}
              </Bar>
            </BarChart>
          )}
        </ResponsiveContainer>
        <CategoryStrip />
      </div>
      <p className="font-mono text-xs text-muted mt-1.5 min-h-[1.5em]">{summary}</p>
    </div>
  );
}
