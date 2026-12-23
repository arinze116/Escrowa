import { ArrowUpRight, Clock } from "lucide-react";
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
      className={`${cardClass} group block p-5 transition-colors hover:border-[#545557] hover:bg-white/[0.015]`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="type-mono text-muted">Deal #{deal.id.toString()}</p>
          <h3 className="mt-1 break-words text-[16px] font-medium leading-6 text-white">{deal.title}</h3>
        </div>
        <StatusBadge status={deal.status} />
      </div>

      <div className="mt-4 flex flex-wrap items-end justify-between gap-2">
        <p className="flex items-baseline gap-1.5">
          <span className="font-mono text-xl font-medium leading-none tracking-[-0.02em] text-white tabular">
            {amountValue}
          </span>
          <span className="text-[10px] font-medium uppercase tracking-[0.06em] text-muted">{amountUnit}</span>
        </p>
        <span className="inline-flex items-center gap-1.5 text-xs text-muted">
          <Clock className="h-4 w-4" aria-hidden="true" />
          Ship {formatWindow(deal.shipWindowSecs)} · Confirm {formatWindow(deal.confirmWindowSecs)}
        </span>
      </div>

      <div className="mt-4 flex items-center justify-between gap-2 border-t border-line/70 pt-3">
        <span className="text-[12px] font-medium text-muted">{roleLabel || "View deal"}</span>
        <ArrowUpRight
          className="h-4 w-4 text-muted transition-colors group-hover:text-white"
          aria-hidden="true"
        />
      </div>
    </Link>
  );
}
