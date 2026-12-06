"use client";
import { useState, type FormEvent } from "react";
import type { GeocodeApiResult } from "@/lib/types";
import type { Place } from "@/lib/place";

export default function PlaceSearch({
  placeholder = "Search a city",
  onSelect,
  className,
}: {
  placeholder?: string;
  onSelect: (place: Place) => void;
  className?: string;
}) {
  const [q, setQ] = useState("");
  const [results, setResults] = useState<GeocodeApiResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  async function search(e: FormEvent) {
    e.preventDefault();
    const query = q.trim();
    if (!query) return;
    setLoading(true);
    setNotice(null);
    try {
      const res = await fetch(`/api/geocode?q=${encodeURIComponent(query)}`);
      const body = await res.json();
      if (!res.ok) throw new Error(body?.error || "Search failed");
      const list = body as GeocodeApiResult[];
      setResults(list);
      if (list.length === 0) {
        setNotice(`"${query}" did not match any place. Try a different spelling.`);
      }
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Search failed");
      setResults([]);
    } finally {
      setLoading(false);
    }
  }

  function pick(r: GeocodeApiResult) {
    onSelect({ name: r.name, state: r.state, country: r.country, lat: r.lat, lon: r.lon });
    setResults([]);
    setNotice(null);
    setQ("");
  }

  const inputId = `place-search-${placeholder.replace(/\s+/g, "-")}`;

  return (
    <div className={`relative ${className ?? ""}`}>
      <form
        onSubmit={search}
        role="search"
        className="flex items-center bg-white rounded-full border border-line shadow-sm pl-4 pr-1.5 py-1.5"
      >
        <label htmlFor={inputId} className="sr-only">
          {placeholder}
        </label>
        <input
          id={inputId}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={placeholder}
          autoComplete="off"
          className="flex-1 min-w-0 border-0 bg-transparent text-sm font-medium outline-none py-1.5"
        />
        <button
          type="submit"
          aria-label="Search"
          disabled={loading}
          className="w-9 h-9 rounded-full bg-accent text-white grid place-items-center shrink-0 disabled:opacity-60 cursor-pointer"
        >
          <svg
            viewBox="0 0 24 24"
            width={16}
            height={16}
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            aria-hidden="true"
          >
            <circle cx={11} cy={11} r={6.5} />
            <path d="M20 20l-4.2-4.2" />
          </svg>
        </button>
      </form>
      {notice && <p role="status" className="text-xs text-muted mt-1.5 px-1">{notice}</p>}
      {results.length > 0 && (
        <ul className="absolute z-10 left-0 right-0 mt-1.5 bg-white border border-line rounded-2xl shadow-lg overflow-hidden">
          {results.map((r, i) => (
            <li key={`${r.lat}-${r.lon}-${i}`}>
              <button
                type="button"
                onClick={() => pick(r)}
                className="w-full text-left px-4 py-2.5 text-sm hover:bg-tint cursor-pointer"
              >
                <span className="font-semibold">{r.name}</span>
                {(r.state || r.country) && (
                  <span className="text-muted">, {[r.state, r.country].filter(Boolean).join(", ")}</span>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
