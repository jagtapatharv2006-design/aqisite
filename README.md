# Hawa

Hawa is an Indian air-quality dashboard built as a first-year B.Tech IT chemistry project. It shows the Indian AQI (CPCB method) for any place, with a map, hourly/daily forecasts, a watchlist, and AQI alerts.

Live data comes from [OpenWeather](https://openweathermap.org/) — the Air Pollution API (current, forecast, history) and the Geocoding API (search). No other data source is used.

## How the AQI is calculated

OpenWeather returns raw pollutant concentrations (PM2.5, PM10, NO2, SO2, CO, O3, NH3). Hawa converts these into the Indian AQI using the CPCB (Central Pollution Control Board) method:

1. **Average each pollutant** over its CPCB window — a 24-hour mean for PM10, PM2.5, NO2, SO2 and NH3, or the highest 8-hour rolling mean in the last 24 hours for O3 and CO. At least 16 hours of data are required, or that pollutant is dropped.
2. **Find the CPCB band** the averaged concentration falls into, and **interpolate** a sub-index (0–500) within it: `Ip = (IHi − ILo) / (BPHi − BPLo) × (Cp − BPLo) + ILo`. A concentration that falls in a gap between two listed bands is pushed into the higher band.
3. **The AQI is the highest sub-index** across all pollutants. A valid AQI needs at least 3 pollutants, and one of them must be PM2.5 or PM10.
4. The CPCB table leaves the **Severe band open-ended**. Hawa assumes upper edges (PM10 510, PM2.5 380, NO2 520, SO2 2400, NH3 2400, O3 1000, CO 51 mg/m³) to interpolate, and caps the result at 500. This is stated on the Method section of the page.

OpenWeather's own 1–5 air quality index is never shown — only the CPCB-computed Indian AQI. The computation lives in `lib/aqi.ts` as pure, tested functions (`tests/aqi.test.ts`).

## Data sources and their limits

- **Air Pollution API** — current reading, ~8 days of history, ~4 days of hourly forecast. No monthly/yearly range, so Hawa doesn't offer one either.
- **Geocoding API** — turns a search query into coordinates, and reverse-geocodes a few points around a city into area names for the map's "sample points."
- The free tier allows roughly 60 calls/minute. Every upstream call is cached for 10 minutes (`app/api/*` route handlers), so repeated views of the same place are free.
- Map points are **sample points** labelled by nearby area name, not official government monitoring stations.
- The map's colour-area overlay is a **rough estimate** from a single current reading at each grid point, not the full 24-hour CPCB computation — it's labelled as an estimate in the UI.
- Health tips are static CPCB-style guidance text, not live or personalised data, and not medical advice.

## Running locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Getting an OpenWeather API key

1. Sign up at [openweathermap.org](https://openweathermap.org/) and go to **API keys**.
2. Copy the default key (or create a new one). New keys can take up to a couple of hours to activate.
3. Copy `.env.example` to `.env.local` and set:
   ```
   OPENWEATHER_API_KEY=your-key-here
   ```
4. Check it's working: `npm run check:api` — this prints the HTTP status and the component names for Pune, never the key itself.

The key is read only in server-side route handlers (`app/api/*`) and is never sent to the browser.

### Useful scripts

```bash
npm run build      # production build
npm test           # Vitest unit tests (lib/aqi.ts, route validation)
npm run lint       # ESLint
npm run check:api  # smoke-test the OpenWeather key
```

## Deploying to Vercel

1. Push this repo to GitHub (or import it directly) and create a new Vercel project from it.
2. In **Project Settings → Environment Variables**, add `OPENWEATHER_API_KEY` with your key.
3. Deploy. Vercel builds and runs the Next.js app directly; no other configuration is needed.

## Limitations

- OpenWeather's free tier rate limit (~60 calls/min) is mitigated with 10-minute server-side caching, but a sudden burst of new, uncached places could still be throttled.
- The map's AQI colour area is a rough single-reading estimate, not the full CPCB 24-hour computation.
- No Monthly or Yearly forecast — the free API doesn't provide that range.
- The CPCB table's Severe band is open-ended; the upper edges used for interpolation (listed above) are an assumption, not an official CPCB value.
- Sample points and their names come from reverse geocoding, not an official monitoring network.
