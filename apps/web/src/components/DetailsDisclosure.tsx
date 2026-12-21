import { ChevronDown, ExternalLink } from "lucide-react";
import type { ReactNode } from "react";

import { useConfig } from "@/context/ConfigContext";
import { formatBps, formatXlm } from "@/lib/amounts";
import { explorerContractUrl, explorerTxUrl } from "@/lib/config";
import { formatDateTime, formatWindow } from "@/lib/countdown";
import type { NormalizedDeal } from "@/lib/deal";
import type { HistoryEntry } from "@/lib/transactions";

function DetailRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid gap-1 sm:grid-cols-[9rem_1fr] sm:gap-3">
      <dt className="text-xs font-semibold uppercase tracking-wide text-muted">{label}</dt>
      <dd className="min-w-0 break-all font-mono text-xs text-ink">{children}</dd>
    </div>
  );
}

export function DetailsDisclosure({
  deal,
  history,
}: {
  deal: NormalizedDeal;
  history: HistoryEntry[];
}) {
  const config = useConfig();

  return (
    <details className="rounded-lg border border-line bg-surface">
      <summary className="flex min-h-11 items-center justify-between gap-2 rounded-lg px-4 py-3 text-sm font-semibold text-ink">
        Details
        <ChevronDown className="details-chevron h-4 w-4 text-muted transition-transform" aria-hidden="true" />
      </summary>
      <div className="space-y-5 border-t border-line p-4">
        <dl className="space-y-3">
          <DetailRow label="Deal ID">{deal.id.toString()}</DetailRow>
          <DetailRow label="Amount">{formatXlm(deal.amount)}</DetailRow>
          <DetailRow label="Platform fee">{formatBps(deal.feeBps)} (only when the seller is paid)</DetailRow>
          <DetailRow label="Contract ID">
            <a
              href={explorerContractUrl(config)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-brand underline underline-offset-2"
            >
              {config.contractId}
              <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
            </a>
          </DetailRow>
          <DetailRow label="Token ID">
            <a
              href={`${config.explorerUrl}/contract/${deal.token}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-brand underline underline-offset-2"
            >
              {deal.token}
              <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
            </a>
          </DetailRow>
          <DetailRow label="Seller">{deal.seller}</DetailRow>
          <DetailRow label="Buyer">{deal.buyer ?? "Not assigned yet"}</DetailRow>
          <DetailRow label="Arbiter">{deal.arbiter}</DetailRow>
          <DetailRow label="Ship window">{formatWindow(deal.shipWindowSecs)}</DetailRow>
          <DetailRow label="Confirm window">{formatWindow(deal.confirmWindowSecs)}</DetailRow>
          {deal.fundedAt > 0 ? (
            <DetailRow label="Funded at">{formatDateTime(deal.fundedAt)}</DetailRow>
          ) : null}
          {deal.shippedAt > 0 ? (
            <DetailRow label="Shipped at">{formatDateTime(deal.shippedAt)}</DetailRow>
          ) : null}
          {deal.disputedAt > 0 ? (
            <DetailRow label="Disputed at">{formatDateTime(deal.disputedAt)}</DetailRow>
          ) : null}
        </dl>

        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wide text-muted">Transaction hashes</h3>
          {history.length === 0 ? (
            <p className="mt-2 text-sm text-muted">
              No transactions recorded yet. Recent on-chain activity and transactions you send from this
              browser will appear here.
            </p>
          ) : (
            <ul className="mt-2 space-y-2">
              {history.map((entry) => (
                <li key={`${entry.hash}-${entry.action}`} className="rounded border border-line bg-surface-2 p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-medium text-ink">{entry.label}</span>
                    {entry.timestampMs ? (
                      <span className="text-xs text-muted">
                        {formatDateTime(Math.floor(entry.timestampMs / 1000))}
                      </span>
                    ) : null}
                  </div>
                  <a
                    href={explorerTxUrl(config, entry.hash)}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-1 inline-flex items-center gap-1 break-all font-mono text-xs text-brand underline underline-offset-2"
                  >
                    {entry.hash}
                    <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </details>
  );
}
