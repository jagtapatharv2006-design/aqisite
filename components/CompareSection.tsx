"use client";
import { useState } from "react";
import { BREAKPOINTS, CATEGORIES, POLLUTANT_KEYS, categoryOf } from "@/lib/aqi";
import { DEFAULT_PLACE, type Place } from "@/lib/place";
import { useAir } from "@/hooks/useAir";
import { formatValue } from "@/lib/format";
import PlaceSearch from "./PlaceSearch";
import type { AirApiResponse } from "@/lib/types";

const DELHI: Place = {
  name: "Delhi",
  state: "NCT of Delhi",
  country: "IN",
  lat: 28.6517178,
  lon: 77.2219388,
};

function useCompareSide(initial: Place) {
  const [place, setPlace] = useState(initial);
  const { data, error } = useAir(place.lat, place.lon);
  return { place, setPlace, data, error };
}

function Column({ place, data }: { place: Place; data: AirApiResponse | null }) {
  if (!data) return <div className="text-muted text-sm">Loading…</div>;
  const { aqi, valid, dominant } = data.current.aqi;
  const k = aqi != null ? categoryOf(aqi) : null;
  return (
    <div>
      <h3 className="font-bold text-[1.2rem]">{place.name}</h3>
      {valid && aqi != null && k != null ? (
        <>
          <div
            className="font-extrabold tracking-[-0.04em] tabular-nums"
            style={{ fontSize: "clamp(3.6rem,9vw,5.6rem)", lineHeight: 0.95, margin: "6px 0 10px" }}
          >
            {aqi}
          </div>
          <div
            className="h-2.5 rounded-full border border-black/30"
            style={{ background: CATEGORIES[k].color }}
            aria-hidden="true"
          />
          <p className="font-bold text-[0.9375rem] mt-2">{CATEGORIES[k].name}</p>
          <p className="font-mono text-sm mt-1">
            mostly {dominant ? BREAKPOINTS[dominant].label : "–"}
          </p>
        </>
      ) : (
        <p className="text-muted mt-2">Not enough data for an AQI.</p>
      )}
    </div>
  );
}

export default function CompareSection() {
  const a = useCompareSide(DEFAULT_PLACE);
  const b = useCompareSide(DELHI);

  let sentence = "";
  if (a.error || b.error) {
    sentence = "Could not load one of these places right now.";
  } else if (a.data && b.data) {
    const aAqi = a.data.current.aqi.aqi;
    const bAqi = b.data.current.aqi.aqi;
    if (a.place.lat === b.place.lat && a.place.lon === b.place.lon) {
      sentence = "Pick two different places to compare.";
    } else if (aAqi == null || bAqi == null) {
      sentence = "Not enough data to compare right now.";
    } else {
      const aHigher = aAqi >= bAqi;
      const hiPlace = aHigher ? a.place.name : b.place.name;
      const loPlace = aHigher ? b.place.name : a.place.name;
      const hiAqi = aHigher ? aAqi : bAqi;
      const loAqi = aHigher ? bAqi : aAqi;
      const hiDominant = aHigher ? a.data.current.aqi.dominant : b.data.current.aqi.dominant;
      const ratio = hiAqi / loAqi;
      sentence =
        ratio < 1.1
          ? `${a.place.name} and ${b.place.name} have about the same air right now.`
          : `${hiPlace}'s AQI is ${ratio.toFixed(1)} times ${loPlace}'s, driven by ${
              hiDominant ? BREAKPOINTS[hiDominant].label : "–"
            }.`;
    }
  }

  return (
    <section id="compare" aria-labelledby="h-cmp" className="scroll-mt-4">
      <div className="mb-4 max-w-[64ch]">
        <h2 id="h-cmp" className="font-extrabold text-[1.6rem] tracking-tight">
          Compare two cities
        </h2>
        <p className="text-muted mt-1.5">
          Bars are sub-indices on the 0 to 500 scale. Concentrations are the latest hour.
        </p>
      </div>
      <div className="bg-card border border-line rounded-[20px] shadow-[0_8px_30px_rgba(20,24,31,0.05)] p-6">
        <div className="flex flex-wrap gap-3.5 mb-6">
          <PlaceSearch
            placeholder={`City A (${a.place.name})`}
            onSelect={a.setPlace}
            className="w-full sm:w-64"
          />
          <PlaceSearch
            placeholder={`City B (${b.place.name})`}
            onSelect={b.setPlace}
            className="w-full sm:w-64"
          />
        </div>
        <div className="grid grid-cols-2 gap-5 sm:gap-10">
          <Column place={a.place} data={a.data} />
          <Column place={b.place} data={b.data} />
        </div>
        {sentence && <p className="font-bold text-[1.15rem] leading-[1.4] my-6 max-w-[46ch]">{sentence}</p>}
        {a.data && b.data && (
          <div>
            {POLLUTANT_KEYS.map((key) => {
              const ea = a.data!.current.aqi.subs[key];
              const eb = b.data!.current.aqi.subs[key];
              if (!ea || !eb) return null;
              const sides = [
                { entry: ea, now: a.data!.current.components[key] },
                { entry: eb, now: b.data!.current.components[key] },
              ];
              return (
                <div
                  key={key}
                  className="grid grid-cols-[4rem_minmax(0,1fr)_minmax(0,1fr)] sm:grid-cols-[5rem_minmax(0,1fr)_minmax(0,1fr)] gap-3 sm:gap-7 py-3 border-t border-line items-center"
                >
                  <span className="font-bold text-[0.9375rem]">{BREAKPOINTS[key].label}</span>
                  {sides.map(({ entry, now }, i) => (
                    <div key={i} className="font-mono text-[0.8125rem] tabular-nums">
                      <b className="font-semibold text-[0.9375rem]">{entry.sub.value}</b> ·{" "}
                      {now != null ? formatValue(key, now) : "–"} {BREAKPOINTS[key].unit}
                      <span
                        className="block h-2 bg-[#E9EDF2] rounded-full relative overflow-hidden mt-1.5"
                        aria-hidden="true"
                      >
                        <i
                          className="absolute left-0 top-0 bottom-0 rounded-full"
                          style={{
                            width: `${Math.max(1.5, entry.sub.value / 5)}%`,
                            background: CATEGORIES[entry.sub.k].color,
                          }}
                        />
                      </span>
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
