"use client";
import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { DEFAULT_PLACE, placeFromHash, placeToHash, type Place } from "@/lib/place";
import type { PollutantKey } from "@/lib/aqi";
import { useAir } from "@/hooks/useAir";
import { useWaqiReference } from "@/hooks/useWaqiReference";
import TopBar from "./TopBar";
import GaugeCard from "./GaugeCard";
import PollutantsTable from "./PollutantsTable";
import MethodSection from "./MethodSection";
import CompareSection from "./CompareSection";
import ReduceSection from "./ReduceSection";
import Footer from "./Footer";
import MapStage from "./Map/MapStage";
import ActionsRow from "./ActionsRow";

const ForecastCard = dynamic(() => import("./ForecastCard"), {
  ssr: false,
  loading: () => <div className="h-[236px] mx-5 my-5 animate-pulse bg-line rounded-2xl" aria-hidden="true" />,
});

interface Focus {
  lat: number;
  lon: number;
  name: string;
}

function LoadingSkeleton() {
  return (
    <div className="p-6 animate-pulse" aria-hidden="true">
      <div className="h-6 w-40 bg-line rounded mb-4" />
      <div className="h-[220px] bg-line rounded-2xl mb-4" />
      <div className="h-4 w-full bg-line rounded mb-2" />
      <div className="h-4 w-2/3 bg-line rounded" />
    </div>
  );
}

function ErrorState({ message }: { message: string }) {
  return (
    <div className="p-10 text-center" role="alert">
      <p className="font-semibold text-ink mb-2">Could not load air quality data.</p>
      <p className="text-muted text-sm mb-4">{message}</p>
      <button
        type="button"
        onClick={() => window.location.reload()}
        className="font-semibold text-[0.8125rem] bg-accent text-white rounded-full px-4 py-2 cursor-pointer"
      >
        Try again
      </button>
    </div>
  );
}

export default function Dashboard() {
  const [place, setPlace] = useState<Place>(DEFAULT_PLACE);
  const [focus, setFocus] = useState<Focus | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [selectedPollutant, setSelectedPollutant] = useState<PollutantKey | null>(null);
  const [tab, setTab] = useState<"hourly" | "daily">("hourly");
  const [detailsVisible, setDetailsVisible] = useState(true);

  useEffect(() => {
    // Reads the hash post-mount (not a lazy useState initializer) so the client's first
    // render matches the server-rendered, hash-free HTML and avoids a hydration mismatch.
    const fromHash = placeFromHash(window.location.hash);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (fromHash) setPlace(fromHash);
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.history.replaceState(null, "", "#" + placeToHash(place));
    } catch {
      // ignore — URL persistence is a nice-to-have, not required for the app to work
    }
  }, [place, hydrated]);

  useEffect(() => {
    // Resets the per-place UI selections whenever the searched place itself changes.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSelectedPollutant(null);
    setFocus(null);
  }, [place.lat, place.lon]);

  const activeLat = focus?.lat ?? place.lat;
  const activeLon = focus?.lon ?? place.lon;
  const { data, error, loading } = useAir(activeLat, activeLon);
  const waqiReference = useWaqiReference(activeLat, activeLon);

  return (
    <div className="min-h-screen flex flex-col">
      <TopBar updatedDt={data?.current.dt ?? null} />
      <main className="max-w-[1240px] w-full mx-auto px-5 pb-10 flex flex-col gap-11">
        <section
          id="map"
          aria-label="Air quality"
          className="bg-card border border-line rounded-3xl shadow-[0_24px_60px_rgba(20,24,31,0.10)] overflow-hidden scroll-mt-4"
        >
          <MapStage
            place={place}
            air={data}
            focus={focus}
            onPlaceChange={setPlace}
            onFocusChange={setFocus}
            detailsHidden={!detailsVisible}
            onShowDetails={() => setDetailsVisible(true)}
          />
          {error ? (
            <ErrorState message={error} />
          ) : loading && !data ? (
            <LoadingSkeleton />
          ) : null}
          {data && (
            <div
              className={`grid md:grid-cols-[300px_minmax(0,1fr)] border-t border-line ${detailsVisible ? "" : "hidden"}`}
            >
              <GaugeCard
                place={place}
                air={data}
                focus={focus}
                onBack={() => setFocus(null)}
                waqiReference={waqiReference}
              />
              <ForecastCard air={data} tab={tab} onTabChange={setTab} />
              <ActionsRow
                place={place}
                air={data}
                onNavigate={setPlace}
                onClose={() => setDetailsVisible(false)}
              />
            </div>
          )}
        </section>
        {data && (
          <>
            <PollutantsTable air={data} onSelect={setSelectedPollutant} />
            <MethodSection
              air={data}
              selected={selectedPollutant}
              onSelect={setSelectedPollutant}
              waqiReference={waqiReference}
            />
          </>
        )}
        <CompareSection />
        <ReduceSection />
      </main>
      <Footer />
    </div>
  );
}
