export function LoadingSkeleton({
  rows = 3,
  label = "Loading",
}: {
  rows?: number;
  label?: string;
}) {
  return (
    <div role="status" aria-live="polite" className="space-y-3">
      <span className="sr-only">{label}</span>
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className="card-surface flex h-24 animate-pulse items-center gap-4 p-5" aria-hidden="true">
          <div className="h-10 w-10 shrink-0 rounded-full bg-surface-2" />
          <div className="flex-1 space-y-2.5">
            <div className="h-2.5 w-1/3 rounded-full bg-surface-2" />
            <div className="h-2.5 w-2/3 rounded-full bg-surface-2" />
          </div>
        </div>
      ))}
    </div>
  );
}
