"use client";
import { useEffect, useState } from "react";
import { CACHE_SECONDS } from "@/lib/config";
import type { ApiErrorResponse, PlacesApiResponse } from "@/lib/types";

const REFRESH_MS = CACHE_SECONDS * 1000;

export function usePlaces(lat: number, lon: number) {
  const [data, setData] = useState<PlacesApiResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    let hasLoaded = false;

    function load() {
      fetch(`/api/places?lat=${lat}&lon=${lon}`)
        .then(async (res) => {
          const body = await res.json();
          if (!res.ok) throw new Error((body as ApiErrorResponse).error || "Request failed");
          return body as PlacesApiResponse;
        })
        .then((body) => {
          if (cancelled) return;
          setData(body);
          hasLoaded = true;
        })
        .catch((e: unknown) => {
          if (cancelled || hasLoaded) return;
          setError(e instanceof Error ? e.message : "Could not load sample points");
        });
    }

    // Clears a stale error from the previous lat/lon as soon as a new fetch starts.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setError(null);
    load();
    const id = setInterval(load, REFRESH_MS);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [lat, lon]);

  return { data, error };
}
