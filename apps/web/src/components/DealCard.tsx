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
  const [amountValue, amountUnit] = formatXlm(deal.amount).split(" ");

  return (
    <Link
      to={`/deal/${deal.id.toString()}`}
      className={`${cardClass} group block p-4 transition-colors duration-150 hover:border-line hover:bg-white/[0.02] sm:p-5`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="type-mono text-muted">Deal #{deal.id.toString()}</p>
          <h3 className="mt-1 break-words text-[15px] font-medium leading-6 text-white">{deal.title}</h3>
        </div>
        <StatusBadge status={deal.status} />
      </div>

      <div className="mt-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <p className="flex items-baseline gap-2">
          <span className="font-mono text-lg font-medium leading-none tracking-[-0.02em] text-white tabular">
            {amountValue}
          </span>
          <span className="text-xs text-muted">{amountUnit}</span>
        </p>
        <span className="text-xs text-muted">
          Ship {formatWindow(deal.shipWindowSecs)}, confirm {formatWindow(deal.confirmWindowSecs)}
        </span>
      </div>

      <p className="mt-3 border-t border-line-soft pt-3 text-xs text-muted">{roleLabel || "View deal"}</p>
    </Link>
  );
}
