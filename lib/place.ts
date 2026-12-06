export interface Place {
  name: string;
  state: string | null;
  country: string;
  lat: number;
  lon: number;
}

export const DEFAULT_PLACE: Place = {
  name: "Pune",
  state: "Maharashtra",
  country: "IN",
  lat: 18.5213738,
  lon: 73.8545071,
};

export function placeToHash(p: Place): string {
  return new URLSearchParams({
    name: p.name,
    state: p.state ?? "",
    country: p.country,
    lat: String(p.lat),
    lon: String(p.lon),
  }).toString();
}

export function placeFromHash(hash: string): Place | null {
  const raw = hash.startsWith("#") ? hash.slice(1) : hash;
  if (!raw) return null;
  const params = new URLSearchParams(raw);
  const name = params.get("name");
  const lat = Number(params.get("lat"));
  const lon = Number(params.get("lon"));
  if (!name || !Number.isFinite(lat) || !Number.isFinite(lon)) return null;
  return {
    name,
    state: params.get("state") || null,
    country: params.get("country") ?? "",
    lat,
    lon,
  };
}
