"use client";
import { BREAKPOINTS, CATEGORIES, POLLUTANT_KEYS, type PollutantKey } from "@/lib/aqi";
import type { AirApiResponse, WaqiReference } from "@/lib/types";
import { formatHM, formatValue } from "@/lib/format";

export default function MethodSection({
  air,
  selected,
  onSelect,
  waqiReference,
}: {
  air: AirApiResponse;
  selected: PollutantKey | null;
  onSelect: (key: PollutantKey) => void;
  waqiReference?: WaqiReference | null;
}) {
  const { subs, count, dominant, aqi } = air.current.aqi;
  const availableKeys = POLLUTANT_KEYS.filter((k) => subs[k]);
  const key = selected && subs[selected] ? selected : dominant ?? availableKeys[0] ?? null;
  const entry = key ? subs[key] : undefined;

  return (
    <section id="how" aria-labelledby="h-how" className="scroll-mt-4">
      <div className="mb-4 max-w-[64ch]">
        <h2 id="h-how" className="font-extrabold text-[1.6rem] tracking-tight">
          How this number was calculated
        </h2>
        <p className="text-muted mt-1.5">
          The CPCB method gives each pollutant a sub-index by interpolating inside its band.
          The overall AQI is the largest sub-index.
        </p>
        {waqiReference && (
          <p className="text-muted mt-1.5 text-[0.8125rem]">
            Right now the big number on the gauge above is a live reading from the nearest
            official CPCB station ({waqiReference.stationName}), sourced via the World Air
            Quality Index Project (WAQI) — that number is WAQI&apos;s own figure, not computed
            by Hawa, and not on the 0–500 CPCB scale described below. The method below is
            what produces Hawa&apos;s own estimate, shown as the smaller number next to it.
          </p>
        )}
      </div>
      <div className="bg-card border border-line rounded-[20px] shadow-[0_8px_30px_rgba(20,24,31,0.05)] p-6">
        {!key || !entry ? (
          <p className="text-muted">Not enough pollutant data for this place right now.</p>
        ) : (
          <MethodBody
            air={air}
            pollutantKey={key}
            availableKeys={availableKeys}
            onSelect={onSelect}
            count={count}
            dominant={dominant}
            aqi={aqi}
          />
        )}
      </div>
    </section>
  );
}

function MethodBody({
  air,
  pollutantKey: key,
  availableKeys,
  onSelect,
  count,
  dominant,
  aqi,
}: {
  air: AirApiResponse;
  pollutantKey: PollutantKey;
  availableKeys: PollutantKey[];
  onSelect: (key: PollutantKey) => void;
  count: number;
  dominant: PollutantKey | null;
  aqi: number | null;
}) {
  const { subs } = air.current.aqi;
  const entry = subs[key]!;
  const b = BREAKPOINTS[key];
  const u = entry.sub;
  const c = entry.agg.v;
  const fmt = (v: number) => (key === "co" ? String(Number(v.toFixed(1))) : String(v));

  return (
    <>
      <div className="flex flex-wrap gap-1.5 mb-5" role="group" aria-label="Choose a pollutant">
        {availableKeys.map((k) => (
          <button
            key={k}
            type="button"
            aria-pressed={k === key}
            onClick={() => onSelect(k)}
            className={`text-[0.8125rem] font-semibold px-3.5 py-1.5 rounded-full cursor-pointer border ${
              k === key
                ? "bg-ink border-ink text-white"
                : "bg-tint border-line text-muted hover:text-ink"
            }`}
          >
            {BREAKPOINTS[k].label} · {subs[k]!.sub.value}
          </button>
        ))}
      </div>
      <div className="grid md:grid-cols-[1.05fr_1fr] gap-7 md:gap-10">
        <div>
          <div className="mb-5">
            <h4 className="font-semibold text-[0.6875rem] text-muted uppercase tracking-[0.08em] mb-2">
              1 · Average
            </h4>
            <p className="max-w-[56ch]">
              {b.label} is averaged over its CPCB window: the <b>{b.window}</b>. For this hour
              the average is <b>{formatValue(key, c)} {b.unit}</b>.
              {b.kind === "max8" && entry.agg.from != null && entry.agg.to != null && (
                <> The highest 8-hour block ran {formatHM(entry.agg.from)} to {formatHM(entry.agg.to)} IST.</>
              )}
              {key === "co" && (
                <> OpenWeather reports CO in µg/m³, so {entry.agg.raw.toFixed(0)} µg/m³ ÷ 1000 = {c.toFixed(2)} mg/m³.</>
              )}
            </p>
          </div>
          <div>
            <h4 className="font-semibold text-[0.6875rem] text-muted uppercase tracking-[0.08em] mb-2">
              2 · Find the band
            </h4>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr>
                    <th className="text-left font-medium text-[0.6875rem] text-muted py-1.5 px-2.5 border-b border-ink whitespace-nowrap">
                      Category
                    </th>
                    <th className="text-left font-medium text-[0.6875rem] text-muted py-1.5 px-2.5 border-b border-ink whitespace-nowrap">
                      {b.label} ({b.unit})
                    </th>
                    <th className="text-left font-medium text-[0.6875rem] text-muted py-1.5 px-2.5 border-b border-ink whitespace-nowrap">
                      Sub-index
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {b.bands.map((bd, k2) => (
                    <tr
                      key={k2}
                      className={k2 === u.k ? "bg-soft font-bold" : undefined}
                      style={k2 === u.k ? { boxShadow: "inset 4px 0 0 #4F46E5" } : undefined}
                    >
                      <td className="py-2.5 px-2.5 border-b border-line tabular-nums whitespace-nowrap">
                        <i
                          className="inline-block w-3 h-3 rounded-full border border-black/40 mr-1.5 align-[-1px]"
                          style={{ background: CATEGORIES[k2].color }}
                          aria-hidden="true"
                        />
                        {CATEGORIES[k2].name}
                        {k2 === u.k && (
                          <span className="font-mono text-[0.6875rem] text-accent-d ml-1.5">
                            ← your value
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-2.5 border-b border-line font-mono tabular-nums whitespace-nowrap">
                        {k2 === 5 ? `${fmt(bd[0])}+` : `${fmt(bd[0])}–${fmt(bd[1])}`}
                      </td>
                      <td className="py-2.5 px-2.5 border-b border-line font-mono tabular-nums whitespace-nowrap">
                        {CATEGORIES[k2].lo}–{CATEGORIES[k2].hi}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {u.gap && (
              <p className="font-mono text-xs text-muted leading-[1.55] mt-3 max-w-[62ch]">
                {formatValue(key, c)} falls between two listed bands, so it goes into the higher
                band.
              </p>
            )}
          </div>
        </div>
        <div>
          <div className="mb-5">
            <h4 className="font-semibold text-[0.6875rem] text-muted uppercase tracking-[0.08em] mb-2">
              3 · Interpolate inside the band
            </h4>
            <div className="font-mono text-sm leading-[1.8] bg-tint border border-line rounded-xl px-4 py-3.5 overflow-x-auto">
              I<sub>p</sub> = (I<sub>Hi</sub> − I<sub>Lo</sub>) / (BP<sub>Hi</sub> − BP<sub>Lo</sub>)
              × (C<sub>p</sub> − BP<sub>Lo</sub>) + I<sub>Lo</sub>
              <br />
              = ({u.ih} − {u.il}) / ({fmt(u.bh)} − {fmt(u.bl)}) × ({formatValue(key, c)} −{" "}
              {fmt(u.bl)}) + {u.il}
              <span className="block mt-1 text-[0.9375rem]">
                <b>
                  = {u.raw.toFixed(1)} → sub-index {u.capped ? "500+" : u.value}
                </b>
              </span>
            </div>
          </div>
          <div>
            <h4 className="font-semibold text-[0.6875rem] text-muted uppercase tracking-[0.08em] mb-2">
              4 · Pick the highest
            </h4>
            <div className="flex flex-wrap gap-1.5 mb-3.5">
              {availableKeys.map((k2) => (
                <span
                  key={k2}
                  className={`font-mono text-[0.8125rem] border rounded-full px-2.5 py-1 ${
                    k2 === dominant ? "border-2 border-ink bg-white font-semibold" : "border-line bg-tint"
                  }`}
                >
                  {BREAKPOINTS[k2].label} {subs[k2]!.sub.value}
                </span>
              ))}
            </div>
            <p className="font-extrabold text-[1.35rem] leading-[1.3] tracking-[-0.01em]">
              AQI = highest sub-index = {aqi}, from {dominant ? BREAKPOINTS[dominant].label : "–"}.
            </p>
            <p className="font-mono text-xs text-muted leading-[1.55] mt-3 max-w-[62ch]">
              An AQI needs at least 3 pollutants, one of them PM₂.₅ or PM₁₀. This hour has{" "}
              {count} of 7.
            </p>
            <p className="font-mono text-xs text-muted leading-[1.55] mt-3 max-w-[62ch]">
              Assumption: the CPCB table leaves the Severe band open-ended (&ldquo;
              {fmt(b.bands[5][0])}+&rdquo;). Hawa uses {fmt(b.bands[5][1])} {b.unit} as its upper
              edge to interpolate, and caps the result at 500.
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
