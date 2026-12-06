# Hawa — project rules

Hawa is an Indian air-quality dashboard built as a first-year B.Tech IT chemistry project. `design/prototype.html` is the visual and behavioural source of truth: it has already been read in full, and its `<script id="logic">` block (CPCB AQI math, mock data shaped like OpenWeather's response) and `<script id="ui">` block (every interaction: map pan/zoom, bubbles, gauge, charts, popovers) define what the real app must do. Check it before building any UI; do not invent a new look or new behaviour.

## Stack

- Next.js (App Router) + TypeScript + Tailwind CSS, Recharts for charts, react-leaflet + Leaflet with OpenStreetMap tiles for the map, Vitest for tests. Deploy target: Vercel.
- The ONLY data source is OpenWeather: Air Pollution API (current, forecast, history) and Geocoding API (direct and reverse). No data.gov.in, no CPCB feed, no other APIs.

## Secrets

- The key lives in `.env.local` as `OPENWEATHER_API_KEY`. Never print it, never commit it, never expose it to the browser.
- All OpenWeather calls go through Next.js route handlers under `app/api/`.
- `.env*` is gitignored (with `.env.example` explicitly un-ignored). `.env.example` holds the variable name with no value.

## AQI rules (Indian CPCB method)

Never use OpenWeather's own 1–5 `aqi` number anywhere in the UI.

- Sub-index per pollutant by linear interpolation: `Ip = (IHi - ILo) / (BPHi - BPLo) * (Cp - BPLo) + ILo`.
- Averaging: 24-hour mean for PM10, PM2.5, NO2, SO2, NH3. Highest 8-hour rolling mean inside the last 24 hours for O3 and CO. Convert CO from µg/m³ to mg/m³ by dividing by 1000. Need at least 16 hours of data per pollutant.
- A valid AQI needs at least 3 pollutants, and one of them must be PM2.5 or PM10. AQI = the maximum sub-index. A concentration that falls in a gap between bands goes to the higher band.
- The Severe band is open-ended in the CPCB table, so use assumed upper edges (PM10 510, PM2.5 380, NO2 520, SO2 2400, NH3 2400, O3 1000, CO 51) and cap AQI at 500. Say this assumption in the UI on the Method section.
- Categories and colours: Good #00B050, Satisfactory #92D050, Moderate #FFFF00, Poor #FF9900, Very Poor #FF0000, Severe #C00000.
- The logic in the `<script id="logic">` block of `design/prototype.html` is already tested. Port it into `lib/aqi.ts` as pure functions and keep its behaviour exactly.

## Design

Copy from `design/prototype.html`, do not invent a new look.

- Light single theme. Tokens: bg `#EDF0F3`, card `#FFFFFF`, ink `#14181F`, muted `#6A7280`, line `#E4E8EE`, accent `#4F46E5`. Fonts: Plus Jakarta Sans for UI, IBM Plex Mono for numbers and labels.
- Layout: top bar, then a map dashboard card (map on top with floating pollutant bubbles, a View options panel, a search pill, zoom buttons; below it the AQI gauge on the left and the forecast chart on the right with Hourly and Daily tabs; below that the actions row: Watchlist, bell alert, share, Health tips, close). Then sections: All pollutants, How this number was calculated, Compare two cities, footer.
- It must work at 360px wide with no horizontal scroll. Respect `prefers-reduced-motion`. Every control needs a visible focus state and a label.

## Honesty rules

- No Monthly or Yearly forecast (the free API does not provide it).
- No named government monitoring stations. Map points are sample points labelled by area name.
- Health tips are static CPCB-style text, not live data.
- Footer must say: data from OpenWeather, AQI computed with the CPCB method, map © OpenStreetMap contributors.

## Working style

- Work in small steps, run `npm run build` and `npm test` after each phase, and report what to check in the browser.
- Do not add features that are not in the prototype.
