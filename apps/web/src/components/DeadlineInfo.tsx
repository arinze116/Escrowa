import { Clock } from "lucide-react";

import { formatCountdown, formatDateTime, isAfterDeadline, secondsRemaining } from "@/lib/countdown";
import type { NormalizedDeal } from "@/lib/deal";
import { cardClass } from "@/lib/styles";

export function DeadlineInfo({ deal, nowSecs }: { deal: NormalizedDeal; nowSecs: number }) {
  if (deal.status !== "Funded" && deal.status !== "Shipped") return null;

  const isFunded = deal.status === "Funded";
  const deadline = isFunded ? deal.fundedAt + deal.shipWindowSecs : deal.shippedAt + deal.confirmWindowSecs;
  const closed = isAfterDeadline(nowSecs, deadline);
  const remaining = secondsRemaining(nowSecs, deadline);
  const deadlineLabel = formatDateTime(deadline);

  let title: string;
  let detail: string;

  if (isFunded) {
    title = "Ship window";
    detail = closed
      ? `The ship window closed on ${deadlineLabel}. The buyer can now reclaim the payment.`
      : `The buyer can reclaim the payment after ${deadlineLabel}.`;
  } else {
    title = "Confirm window";
    detail = closed
      ? `The confirm window closed on ${deadlineLabel}. The seller can now claim the payment.`
      : `Confirm delivery before ${deadlineLabel}. After that, the seller can claim the payment.`;
  }

  return (
    <div className={`${cardClass} p-4`}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          <Clock className="h-4 w-4 text-brand" aria-hidden="true" />
          <h2 className="text-sm font-semibold text-ink">{title}</h2>
        </div>
        <span className="font-mono text-sm font-semibold tabular text-brand" aria-live="off">
          {closed ? "Closed" : formatCountdown(remaining)}
        </span>
      </div>
      <p className="mt-1.5 text-sm text-muted">{detail}</p>
    </div>
  );
}
