"use client";
import { useEffect, useState } from "react";
import type { AirApiResponse, ApiErrorResponse } from "@/lib/types";

export function useAir(lat: number, lon: number) {
  const [data, setData] = useState<AirApiResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    // Resetting here (rather than only in the .then/.catch) is what makes the skeleton
    // reappear immediately when lat/lon changes to a place whose previous fetch had settled.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLoading(true);
    setError(null);
    fetch(`/api/air?lat=${lat}&lon=${lon}`)
      .then(async (res) => {
        const body = await res.json();
        if (!res.ok) throw new Error((body as ApiErrorResponse).error || "Request failed");
        return body as AirApiResponse;
      })
      .then((body) => {
        if (!cancelled) {
          setData(body);
          setLoading(false);
        }
      })
      .catch((e: unknown) => {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : "Could not load air quality data");
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [lat, lon]);

  return { data, error, loading };
}
