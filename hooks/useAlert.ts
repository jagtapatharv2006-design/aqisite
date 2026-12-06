"use client";
import { useEffect, useState } from "react";
import type { Place } from "@/lib/place";

const KEY = "hawa-alert";

export interface AlertConfig {
  place: Place;
  limit: number;
}

export function useAlert() {
  const [config, setConfig] = useState<AlertConfig | null>(null);

  useEffect(() => {
    // Reads must happen post-mount (not a lazy useState initializer) so the client's first
    // render matches the server-rendered, localStorage-free HTML and avoids a hydration mismatch.
    try {
      const raw = localStorage.getItem(KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (raw) setConfig(JSON.parse(raw));
    } catch {
      // localStorage unavailable or corrupt — no saved alert
    }
  }, []);

  function save(next: AlertConfig) {
    setConfig(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      // ignore — the alert just won't survive a reload
    }
  }

  function notify(message: string) {
    try {
      if ("Notification" in window && Notification.permission === "granted") {
        new Notification("Hawa", { body: message });
      }
    } catch {
      // ignore — the in-page toast still shows the message
    }
  }

  return { config, save, notify };
}
