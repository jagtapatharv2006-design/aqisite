"use client";
import { useEffect, useRef } from "react";
import { useMap } from "react-leaflet";
import type { Map as LeafletMap } from "leaflet";

export default function MapController({
  onReady,
  flyTo,
}: {
  onReady: (map: LeafletMap) => void;
  flyTo: [number, number];
}) {
  const map = useMap();
  const isFirstRun = useRef(true);

  useEffect(() => {
    onReady(map);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map]);

  useEffect(() => {
    if (isFirstRun.current) {
      isFirstRun.current = false;
      return;
    }
    map.flyTo(flyTo, map.getZoom());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flyTo[0], flyTo[1]]);

  return null;
}
