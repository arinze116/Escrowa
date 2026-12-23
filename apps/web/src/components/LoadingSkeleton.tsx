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
        <div key={index} className="card-surface animate-pulse space-y-3 p-5" aria-hidden="true">
          <div className="h-2.5 w-1/5 rounded-full bg-surface-2" />
          <div className="h-3 w-2/3 rounded-full bg-surface-2" />
          <div className="h-2.5 w-1/3 rounded-full bg-surface-2" />
        </div>
      ))}
    </div>
  );
}
