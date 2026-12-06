// Hits the live OpenWeather air_pollution endpoint for Pune and prints only the
// HTTP status and component names — never the key. Run with `npm run check:api`.
const key = process.env.OPENWEATHER_API_KEY;
if (!key) {
  console.error("OPENWEATHER_API_KEY is not set (expected in .env.local)");
  process.exit(1);
}

const PUNE = { lat: 18.52, lon: 73.85 };
const url = `https://api.openweathermap.org/data/2.5/air_pollution?lat=${PUNE.lat}&lon=${PUNE.lon}&appid=${key}`;

const res = await fetch(url);
console.log("status:", res.status);
if (res.ok) {
  const data = await res.json();
  const components = data.list?.[0]?.components ?? {};
  console.log("components:", Object.keys(components).join(", "));
} else {
  console.log("request failed — check the key has activated yet (can take up to a couple of hours)");
}
