import { CheckCircle2, ExternalLink, Loader2 } from "lucide-react";

import { ErrorAlert } from "@/components/ErrorAlert";
import { useConfig } from "@/context/ConfigContext";
import { useWallet } from "@/context/WalletContext";
import { explorerTxUrl } from "@/lib/config";
import type { MappedError } from "@/lib/errors";
import type { TxProgress, TxStage } from "@/lib/transactions";

const STAGE_LABELS: Record<TxStage, string> = {
  building: "Preparing transaction…",
  simulating: "Checking with Stellar testnet…",
  signing: "Waiting for wallet approval…",
  submitting: "Submitting transaction…",
  pending: "Waiting for confirmation…",
  success: "Transaction confirmed",
};

export function TxStatus({
  progress,
  error,
  txHash,
}: {
  progress: TxProgress | null;
  error: MappedError | null;
  txHash?: string | null;
}) {
  const config = useConfig();
  const { address } = useWallet();
  const hash = progress?.hash ?? txHash ?? null;

  if (error) {
    return (
      <ErrorAlert
        title="That didn't go through"
        action={
          <div className="flex flex-wrap gap-3 text-xs font-medium">
            {hash ? (
              <a
                href={explorerTxUrl(config, hash)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-11 items-center gap-1 underline underline-offset-4 sm:min-h-8"
              >
                View transaction
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
              </a>
            ) : null}
            {error.kind === "insufficient_balance" ? (
              <a
                href={
                  address
                    ? `https://friendbot.stellar.org/?addr=${encodeURIComponent(address)}`
                    : "https://friendbot.stellar.org"
                }
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-11 items-center gap-1 underline underline-offset-4 sm:min-h-8"
              >
                Add testnet XLM with Friendbot
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
              </a>
            ) : null}
          </div>
        }
      >
        {error.message}
      </ErrorAlert>
    );
  }

  if (!progress) return null;

  if (progress.stage === "success") {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex flex-wrap items-center gap-3 rounded-2xl border border-success/25 bg-success-soft px-4 py-3.5 text-[13px] text-success"
      >
        <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
        <span className="font-medium">Transaction confirmed.</span>
        {hash ? (
          <a
            href={explorerTxUrl(config, hash)}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-11 items-center gap-1 font-mono text-xs underline underline-offset-4 sm:min-h-8"
          >
            View on explorer
            <ExternalLink className="h-4 w-4" aria-hidden="true" />
          </a>
        ) : null}
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-wrap items-center gap-3 rounded-2xl border border-info/25 bg-info-soft px-4 py-3.5 text-[13px] text-info"
    >
      <Loader2 className="h-5 w-5 shrink-0 animate-spin" aria-hidden="true" />
      <span className="font-medium">{STAGE_LABELS[progress.stage]}</span>
      {hash ? (
        <a
          href={explorerTxUrl(config, hash)}
          target="_blank"
          rel="noreferrer"
          className="inline-flex min-h-11 items-center gap-1 font-mono text-xs underline underline-offset-4 sm:min-h-8"
        >
          View on explorer
          <ExternalLink className="h-4 w-4" aria-hidden="true" />
        </a>
      ) : null}
    </div>
  );
}
