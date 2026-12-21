import type { DealStatus } from "@/lib/actions";

const STATUS_STYLES: Record<DealStatus, string> = {
  Open: "bg-brand-soft text-brand",
  Funded: "bg-warning-soft text-warning",
  Shipped: "bg-brand-soft text-brand",
  Disputed: "bg-danger-soft text-danger",
  Released: "bg-success-soft text-success",
  Refunded: "bg-surface-2 text-muted",
  Resolved: "bg-success-soft text-success",
  Cancelled: "bg-surface-2 text-muted",
};

const STATUS_LABELS: Record<DealStatus, string> = {
  Open: "Open",
  Funded: "Payment held",
  Shipped: "Shipped",
  Disputed: "Disputed",
  Released: "Paid",
  Refunded: "Refunded",
  Resolved: "Resolved",
  Cancelled: "Cancelled",
};

export function StatusBadge({ status, className = "" }: { status: DealStatus; className?: string }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded px-2.5 py-1 text-xs font-semibold tracking-wide ${STATUS_STYLES[status]} ${className}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
      {STATUS_LABELS[status]}
    </span>
  );
}
