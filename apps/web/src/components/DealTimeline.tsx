import type { TimelineStep } from "@/lib/deal";

export function DealTimeline({ steps }: { steps: TimelineStep[] }) {
  return (
    <ol className="flex flex-col md:flex-row md:items-start md:gap-2" aria-label="Deal progress">
      {steps.map((step, index) => {
        const isLast = index === steps.length - 1;
        const dotClass =
          step.state === "complete"
            ? "border-brand bg-brand"
            : step.state === "current"
              ? "border-brand bg-surface"
              : "border-line bg-surface";
        return (
          <li
            key={`${step.label}-${index}`}
            className="relative flex flex-1 items-start gap-3 pb-5 last:pb-0 md:flex-col md:gap-2 md:pb-0"
          >
            {!isLast ? (
              <span
                aria-hidden="true"
                className={`absolute left-[7px] top-4 h-[calc(100%-12px)] w-px md:left-4 md:top-[7px] md:h-px md:w-[calc(100%-12px)] ${
                  step.state === "complete" ? "bg-brand" : "bg-line"
                }`}
              />
            ) : null}
            <span
              className={`relative z-10 mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-2 ${dotClass}`}
              aria-hidden="true"
            >
              {step.state === "complete" ? <span className="h-1.5 w-1.5 rounded-full bg-on-brand" /> : null}
              {step.state === "current" ? <span className="h-1.5 w-1.5 rounded-full bg-brand" /> : null}
            </span>
            <span className={`text-sm ${step.state === "upcoming" ? "text-muted" : "font-semibold text-ink"}`}>
              {step.label}
              <span className="sr-only">
                {step.state === "complete"
                  ? " (complete)"
                  : step.state === "current"
                    ? " (current)"
                    : " (upcoming)"}
              </span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
