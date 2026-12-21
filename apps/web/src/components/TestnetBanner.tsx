import { FlaskConical } from "lucide-react";

export function TestnetBanner() {
  return (
    <div
      role="note"
      className="border-b border-warning/20 bg-warning-soft px-4 py-2 text-center text-xs font-semibold tracking-wide text-warning sm:text-sm"
    >
      <span className="inline-flex items-center gap-2">
        <FlaskConical className="h-4 w-4" aria-hidden="true" />
        Stellar testnet · demo money only
      </span>
    </div>
  );
}
