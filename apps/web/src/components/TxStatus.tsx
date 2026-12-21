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
          <div className="flex flex-wrap gap-3 text-xs font-semibold">
            {hash ? (
              <a
                href={explorerTxUrl(config, hash)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 underline underline-offset-2"
              >
                View transaction
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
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
                className="inline-flex items-center gap-1 underline underline-offset-2"
              >
                Add testnet XLM with Friendbot
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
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
        className="flex flex-wrap items-center gap-3 rounded-lg border border-success/30 bg-success-soft px-4 py-3 text-sm text-success"
      >
        <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
        <span className="font-semibold">Transaction confirmed.</span>
        {hash ? (
          <a
            href={explorerTxUrl(config, hash)}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 font-mono text-xs underline underline-offset-2"
          >
            View on explorer
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </a>
        ) : null}
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-wrap items-center gap-3 rounded-lg border border-brand/25 bg-brand-soft px-4 py-3 text-sm text-brand"
    >
      <Loader2 className="h-5 w-5 shrink-0 animate-spin" aria-hidden="true" />
      <span className="font-semibold">{STAGE_LABELS[progress.stage]}</span>
      {hash ? (
        <a
          href={explorerTxUrl(config, hash)}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 font-mono text-xs underline underline-offset-2"
        >
          View on explorer
          <ExternalLink className="h-3 w-3" aria-hidden="true" />
        </a>
      ) : null}
    </div>
  );
}
