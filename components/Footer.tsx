export default function Footer() {
  return (
    <footer className="max-w-[1240px] w-full mx-auto px-5 pt-2 pb-12">
      <p className="font-mono text-xs leading-[1.6] text-muted max-w-[84ch]">
        Data from OpenWeather. AQI computed with the CPCB method; when a nearby official CPCB
        station has a live reading, the gauge shows that instead, via the World Air Quality
        Index Project (aqicn.org), alongside Hawa&apos;s own CPCB estimate. Map © OpenStreetMap
        contributors.
      </p>
      <p className="font-mono text-xs leading-[1.6] text-muted mt-1.5">
        Chemistry project · First-year B.Tech IT
      </p>
    </footer>
  );
}
