import type { DealStatus } from "@/lib/actions";

const STATUS_STYLES: Record<DealStatus, string> = {
  Open: "bg-graphite text-mist",
  Funded: "bg-info-soft text-info",
  Shipped: "bg-info-soft text-info",
  Disputed: "bg-ember text-[#ffc2c2]",
  Released: "bg-success-soft text-success",
  Refunded: "bg-graphite text-muted",
  Resolved: "bg-success-soft text-success",
  Cancelled: "bg-graphite text-muted",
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
      className={`inline-flex shrink-0 items-center rounded-md px-2 py-1 text-[12px] font-medium leading-none ${STATUS_STYLES[status]} ${className}`}
    >
      {STATUS_LABELS[status]}
    </span>
  );
}
