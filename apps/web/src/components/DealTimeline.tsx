import type { TimelineStep } from "@/lib/deal";

export function DealTimeline({ steps }: { steps: TimelineStep[] }) {
  return (
    <ol
      className="grid w-full"
      style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}
      aria-label="Deal progress"
    >
      {steps.map((step, index) => {
        const isLast = index === steps.length - 1;
        const isComplete = step.state === "complete";
        const isCurrent = step.state === "current";
        const dotClass = isComplete
          ? "border-mist bg-mist"
          : isCurrent
            ? "border-mist bg-mist/15"
            : "border-line bg-surface";

        return (
          <li key={`${step.label}-${index}`} className="relative min-w-0">
            {!isLast ? (
              <span
                aria-hidden="true"
                className={`absolute left-[5px] top-[4px] h-px w-full ${
                  isComplete ? "bg-mist/40" : "bg-line"
                }`}
              />
            ) : null}
            <span
              className={`relative z-10 flex h-2.5 w-2.5 items-center justify-center rounded-full border ${dotClass}`}
              aria-hidden="true"
            >
              {isComplete ? <span className="h-1 w-1 rounded-full bg-iron" /> : null}
              {isCurrent ? <span className="h-1.5 w-1.5 rounded-full bg-mist" /> : null}
            </span>
            <span
              className={`mt-2 block text-[11px] leading-4 ${
                step.state === "upcoming" ? "text-muted" : "font-medium text-mist"
              }`}
            >
              {step.label}
              <span className="sr-only">
                {isComplete ? " (complete)" : isCurrent ? " (current)" : " (upcoming)"}
              </span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
