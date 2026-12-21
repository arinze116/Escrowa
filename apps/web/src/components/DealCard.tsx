import { ArrowRight, Clock } from "lucide-react";
import { Link } from "react-router-dom";

import { StatusBadge } from "@/components/StatusBadge";
import { getViewerRole } from "@/lib/actions";
import { formatXlm } from "@/lib/amounts";
import { formatWindow } from "@/lib/countdown";
import type { NormalizedDeal } from "@/lib/deal";
import { cardClass } from "@/lib/styles";

const ROLE_LABELS = {
  seller: "You're the seller",
  buyer: "You're the buyer",
  arbiter: "You're the arbiter",
  visitor: "",
} as const;

export function DealCard({ deal, viewerAddress }: { deal: NormalizedDeal; viewerAddress?: string | null }) {
  const role = getViewerRole(deal, viewerAddress ?? null);
  const roleLabel = ROLE_LABELS[role];

  return (
    <Link
      to={`/deal/${deal.id.toString()}`}
      className={`${cardClass} block p-4 transition-colors hover:border-brand`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-muted">Deal #{deal.id.toString()}</p>
          <h3 className="mt-0.5 break-words text-base font-semibold text-ink">{deal.title}</h3>
        </div>
        <StatusBadge status={deal.status} />
      </div>

      <div className="mt-3 flex flex-wrap items-end justify-between gap-2">
        <p className="font-mono text-lg font-semibold tabular text-ink">{formatXlm(deal.amount)}</p>
        <span className="inline-flex items-center gap-1 text-xs text-muted">
          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
          Ship {formatWindow(deal.shipWindowSecs)} · Confirm {formatWindow(deal.confirmWindowSecs)}
        </span>
      </div>

      <div className="mt-3 flex items-center justify-between gap-2 border-t border-line pt-3">
        <span className="text-xs font-medium text-brand">{roleLabel || "View deal"}</span>
        <ArrowRight className="h-4 w-4 text-brand" aria-hidden="true" />
      </div>
    </Link>
  );
}
