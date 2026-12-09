import { REDUCTION_TIPS } from "@/lib/health-tips";

export default function ReduceSection() {
  return (
    <section id="reduce" aria-labelledby="h-reduce" className="scroll-mt-4">
      <div className="mb-4 max-w-[64ch]">
        <h2 id="h-reduce" className="font-extrabold text-[1.6rem] tracking-tight">
          What you can do
        </h2>
        <p className="text-muted mt-1.5">
          Individual steps that help reduce air pollution at the source, not just protect you
          from it.
        </p>
      </div>
      <div className="bg-card border border-line rounded-[20px] shadow-[0_8px_30px_rgba(20,24,31,0.05)] p-6">
        <ul className="grid sm:grid-cols-2 gap-x-8 gap-y-3 list-none">
          {REDUCTION_TIPS.map((tip) => (
            <li key={tip} className="flex gap-2.5 items-start">
              <i
                className="inline-block w-1.5 h-1.5 rounded-full bg-accent mt-2 shrink-0"
                aria-hidden="true"
              />
              <span className="text-[0.9375rem] leading-[1.5]">{tip}</span>
            </li>
          ))}
        </ul>
        <p className="font-mono text-xs text-muted leading-[1.55] mt-5 pt-4 border-t border-line max-w-[62ch]">
          General guidance, not specific to this location or this hour&apos;s readings.
        </p>
      </div>
    </section>
  );
}
