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
    <div className="grid gap-1 sm:grid-cols-[10rem_1fr] sm:gap-4">
      <dt className="type-label text-muted">{label}</dt>
      <dd className="min-w-0 break-all font-mono text-xs leading-5 text-mist">{children}</dd>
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
    <details className="card-surface overflow-hidden">
      <summary className="flex min-h-12 items-center justify-between gap-2 px-5 py-4 text-sm font-medium text-white">
        <span className="flex items-center gap-2">
          Details
          <span className="hidden font-mono text-xs font-normal text-muted sm:inline">
            Contract, wallets and transactions
          </span>
        </span>
        <ChevronDown className="details-chevron h-4 w-4 text-muted" aria-hidden="true" />
      </summary>
      <div className="space-y-6 border-t border-line-soft p-5 sm:p-6">
        <dl className="space-y-3.5">
          <DetailRow label="Deal ID">{deal.id.toString()}</DetailRow>
          <DetailRow label="Amount">{formatXlm(deal.amount)}</DetailRow>
          <DetailRow label="Platform fee">{formatBps(deal.feeBps)} (only when the seller is paid)</DetailRow>
          <DetailRow label="Contract ID">
            <a
              href={explorerContractUrl(config)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-11 items-start gap-1 text-mist underline decoration-line underline-offset-4 transition-colors duration-150 hover:text-white sm:min-h-8"
            >
              {config.contractId}
              <ExternalLink className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            </a>
          </DetailRow>
          <DetailRow label="Token ID">
            <a
              href={`${config.explorerUrl}/contract/${deal.token}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-11 items-start gap-1 text-mist underline decoration-line underline-offset-4 transition-colors duration-150 hover:text-white sm:min-h-8"
            >
              {deal.token}
              <ExternalLink className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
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
          <h3 className="type-label text-muted">Transaction hashes</h3>
          {history.length === 0 ? (
            <p className="mt-2 text-[13px] leading-5 text-muted">
              No recent on-chain transactions were found for this deal. Transactions you send from this
              browser will appear here.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-line-soft border-t border-line-soft">
              {history.map((entry) => (
                <li key={`${entry.hash}-${entry.action}`} className="py-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[13px] font-medium text-mist">{entry.label}</span>
                    {entry.timestampMs ? (
                      <span className="font-mono text-xs text-muted">
                        {formatDateTime(Math.floor(entry.timestampMs / 1000))}
                      </span>
                    ) : null}
                  </div>
                  <a
                    href={explorerTxUrl(config, entry.hash)}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-2 inline-flex min-h-11 items-start gap-1 break-all font-mono text-xs leading-5 text-mist underline decoration-line underline-offset-4 transition-colors duration-150 hover:text-white sm:min-h-8"
                  >
                    {entry.hash}
                    <ExternalLink className="mt-1 h-4 w-4 shrink-0" aria-hidden="true" />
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
