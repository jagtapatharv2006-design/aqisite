"use client";
import dynamic from "next/dynamic";
import { useMemo, useRef, useState } from "react";
import type { Map as LeafletMap } from "leaflet";
import { BREAKPOINTS, CATEGORIES, POLLUTANT_KEYS, type PollutantKey } from "@/lib/aqi";
import { BUBBLE_POSITIONS, BUBBLE_POSITIONS_MOBILE, bubbleDiameter } from "@/lib/bubble-positions";
import { formatValue } from "@/lib/format";
import type { AirApiResponse, GridPoint } from "@/lib/types";
import type { Place } from "@/lib/place";
import { useGrid } from "@/hooks/useGrid";
import { usePlaces } from "@/hooks/usePlaces";
import { useNarrow } from "@/hooks/useNarrow";
import PlaceSearch from "../PlaceSearch";
import type { MapSamplePoint } from "./HawaMap";

const HawaMap = dynamic(() => import("./HawaMap"), {
  ssr: false,
  loading: () => <div className="absolute inset-0 bg-[#E8EDE7]" aria-hidden="true" />,
});

interface ViewState {
  pol: Record<PollutantKey, boolean>;
  area: boolean;
  samplePoints: boolean;
}

const DEFAULT_VIEW: ViewState = {
  pol: { pm2_5: true, pm10: true, o3: true, no2: true, so2: false, co: false, nh3: false },
  area: true,
  samplePoints: true,
};

function nearestGridAqi(
  point: { lat: number; lon: number },
  grid: GridPoint[] | null,
): number | null {
  if (!grid || grid.length === 0) return null;
  let best: GridPoint | null = null;
  let bestDist = Infinity;
  for (const g of grid) {
    const d = (g.lat - point.lat) ** 2 + (g.lon - point.lon) ** 2;
    if (d < bestDist) {
      bestDist = d;
      best = g;
    }
  }
  return best?.aqi ?? null;
}

function Bubble({ pollutantKey, air, scale }: { pollutantKey: PollutantKey; air: AirApiResponse; scale: number }) {
  const entry = air.current.aqi.subs[pollutantKey];
  if (!entry) return null;
  const b = BREAKPOINTS[pollutantKey];
  const now = air.current.components[pollutantKey];
  const k = entry.sub.k;
  const diameter = bubbleDiameter(entry.sub.value) * scale;
  const pos = (scale < 1 ? BUBBLE_POSITIONS_MOBILE : BUBBLE_POSITIONS)[pollutantKey];

  return (
    <button
      type="button"
      className="absolute flex flex-col items-center justify-center gap-0.5 rounded-full text-center pointer-events-auto cursor-pointer transition-all duration-500 ease-out animate-[bubble-in_0.4s_ease-out]"
      style={{
        left: `${pos[0]}%`,
        top: `${pos[1]}%`,
        width: diameter,
        height: diameter,
        transform: "translate(-50%,-50%)",
        background: "rgba(255,255,255,.86)",
        backdropFilter: "blur(8px)",
        boxShadow: "0 12px 32px rgba(20,24,31,.14), inset 0 0 0 1px rgba(255,255,255,.9)",
        fontSize: diameter * 0.1,
      }}
    >
      <span className="font-bold flex items-center gap-1" style={{ fontSize: "1.05em" }}>
        {b.label}
      </span>
      <span
        className="font-mono font-semibold bg-white border border-line rounded-full"
        style={{ fontSize: "0.8em", padding: "0.05em 0.55em" }}
      >
        <i
          className="inline-block rounded-full border border-black/40 mr-1 align-[-1px]"
          style={{ width: "0.7em", height: "0.7em", background: CATEGORIES[k].color }}
          aria-hidden="true"
        />
        {entry.sub.value}
      </span>
      <span className="font-extrabold tabular-nums" style={{ fontSize: "2.1em", lineHeight: 1, letterSpacing: "-0.03em" }}>
        {now != null ? formatValue(pollutantKey, now) : "–"}
      </span>
      <span className="text-muted" style={{ fontSize: "0.8em" }}>{b.unit}</span>
    </button>
  );
}

export default function MapStage({
  place,
  air,
  focus,
  onPlaceChange,
  onFocusChange,
  detailsHidden,
  onShowDetails,
}: {
  place: Place;
  air: AirApiResponse | null;
  focus: { lat: number; lon: number; name: string } | null;
  onPlaceChange: (place: Place) => void;
  onFocusChange: (focus: { lat: number; lon: number; name: string } | null) => void;
  detailsHidden: boolean;
  onShowDetails: () => void;
}) {
  const narrow = useNarrow(760);
  const { data: grid } = useGrid(place.lat, place.lon);
  const { data: places } = usePlaces(place.lat, place.lon);

  const [view, setView] = useState<ViewState>(DEFAULT_VIEW);
  const [draft, setDraft] = useState<ViewState>(DEFAULT_VIEW);
  const [panelOpen, setPanelOpen] = useState(true);
  const mapRef = useRef<LeafletMap | null>(null);

  const samplePoints: MapSamplePoint[] = useMemo(
    () =>
      (places?.points ?? []).map((p) => ({
        lat: p.lat,
        lon: p.lon,
        name: p.name,
        aqi: nearestGridAqi(p, grid?.points ?? null),
      })),
    [places, grid],
  );
  const selectedSampleIndex = focus
    ? samplePoints.findIndex((p) => p.lat === focus.lat && p.lon === focus.lon)
    : null;

  function openPanel() {
    setDraft(view);
    setPanelOpen(true);
  }
  function applyDraft() {
    setView(draft);
    if (narrow) setPanelOpen(false);
  }
  function cancelDraft() {
    setDraft(view);
    if (narrow) setPanelOpen(false);
  }

  const stageHeight = detailsHidden ? 680 : narrow ? 560 : 580;

  return (
    <div
      className="relative overflow-hidden"
      style={{ height: stageHeight, background: "#E8EDE7" }}
    >
      <HawaMap
        center={[place.lat, place.lon]}
        initialZoom={narrow ? 10 : 12}
        gridPoints={grid?.points ?? null}
        showColourArea={view.area}
        samplePoints={view.samplePoints ? samplePoints : []}
        showSamplePoints={view.samplePoints}
        selectedIndex={selectedSampleIndex}
        onSelectSample={(i) => {
          const p = samplePoints[i];
          if (p) onFocusChange({ lat: p.lat, lon: p.lon, name: p.name });
        }}
        onMapReady={(map) => {
          mapRef.current = map;
        }}
      />

      {air && (
        <div className="absolute inset-0 pointer-events-none z-[500]">
          {POLLUTANT_KEYS.filter((k) => view.pol[k]).map((k) => (
            <Bubble key={k} pollutantKey={k} air={air} scale={narrow ? 0.7 : 1} />
          ))}
        </div>
      )}

      {/* View options */}
      <div
        className={`absolute left-4 w-56 bg-white rounded-2xl shadow-xl z-[600] ${narrow ? "top-[70px]" : "top-4"} ${panelOpen ? "" : "hidden"}`}
        role="group"
        aria-label="View options"
      >
        <div className="flex items-center gap-2 font-semibold text-[0.8125rem] px-4 pt-2.5 pb-2 border-b border-line">
          View options
        </div>
        <div className="py-2">
          <p className="text-[0.8125rem] text-muted px-4 py-1.5">Pollutant</p>
          {POLLUTANT_KEYS.map((k) => (
            <button
              key={k}
              type="button"
              aria-pressed={draft.pol[k]}
              onClick={() => setDraft((d) => ({ ...d, pol: { ...d.pol, [k]: !d.pol[k] } }))}
              className={`flex w-full items-center justify-between bg-transparent px-4 pl-7 py-2 text-left text-[0.8125rem] font-medium cursor-pointer ${
                draft.pol[k] ? "" : "text-[#A3AAB5]"
              } hover:bg-tint`}
            >
              {BREAKPOINTS[k].label}
              <EyeIcon on={draft.pol[k]} />
            </button>
          ))}
        </div>
        <div className="py-2 pt-0 border-t border-line">
          <button
            type="button"
            aria-pressed={draft.area}
            onClick={() => setDraft((d) => ({ ...d, area: !d.area }))}
            className="flex w-full items-center justify-between bg-transparent px-4 py-2 text-left text-[0.8125rem] font-medium cursor-pointer hover:bg-tint"
          >
            AQI colour area (estimate)
            <EyeIcon on={draft.area} />
          </button>
          <button
            type="button"
            aria-pressed={draft.samplePoints}
            onClick={() => setDraft((d) => ({ ...d, samplePoints: !d.samplePoints }))}
            className="flex w-full items-center justify-between bg-transparent px-4 py-2 text-left text-[0.8125rem] font-medium cursor-pointer hover:bg-tint"
          >
            Sample points
            <EyeIcon on={draft.samplePoints} />
          </button>
        </div>
        <div className="flex justify-center gap-2.5 px-4 py-2.5 border-t border-line">
          <button
            type="button"
            onClick={cancelDraft}
            className="text-xs font-semibold rounded-full px-4 py-1.5 border border-line bg-white cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={applyDraft}
            className="text-xs font-semibold rounded-full px-4 py-1.5 border border-accent bg-accent text-white cursor-pointer"
          >
            Apply
          </button>
        </div>
      </div>

      {!panelOpen && (
        <button
          type="button"
          onClick={openPanel}
          aria-label="Show view options"
          aria-expanded={false}
          className="absolute left-4 bottom-4 w-11 h-11 rounded-full bg-white shadow-lg grid place-items-center z-[600] cursor-pointer"
        >
          <EyeIcon on />
        </button>
      )}

      {/* Search */}
      <div
        className={`absolute z-[600] ${narrow ? "left-3 right-3 top-3" : "right-4 top-4 w-[min(320px,calc(100%-32px))]"}`}
      >
        <PlaceSearch placeholder={`Search a city (currently ${place.name})`} onSelect={onPlaceChange} />
      </div>

      {/* Zoom */}
      <div className={`absolute right-4 flex flex-col gap-2.5 z-[600] ${narrow ? "bottom-[70px]" : "top-1/2 -translate-y-1/2"}`}>
        <button
          type="button"
          aria-label="Zoom in"
          onClick={() => mapRef.current?.zoomIn()}
          className="w-11 h-11 rounded-full bg-white shadow-lg grid place-items-center text-2xl leading-none cursor-pointer"
        >
          +
        </button>
        <button
          type="button"
          aria-label="Zoom out"
          onClick={() => mapRef.current?.zoomOut()}
          className="w-11 h-11 rounded-full bg-white shadow-lg grid place-items-center text-2xl leading-none cursor-pointer"
        >
          −
        </button>
      </div>

      {focus && (
        <button
          type="button"
          onClick={() => onFocusChange(null)}
          className={`absolute left-1/2 -translate-x-1/2 z-[600] bg-white shadow-lg rounded-full px-4 py-2 text-[0.8125rem] font-semibold cursor-pointer ${
            detailsHidden ? "bottom-16" : "bottom-4"
          }`}
        >
          ← Back to {place.name}
        </button>
      )}

      {detailsHidden && (
        <button
          type="button"
          onClick={onShowDetails}
          className="absolute left-1/2 -translate-x-1/2 bottom-4 z-[600] bg-white shadow-lg rounded-full px-4 py-2 text-[0.8125rem] font-semibold cursor-pointer"
        >
          Show details
        </button>
      )}

      <p className="absolute right-4 bottom-2.5 font-mono text-[0.6875rem] text-[#56606C] bg-white/80 px-2 py-0.5 rounded-full z-[600]">
        {view.area ? "AQI colour area is an estimate" : "Sample points are estimates"}
      </p>
    </div>
  );
}

function EyeIcon({ on }: { on: boolean }) {
  return on ? (
    <svg viewBox="0 0 24 24" width={18} height={18} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
      <circle cx={12} cy={12} r={3} />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" width={18} height={18} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2 12s3.6-7 10-7c2 0 3.8.7 5.3 1.7M22 12s-3.6 7-10 7c-2 0-3.8-.7-5.3-1.7" />
      <path d="M3 3l18 18" />
    </svg>
  );
}
