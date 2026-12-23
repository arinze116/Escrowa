import type { TimelineStep } from "@/lib/deal";

export function DealTimeline({ steps }: { steps: TimelineStep[] }) {
  return (
    <ol className="flex flex-col md:flex-row md:items-start md:gap-2" aria-label="Deal progress">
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
          <li
            key={`${step.label}-${index}`}
            className="relative flex flex-1 items-start gap-3 pb-5 last:pb-0 md:flex-col md:gap-2 md:pb-0"
          >
            {!isLast ? (
              <span
                aria-hidden="true"
                className={`absolute left-[5px] top-4 h-[calc(100%-10px)] w-px md:left-4 md:top-[5px] md:h-px md:w-[calc(100%-8px)] ${
                  isComplete ? "bg-mist/40" : "bg-line"
                }`}
              />
            ) : null}
            <span
              className={`relative z-10 mt-0.5 flex h-3 w-3 shrink-0 items-center justify-center rounded-full border ${dotClass}`}
              aria-hidden="true"
            >
              {isComplete ? <span className="h-1 w-1 rounded-full bg-iron" /> : null}
              {isCurrent ? <span className="h-1.5 w-1.5 rounded-full bg-mist" /> : null}
            </span>
            <span
              className={`text-[13px] leading-4 ${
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
