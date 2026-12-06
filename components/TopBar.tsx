import { formatDayLong, formatHM } from "@/lib/format";

export default function TopBar({ updatedDt }: { updatedDt: number | null }) {
  return (
    <header className="max-w-[1240px] w-full mx-auto px-5 py-4 flex flex-wrap items-center gap-x-7 gap-y-2.5">
      <a
        href="#map"
        aria-label="Hawa home"
        className="flex items-center gap-2.5 font-extrabold text-xl text-ink no-underline tracking-tight"
      >
        <svg viewBox="0 0 32 32" aria-hidden="true" className="w-8 h-8">
          <rect width="32" height="32" rx="9" fill="#4F46E5" />
          <path
            d="M8 13h11a3 3 0 10-3-3M8 19h15a3 3 0 11-3 3M8 16h7"
            stroke="#fff"
            strokeWidth={2}
            fill="none"
            strokeLinecap="round"
          />
        </svg>
        Hawa
      </a>
      <nav aria-label="Sections" className="flex gap-1 flex-1 flex-wrap">
        {[
          ["#map", "Map"],
          ["#air", "Pollutants"],
          ["#how", "Method"],
          ["#compare", "Compare"],
        ].map(([href, label]) => (
          <a
            key={href}
            href={href}
            className="font-semibold text-sm text-muted no-underline px-3.5 py-2 rounded-full hover:bg-[#E3E7EC] hover:text-ink"
          >
            {label}
          </a>
        ))}
      </nav>
      <span className="font-mono text-xs text-muted bg-white border border-line px-3 py-1.5 rounded-full">
        {updatedDt != null
          ? `Updated ${formatHM(updatedDt)} IST, ${formatDayLong(updatedDt)}`
          : "Loading…"}
      </span>
    </header>
  );
}
