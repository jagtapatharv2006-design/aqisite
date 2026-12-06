"use client";
import { useEffect, useState } from "react";
import type { ApiErrorResponse, GridApiResponse } from "@/lib/types";

export function useGrid(lat: number, lon: number) {
  const [data, setData] = useState<GridApiResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    // Clears a stale error from the previous lat/lon as soon as a new fetch starts.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setError(null);
    fetch(`/api/grid?lat=${lat}&lon=${lon}`)
      .then(async (res) => {
        const body = await res.json();
        if (!res.ok) throw new Error((body as ApiErrorResponse).error || "Request failed");
        return body as GridApiResponse;
      })
      .then((body) => {
        if (!cancelled) setData(body);
      })
      .catch((e: unknown) => {
        if (!cancelled) setError(e instanceof Error ? e.message : "Could not load the map overlay");
      });
    return () => {
      cancelled = true;
    };
  }, [lat, lon]);

  return { data, error };
}
