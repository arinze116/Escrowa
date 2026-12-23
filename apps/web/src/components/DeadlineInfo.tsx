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
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="type-h3 text-white">{title}</h2>
        <span
          className={`font-mono text-[13px] font-medium tabular ${closed ? "text-muted" : "text-info"}`}
          aria-live="off"
        >
          {closed ? "Closed" : formatCountdown(remaining)}
        </span>
      </div>
      <p className="type-small mt-2 text-muted">{detail}</p>
    </div>
  );
}
