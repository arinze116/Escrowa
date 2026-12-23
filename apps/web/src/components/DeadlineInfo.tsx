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
    <div className={`${cardClass} p-5`}>
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-line bg-surface-2 text-muted">
            <Clock className="h-5 w-5" aria-hidden="true" />
          </span>
          <h2 className="type-h3 text-white">{title}</h2>
        </div>
        <span
          className={`font-mono text-[13px] font-medium tabular ${closed ? "text-muted" : "text-info"}`}
          aria-live="off"
        >
          {closed ? "Closed" : formatCountdown(remaining)}
        </span>
      </div>
      <p className="type-small mt-3 text-muted">{detail}</p>
    </div>
  );
}
