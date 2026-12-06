"use client";
import { BREAKPOINTS, CATEGORIES, POLLUTANT_KEYS, type PollutantKey } from "@/lib/aqi";
import type { AirApiResponse } from "@/lib/types";
import { formatValue } from "@/lib/format";

export default function PollutantsTable({
  air,
  onSelect,
}: {
  air: AirApiResponse;
  onSelect: (key: PollutantKey) => void;
}) {
  const { subs } = air.current.aqi;
  const no = air.current.components.no;

  return (
    <section id="air" aria-labelledby="h-air" className="scroll-mt-4">
      <div className="mb-4 max-w-[64ch]">
        <h2 id="h-air" className="font-extrabold text-[1.6rem] tracking-tight">
          All pollutants
        </h2>
        <p className="text-muted mt-1.5">
          Latest hour for this place. The bar is the sub-index from 0 to 500. Click a row to
          see how it was worked out.
        </p>
      </div>
      <div className="bg-card border border-line rounded-[20px] shadow-[0_8px_30px_rgba(20,24,31,0.05)] px-3 sm:px-6">
        {POLLUTANT_KEYS.map((key) => {
          const entry = subs[key];
          const b = BREAKPOINTS[key];
          if (!entry) {
            return (
              <div
                key={key}
                className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 items-center py-3.5 border-b border-line last:border-0 text-muted"
              >
                <span className="font-bold text-base">
                  {b.label}
                  <small className="block font-normal font-mono text-xs text-muted">{b.full}</small>
                </span>
                <span className="font-mono text-xs">fewer than 16 hours of data</span>
              </div>
            );
          }
          const { sub } = entry;
          const now = air.current.components[key];
          return (
            <button
              key={key}
              type="button"
              onClick={() => onSelect(key)}
              className="w-full grid grid-cols-[minmax(0,1fr)_auto] sm:grid-cols-[11rem_9rem_minmax(0,1fr)_11rem] gap-2 sm:gap-5 items-center text-left py-3.5 border-b border-line last:border-0 hover:bg-tint rounded cursor-pointer"
            >
              <span className="font-bold text-base">
                {b.label}
                <small className="block font-normal font-mono text-xs text-muted">{b.full}</small>
              </span>
              <span className="font-mono font-semibold text-base tabular-nums text-right sm:text-left">
                {now != null ? formatValue(key, now) : "–"}{" "}
                <small className="font-mono text-xs text-muted">{b.unit}</small>
              </span>
              <span
                className="hidden sm:block h-2 bg-[#E9EDF2] rounded-full relative overflow-hidden"
                aria-hidden="true"
              >
                <i
                  className="absolute left-0 top-0 bottom-0 rounded-full"
                  style={{
                    width: `${Math.max(1.5, sub.value / 5)}%`,
                    background: CATEGORIES[sub.k].color,
                    boxShadow: "inset 0 0 0 1px rgba(20,24,31,.18)",
                  }}
                />
              </span>
              <span className="col-span-2 sm:col-span-1 font-semibold text-sm whitespace-nowrap">
                <b className="font-mono font-bold text-base mr-2">{sub.value}</b>
                <i
                  className="inline-block w-3 h-3 rounded-full border border-black/40 mr-1.5 align-[-1px]"
                  style={{ background: CATEGORIES[sub.k].color }}
                  aria-hidden="true"
                />
                {CATEGORIES[sub.k].name}
              </span>
            </button>
          );
        })}
        {no != null && (
          <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 items-center py-3.5 text-muted">
            <span className="font-bold text-base">
              NO<small className="block font-normal font-mono text-xs text-muted">nitric oxide</small>
            </span>
            <span className="font-mono text-xs">
              {no.toFixed(1)} µg/m³ · measured, not part of the Indian AQI
            </span>
          </div>
        )}
      </div>
    </section>
  );
}
