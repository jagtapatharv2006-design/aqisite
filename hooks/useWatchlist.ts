"use client";
import { useEffect, useState } from "react";
import type { Place } from "@/lib/place";

const KEY = "hawa-watch";

const placeKey = (p: Place) => `${p.lat},${p.lon}`;

export function useWatchlist() {
  const [list, setList] = useState<Place[]>([]);

  useEffect(() => {
    // Reads must happen post-mount (not a lazy useState initializer) so the client's first
    // render matches the server-rendered, localStorage-free HTML and avoids a hydration mismatch.
    try {
      const raw = localStorage.getItem(KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (raw) setList(JSON.parse(raw));
    } catch {
      // localStorage unavailable or corrupt — start empty
    }
  }, []);

  function persist(next: Place[]) {
    setList(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      // ignore — the watchlist just won't survive a reload
    }
  }

  const isSaved = (place: Place) => list.some((p) => placeKey(p) === placeKey(place));

  function toggle(place: Place) {
    persist(isSaved(place) ? list.filter((p) => placeKey(p) !== placeKey(place)) : [...list, place]);
  }

  function remove(place: Place) {
    persist(list.filter((p) => placeKey(p) !== placeKey(place)));
  }

  return { list, isSaved, toggle, remove };
}
