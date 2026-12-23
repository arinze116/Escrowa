import { FlaskConical } from "lucide-react";

export function TestnetBanner() {
  return (
    <div
      role="note"
      className="border-b border-warning/20 bg-[#14110c] px-4 py-1.5 text-center text-[11px] font-medium tracking-[0.04em] text-warning"
    >
      <span className="inline-flex items-center gap-2">
        <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
        Stellar testnet · demo money only
      </span>
    </div>
  );
}
