"use client";
import { useEffect, useRef, useState } from "react";
import { BREAKPOINTS, CATEGORIES, categoryOf } from "@/lib/aqi";
import type { AirApiResponse, WaqiReference } from "@/lib/types";
import type { Place } from "@/lib/place";
import { formatHM } from "@/lib/format";
import { useReducedMotion } from "@/hooks/useReducedMotion";

function arcPath(cx: number, cy: number, r: number, a0: number, a1: number) {
  const q = (d: number) => (d * Math.PI) / 180;
  const x0 = cx + r * Math.cos(q(a0));
  const y0 = cy - r * Math.sin(q(a0));
  const x1 = cx + r * Math.cos(q(a1));
  const y1 = cy - r * Math.sin(q(a1));
  return `M${x0.toFixed(2)} ${y0.toFixed(2)} A${r} ${r} 0 0 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
}

const BAND_LO = [0, 50, 100, 200, 300, 400];

export default function GaugeCard({
  place,
  air,
  focus,
  onBack,
  waqiReference,
}: {
  place: Place;
  air: AirApiResponse;
  focus?: { name: string } | null;
  onBack?: () => void;
  waqiReference?: WaqiReference | null;
}) {
  const { aqi, valid, dominant } = air.current.aqi;
  const reduceMotion = useReducedMotion();
  const [display, setDisplay] = useState(0);
  const displayRef = useRef(0); // written only from effects/RAF below, never during render

  useEffect(() => {
    if (aqi == null) return;
    if (reduceMotion) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setDisplay(aqi);
      displayRef.current = aqi;
      return;
    }
    // Animates from whatever is currently shown, not just from 0 — so a live background
    // refresh that changes the AQI re-animates too, instead of only the first load.
    const from = displayRef.current;
    const t0 = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / 500);
      const eased = 1 - Math.pow(1 - p, 3);
      const next = Math.round(from + (aqi - from) * eased);
      displayRef.current = next;
      setDisplay(next);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [aqi, reduceMotion]);

  const k = aqi != null ? categoryOf(aqi) : 0;
  const lo = BAND_LO[k];
  const frac =
    aqi != null ? Math.max(0, Math.min(1, (aqi - lo) / (CATEGORIES[k].hi - lo))) : 0;
  const knobDeg = k * 30 + frac * 30;

  return (
    <div className="p-6 pb-5 border-b md:border-b-0 md:border-r border-line flex flex-col items-center text-center bg-tint">
      <h2 className="font-bold text-xl tracking-tight">{focus ? focus.name : place.name}</h2>
      <p className="text-muted text-[0.8125rem] mt-0.5">
        {focus ? `${place.name} · sample point` : [place.state, place.country].filter(Boolean).join(", ")}
      </p>
      {focus && onBack && (
        <button
          type="button"
          onClick={onBack}
          className="font-semibold text-xs text-accent bg-transparent border-0 cursor-pointer mt-1 py-0.5"
        >
          ← Back to whole city
        </button>
      )}
      <svg
        viewBox="0 0 200 120"
        className="w-[220px] my-3.5 overflow-visible"
        role="img"
        aria-label={`${focus ? focus.name : place.name}: Indian AQI ${aqi ?? "unavailable"}${
          aqi != null ? `, ${CATEGORIES[k].name}` : ""
        }`}
      >
        {CATEGORIES.map((c, i) => (
          <path
            key={c.name}
            d={arcPath(100, 100, 80, 180 - 30 * i - 1, 180 - 30 * (i + 1) + 1)}
            fill="none"
            stroke={c.color}
            strokeWidth={13}
          />
        ))}
        <g
          style={{
            transform: `rotate(${knobDeg}deg)`,
            transformOrigin: "100px 100px",
            transition: reduceMotion ? undefined : "transform .6s cubic-bezier(.2,.8,.2,1)",
          }}
        >
          <circle cx={20} cy={100} r={9.5} fill="#fff" stroke="#14181F" strokeWidth={3} />
        </g>
        <text
          x={100}
          y={98}
          textAnchor="middle"
          fill="#14181F"
          fontWeight={800}
          style={{ fontSize: 46, letterSpacing: "-0.03em", fontVariantNumeric: "tabular-nums" }}
        >
          {aqi != null ? display : "–"}
        </text>
        <text
          x={100}
          y={115}
          textAnchor="middle"
          fill="#6A7280"
          fontWeight={600}
          style={{ fontSize: 11, letterSpacing: ".08em" }}
        >
          AQI
        </text>
      </svg>
      {valid && aqi != null ? (
        <>
          <p className="inline-flex items-center gap-1.5 bg-white border border-line rounded-full px-3.5 py-[5px] font-bold text-[0.8125rem]">
            <i
              className="inline-block w-3 h-3 rounded-full border border-black/40"
              style={{ background: CATEGORIES[k].color }}
              aria-hidden="true"
            />
            {CATEGORIES[k].name}
          </p>
          <p className="font-mono text-xs text-muted mt-2.5">
            {dominant ? `Mostly ${BREAKPOINTS[dominant].label}` : ""} ·{" "}
            {formatHM(air.current.dt)} IST
          </p>
          {waqiReference && (
            <p className="font-mono text-[0.6875rem] text-muted leading-[1.5] mt-2.5 pt-2.5 border-t border-line max-w-[24ch]">
              Official reference ·{" "}
              {waqiReference.stationUrl ? (
                <a
                  href={waqiReference.stationUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline"
                >
                  {waqiReference.stationName}
                </a>
              ) : (
                waqiReference.stationName
              )}
              : AQI {waqiReference.aqi} (WAQI&apos;s scale, not CPCB)
            </p>
          )}
        </>
      ) : (
        <p className="font-mono text-xs text-muted mt-2.5 max-w-[22ch]">
          Not enough data for an AQI right now ({air.current.aqi.count} of 7 pollutants).
        </p>
      )}
    </div>
  );
}
