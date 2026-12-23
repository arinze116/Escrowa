import { CheckCheck, CheckCircle2, Circle, RotateCcw, Scale, ShieldCheck, Truck, XCircle } from "lucide-react";

import type { DealStatus } from "@/lib/actions";

const STATUS_STYLES: Record<DealStatus, string> = {
  Open: "border-white/10 bg-graphite text-mist",
  Funded: "border-info/20 bg-info-soft text-info",
  Shipped: "border-info/20 bg-info-soft text-info",
  Disputed: "border-brand/30 bg-ember text-[#ffc2c2]",
  Released: "border-success/20 bg-success-soft text-success",
  Refunded: "border-white/10 bg-graphite text-muted",
  Resolved: "border-success/20 bg-success-soft text-success",
  Cancelled: "border-white/10 bg-graphite text-muted",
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

const STATUS_ICONS = {
  Open: Circle,
  Funded: ShieldCheck,
  Shipped: Truck,
  Disputed: Scale,
  Released: CheckCircle2,
  Refunded: RotateCcw,
  Resolved: CheckCheck,
  Cancelled: XCircle,
} as const;

export function StatusBadge({ status, className = "" }: { status: DealStatus; className?: string }) {
  const Icon = STATUS_ICONS[status];

  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-medium leading-none ${STATUS_STYLES[status]} ${className}`}
    >
      <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
      {STATUS_LABELS[status]}
    </span>
  );
}
