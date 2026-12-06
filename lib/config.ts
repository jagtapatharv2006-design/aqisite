// Shared between the server cache window (lib/openweather.ts) and the client's background
// refresh interval (hooks/useAir.ts, useGrid.ts, usePlaces.ts) — polling faster than the
// upstream cache just re-reads the same cached response.
export const CACHE_SECONDS = 600;
