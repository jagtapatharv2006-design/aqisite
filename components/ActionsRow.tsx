"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { CATEGORIES, categoryOf } from "@/lib/aqi";
import { HEALTH_TIPS } from "@/lib/health-tips";
import type { Place } from "@/lib/place";
import type { AirApiResponse } from "@/lib/types";
import { useWatchlist } from "@/hooks/useWatchlist";
import { useAlert, type AlertConfig } from "@/hooks/useAlert";

type PopKey = "watch" | "bell" | "health" | null;
const placeOptionValue = (p: Place) => `${p.lat},${p.lon}`;

function PlusIcon() {
  return (
    <svg viewBox="0 0 24 24" width={16} height={16} fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" aria-hidden="true">
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}
function CheckIcon() {
  return (
    <svg viewBox="0 0 24 24" width={16} height={16} fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  );
}
function BellIcon() {
  return (
    <svg viewBox="0 0 24 24" width={18} height={18} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M18 8a6 6 0 10-12 0c0 7-3 8-3 8h18s-3-1-3-8" />
      <path d="M13.7 20a2 2 0 01-3.4 0" />
    </svg>
  );
}
function ShareIcon() {
  return (
    <svg viewBox="0 0 24 24" width={18} height={18} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx={18} cy={5} r={2.5} />
      <circle cx={6} cy={12} r={2.5} />
      <circle cx={18} cy={19} r={2.5} />
      <path d="M8.2 10.8l7.6-4.4M8.2 13.2l7.6 4.4" />
    </svg>
  );
}
function HeartIcon() {
  return (
    <svg viewBox="0 0 24 24" width={16} height={16} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 20s-7-4.4-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.6-7 10-7 10z" />
    </svg>
  );
}
function XIcon() {
  return (
    <svg viewBox="0 0 24 24" width={18} height={18} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden="true">
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  );
}

export default function ActionsRow({
  place,
  air,
  onNavigate,
  onClose,
}: {
  place: Place;
  air: AirApiResponse;
  onNavigate: (place: Place) => void;
  onClose: () => void;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [openPop, setOpenPop] = useState<PopKey>(null);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const [alertPlace, setAlertPlace] = useState<Place>(place);
  const [alertLimit, setAlertLimit] = useState(150);
  const [alertStatus, setAlertStatus] = useState<string | null>(null);
  const [notifStatus, setNotifStatus] = useState<string | null>(null);
  const wasAboveRef = useRef(false);

  const watchlist = useWatchlist();
  const alert = useAlert();

  function showToast(message: string) {
    setToast(message);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 6000);
  }

  function togglePop(key: Exclude<PopKey, null>) {
    setOpenPop((cur) => (cur === key ? null : key));
  }

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpenPop(null);
    }
    function onClickOutside(e: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpenPop(null);
    }
    document.addEventListener("keydown", onKey);
    document.addEventListener("click", onClickOutside);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("click", onClickOutside);
    };
  }, []);

  async function checkAlert(cfg: AlertConfig) {
    try {
      const res = await fetch(`/api/air?lat=${cfg.place.lat}&lon=${cfg.place.lon}`);
      const body = await res.json();
      const aqi: number | null = body?.current?.aqi?.aqi ?? null;
      if (aqi == null) {
        setAlertStatus(`Not enough data for ${cfg.place.name} right now.`);
        return;
      }
      const above = aqi >= cfg.limit;
      setAlertStatus(
        `Watching ${cfg.place.name} for AQI ${cfg.limit} or higher. Right now it is ${aqi}, ${
          above ? "above" : "below"
        } your limit.`,
      );
      if (above && !wasAboveRef.current) {
        const msg = `${cfg.place.name}'s AQI is ${aqi}, at or above your limit of ${cfg.limit}.`;
        showToast(msg);
        alert.notify(msg);
      }
      wasAboveRef.current = above;
    } catch {
      // a failed background check shouldn't surface as a page-level error
    }
  }

  useEffect(() => {
    wasAboveRef.current = false; // a new target place/limit starts its own above/below tracking
    if (!alert.config) return;
    // checkAlert's setState calls all happen after an `await`, i.e. in a later microtask —
    // not synchronously within this effect — but the linter can't see across that boundary.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    checkAlert(alert.config);
    const id = setInterval(() => alert.config && checkAlert(alert.config), 60000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [alert.config?.place.lat, alert.config?.place.lon, alert.config?.limit]);

  const alertOptions = useMemo(() => {
    const alreadySaved = watchlist.list.some((p) => p.lat === place.lat && p.lon === place.lon);
    const base = [...watchlist.list];
    if (!alreadySaved) base.unshift(place);
    return base;
  }, [watchlist.list, place]);

  function openBell() {
    setAlertPlace(alert.config?.place ?? place);
    setAlertLimit(alert.config?.limit ?? 150);
    togglePop("bell");
  }

  function saveAlert() {
    const limit = Math.max(1, Math.min(500, Math.round(alertLimit) || 150));
    setAlertLimit(limit);
    alert.save({ place: alertPlace, limit });
  }

  async function requestNotifPermission() {
    try {
      if (!("Notification" in window)) throw new Error("unsupported");
      const result = await Notification.requestPermission();
      setNotifStatus(
        result === "granted" ? "Browser notifications allowed" : "Not allowed. Alerts still show on this page.",
      );
    } catch {
      setNotifStatus("Not available here. Alerts still show on this page.");
    }
  }

  async function share() {
    const url = window.location.href;
    try {
      await navigator.clipboard.writeText(url);
      showToast("Link copied.");
    } catch {
      window.prompt("Copy this link:", url);
    }
  }

  const aqi = air.current.aqi.aqi;
  const k = aqi != null ? categoryOf(aqi) : null;
  const saved = watchlist.isSaved(place);
  const health = k != null ? HEALTH_TIPS[k] : null;

  return (
    <div
      ref={rootRef}
      className="md:col-span-2 flex flex-wrap justify-between gap-2.5 px-4 sm:px-[18px] py-3 border-t border-line bg-white"
    >
      <div className="flex gap-2.5 items-center flex-wrap">
        {/* Watchlist */}
        <div className="relative">
          <button
            type="button"
            aria-expanded={openPop === "watch"}
            aria-controls="watch-pop"
            onClick={() => togglePop("watch")}
            className="inline-flex items-center gap-2 bg-soft text-accent-d border border-[#D9DDFB] rounded-full px-4 py-2 font-semibold text-[0.8125rem] cursor-pointer hover:bg-[#E1E4FF]"
          >
            {saved ? <CheckIcon /> : <PlusIcon />}
            Watchlist
            <span className="bg-accent text-white rounded-full font-mono text-[0.6875rem] px-1.5 py-px">
              {watchlist.list.length}
            </span>
          </button>
          {openPop === "watch" && (
            <div
              id="watch-pop"
              className="absolute bottom-[calc(100%+10px)] left-0 w-[min(320px,calc(100vw-48px))] bg-white border border-line rounded-2xl shadow-xl p-4 z-20 text-left"
            >
              <p className="font-bold text-[0.9375rem] mb-2.5">Watchlist</p>
              <button
                type="button"
                onClick={() => watchlist.toggle(place)}
                className="font-semibold text-[0.8125rem] bg-soft text-accent-d rounded-full px-4 py-2 cursor-pointer"
              >
                {saved ? `Remove ${place.name}` : `Add ${place.name}`}
              </button>
              {watchlist.list.length > 0 ? (
                <ul className="list-none mt-3 border-t border-line">
                  {watchlist.list.map((p) => (
                    <li
                      key={placeOptionValue(p)}
                      className="flex items-center justify-between border-b border-line py-2.5"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onNavigate(p);
                          setOpenPop(null);
                        }}
                        className="flex-1 text-left font-semibold text-[0.875rem] cursor-pointer hover:text-accent"
                      >
                        {p.name}
                      </button>
                      <button
                        type="button"
                        aria-label={`Remove ${p.name} from watchlist`}
                        onClick={() => watchlist.remove(p)}
                        className="text-muted cursor-pointer px-1.5"
                      >
                        <XIcon />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-muted text-[0.8125rem] mt-2.5">
                  Nothing saved yet. Add a place to jump back to it quickly. Saved in this browser
                  only.
                </p>
              )}
            </div>
          )}
        </div>

        {/* Bell / alert */}
        <div className="relative">
          <button
            type="button"
            aria-label="Set an alert"
            aria-expanded={openPop === "bell"}
            aria-controls="bell-pop"
            onClick={openBell}
            className="w-10 h-10 rounded-full bg-soft text-accent-d border border-[#D9DDFB] grid place-items-center cursor-pointer hover:bg-[#E1E4FF]"
          >
            <BellIcon />
          </button>
          {openPop === "bell" && (
            <div
              id="bell-pop"
              className="absolute bottom-[calc(100%+10px)] left-0 w-[min(320px,calc(100vw-48px))] bg-white border border-line rounded-2xl shadow-xl p-4 z-20 text-left"
            >
              <p className="font-bold text-[0.9375rem] mb-2.5">Air quality alert</p>
              <label htmlFor="al-place" className="font-mono text-xs text-muted block mb-1">
                Place
              </label>
              <select
                id="al-place"
                value={placeOptionValue(alertPlace)}
                onChange={(e) => {
                  const found = alertOptions.find((p) => placeOptionValue(p) === e.target.value);
                  if (found) setAlertPlace(found);
                }}
                className="w-full font-semibold text-sm border border-line rounded-[10px] px-2.5 py-2 bg-white"
              >
                {alertOptions.map((p) => (
                  <option key={placeOptionValue(p)} value={placeOptionValue(p)}>
                    {p.name}
                  </option>
                ))}
              </select>
              <label htmlFor="al-limit" className="font-mono text-xs text-muted block mt-2.5 mb-1">
                Alert when AQI reaches
              </label>
              <input
                id="al-limit"
                type="number"
                inputMode="numeric"
                min={1}
                max={500}
                step={10}
                value={alertLimit}
                onChange={(e) => setAlertLimit(Number(e.target.value))}
                className="w-full font-semibold text-sm border border-line rounded-[10px] px-2.5 py-2 bg-white"
              />
              <div className="flex gap-2 items-center flex-wrap mt-3">
                <button
                  type="button"
                  onClick={saveAlert}
                  className="font-semibold text-[0.8125rem] bg-accent text-white rounded-full px-4 py-2 cursor-pointer"
                >
                  Save alert
                </button>
              </div>
              <p role="status" aria-live="polite" className="text-muted text-[0.8125rem] mt-2">
                {alert.config ? alertStatus : "No alert set. Pick a place and a limit, then save."}
              </p>
              <div className="flex gap-3 items-center flex-wrap mt-2">
                <button
                  type="button"
                  onClick={requestNotifPermission}
                  className="text-accent underline underline-offset-[3px] text-[0.8125rem] font-medium cursor-pointer bg-transparent border-0 p-0"
                >
                  Allow browser notifications
                </button>
                <button
                  type="button"
                  onClick={() => {
                    showToast("Test alert. When AQI reaches your limit, a message like this appears.");
                    alert.notify("Test alert. When AQI reaches your limit, a message like this appears.");
                  }}
                  className="text-accent underline underline-offset-[3px] text-[0.8125rem] font-medium cursor-pointer bg-transparent border-0 p-0"
                >
                  Send a test alert
                </button>
              </div>
              {notifStatus && <p className="text-muted text-[0.8125rem] mt-2">{notifStatus}</p>}
              <p className="text-muted text-[0.8125rem] mt-2.5">
                Checked every minute while this tab stays open. Saved in this browser only.
              </p>
            </div>
          )}
        </div>

        {/* Share */}
        <button
          type="button"
          aria-label="Copy link to this view"
          onClick={share}
          className="w-10 h-10 rounded-full bg-white text-ink border border-line grid place-items-center cursor-pointer hover:bg-tint"
        >
          <ShareIcon />
        </button>
      </div>

      <div className="flex gap-2.5 items-center flex-wrap">
        {/* Health tips */}
        <div className="relative">
          <button
            type="button"
            aria-expanded={openPop === "health"}
            aria-controls="health-pop"
            onClick={() => togglePop("health")}
            className="inline-flex items-center gap-2 bg-soft text-accent-d border border-[#D9DDFB] rounded-full px-4 py-2 font-semibold text-[0.8125rem] cursor-pointer hover:bg-[#E1E4FF]"
          >
            <HeartIcon />
            Health tips
          </button>
          {openPop === "health" && (
            <div
              id="health-pop"
              className="absolute bottom-[calc(100%+10px)] right-0 w-[min(320px,calc(100vw-48px))] bg-white border border-line rounded-2xl shadow-xl p-4 z-20 text-left"
            >
              {health && k != null ? (
                <>
                  <p className="font-bold text-[0.9375rem] mb-1.5 flex items-center gap-1.5">
                    <i
                      className="inline-block w-3 h-3 rounded-full border border-black/40"
                      style={{ background: CATEGORIES[k].color }}
                      aria-hidden="true"
                    />
                    {CATEGORIES[k].name} · AQI {aqi}
                  </p>
                  <p className="font-medium text-sm leading-[1.45]">{health.impact}</p>
                  <ul className="list-disc ml-[18px] mt-2 text-[0.8125rem] leading-[1.55]">
                    {health.tips.map((t) => (
                      <li key={t}>{t}</li>
                    ))}
                  </ul>
                </>
              ) : (
                <p className="text-sm">Not enough data for health guidance right now.</p>
              )}
              <p className="text-muted text-[0.8125rem] mt-2.5">
                Based on the CPCB AQI categories. General guidance, not live data and not medical
                advice.
              </p>
            </div>
          )}
        </div>

        <button
          type="button"
          aria-label="Hide details panel"
          onClick={onClose}
          className="w-10 h-10 rounded-full bg-white text-ink border border-line grid place-items-center cursor-pointer hover:bg-tint"
        >
          <XIcon />
        </button>
      </div>

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed left-1/2 -translate-x-1/2 bottom-6 bg-ink text-white font-medium text-sm leading-[1.4] px-4.5 py-3 rounded-2xl max-w-[min(520px,calc(100vw-32px))] shadow-2xl z-[1000]"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
