"use client";
import { Circle, MapContainer, Marker, TileLayer } from "react-leaflet";
import type { Map as LeafletMap } from "leaflet";
import { CATEGORIES, categoryOf } from "@/lib/aqi";
import { pillDivIcon } from "@/lib/leaflet-icon";
import type { GridPoint } from "@/lib/types";
import MapController from "./MapController";

const GRID_RADIUS_METERS = 5500;

export interface MapSamplePoint {
  lat: number;
  lon: number;
  name: string;
  aqi: number | null;
}

export default function HawaMap({
  center,
  initialZoom,
  gridPoints,
  showColourArea,
  samplePoints,
  showSamplePoints,
  selectedIndex,
  onSelectSample,
  onMapReady,
}: {
  center: [number, number];
  initialZoom: number;
  gridPoints: GridPoint[] | null;
  showColourArea: boolean;
  samplePoints: MapSamplePoint[];
  showSamplePoints: boolean;
  selectedIndex: number | null;
  onSelectSample: (index: number) => void;
  onMapReady: (map: LeafletMap) => void;
}) {
  return (
    <MapContainer
      center={center}
      zoom={initialZoom}
      minZoom={8}
      maxZoom={16}
      zoomControl={false}
      scrollWheelZoom={false}
      style={{ height: "100%", width: "100%" }}
    >
      <TileLayer
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution="&copy; OpenStreetMap contributors"
      />
      <MapController onReady={onMapReady} flyTo={center} />

      {showColourArea &&
        gridPoints?.map((p, i) =>
          p.aqi == null ? null : (
            <Circle
              key={i}
              center={[p.lat, p.lon]}
              radius={GRID_RADIUS_METERS}
              pathOptions={{
                color: "transparent",
                fillColor: CATEGORIES[categoryOf(p.aqi)].color,
                fillOpacity: 0.28,
              }}
            />
          ),
        )}

      {showSamplePoints &&
        samplePoints.map((p, i) => (
          <Marker
            key={i}
            position={[p.lat, p.lon]}
            icon={pillDivIcon({
              name: p.name,
              aqiLabel: p.aqi != null ? String(p.aqi) : "–",
              categoryIndex: p.aqi != null ? categoryOf(p.aqi) : null,
              selected: selectedIndex === i,
            })}
            eventHandlers={{ click: () => onSelectSample(i) }}
          />
        ))}
    </MapContainer>
  );
}
