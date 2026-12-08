"use client";
import { useEffect, useState } from "react";
import type { WaqiReference, WaqiReferenceApiResponse } from "@/lib/types";

// One-shot per place, not polled — this is a secondary comparison reading, not the live dial.
export function useWaqiReference(lat: number, lon: number) {
  const [reference, setReference] = useState<WaqiReference | null>(null);

  useEffect(() => {
    let cancelled = false;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setReference(null);

    fetch(`/api/waqi-reference?lat=${lat}&lon=${lon}`)
      .then((res) => res.json())
      .then((body: WaqiReferenceApiResponse) => {
        if (!cancelled) setReference(body.reference);
      })
      .catch(() => {
        if (!cancelled) setReference(null);
      });

    return () => {
      cancelled = true;
    };
  }, [lat, lon]);

  return reference;
}
