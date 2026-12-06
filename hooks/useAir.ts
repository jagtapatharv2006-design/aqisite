"use client";
import { useEffect, useState } from "react";
import { CACHE_SECONDS } from "@/lib/config";
import type { AirApiResponse, ApiErrorResponse } from "@/lib/types";

const REFRESH_MS = CACHE_SECONDS * 1000;

export function useAir(lat: number, lon: number) {
  const [data, setData] = useState<AirApiResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    let hasLoaded = false;

    function load() {
      fetch(`/api/air?lat=${lat}&lon=${lon}`)
        .then(async (res) => {
          const body = await res.json();
          if (!res.ok) throw new Error((body as ApiErrorResponse).error || "Request failed");
          return body as AirApiResponse;
        })
        .then((body) => {
          if (cancelled) return;
          setData(body);
          setError(null);
          setLoading(false);
          hasLoaded = true;
        })
        .catch((e: unknown) => {
          if (cancelled) return;
          // A background refresh failure keeps showing the last good data silently;
          // only the very first load surfaces an error.
          if (!hasLoaded) {
            setError(e instanceof Error ? e.message : "Could not load air quality data");
          }
          setLoading(false);
        });
    }

    // Resetting here (rather than only in the .then/.catch) is what makes the skeleton
    // reappear immediately when lat/lon changes to a place whose previous fetch had settled.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLoading(true);
    load();
    const id = setInterval(load, REFRESH_MS);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [lat, lon]);

  return { data, error, loading };
}
