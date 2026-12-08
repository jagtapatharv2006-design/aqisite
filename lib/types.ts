// Shapes mirroring OpenWeather's Air Pollution and Geocoding API responses.

export interface AirPollutionComponents {
  co: number | null;
  no: number | null;
  no2: number | null;
  o3: number | null;
  so2: number | null;
  pm2_5: number | null;
  pm10: number | null;
  nh3: number | null;
}

export interface AirPollutionListItem {
  dt: number; // unix seconds
  main: { aqi: number }; // OpenWeather's own 1-5 index — never shown in the UI
  components: AirPollutionComponents;
}

export interface AirPollutionResponse {
  coord: { lon: number; lat: number };
  list: AirPollutionListItem[];
}

export interface GeocodingResult {
  name: string;
  local_names?: Record<string, string>;
  lat: number;
  lon: number;
  country: string;
  state?: string;
}

// Shapes returned by this app's own /api/* route handlers.
import type { AnalysedPoint } from "./aqi";

export interface AirPoint {
  dt: number;
  components: AirPollutionComponents;
  aqi: AnalysedPoint;
}

export interface AirApiResponse {
  coord: { lat: number; lon: number };
  current: AirPoint;
  history: AirPoint[];
  forecast: AirPoint[];
}

export interface GridPoint {
  lat: number;
  lon: number;
  components: AirPollutionComponents | null;
  aqi: number | null;
  estimate: true;
}

export interface GridApiResponse {
  points: GridPoint[];
}

export interface PlacePoint {
  lat: number;
  lon: number;
  name: string;
}

export interface PlacesApiResponse {
  points: PlacePoint[];
}

export interface GeocodeApiResult {
  name: string;
  state: string | null;
  country: string;
  lat: number;
  lon: number;
}

export interface ApiErrorResponse {
  error: string;
}

// A single external reference reading from the World Air Quality Index Project (WAQI),
// shown only for comparison — never used to compute this app's own AQI. See CLAUDE.md.
export interface WaqiReference {
  aqi: number; // WAQI's own index value, NOT on the CPCB 0-500 scale — never recolor/recategorize this with CATEGORIES.
  dominantPollutant: string | null;
  stationName: string;
  stationUrl: string | null;
  dt: number | null; // unix seconds
}

export interface WaqiReferenceApiResponse {
  reference: WaqiReference | null;
}
