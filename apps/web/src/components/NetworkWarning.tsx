import { AlertTriangle, RefreshCw } from "lucide-react";

import { useWallet } from "@/context/WalletContext";

export function NetworkWarning() {
  const { address, isCorrectNetwork, networkName, networkError, refreshNetwork } = useWallet();

  if (!address || (isCorrectNetwork && !networkError)) return null;

  return (
    <div role="alert" className="border-b border-danger/30 bg-danger-soft px-4 py-2.5 text-sm text-danger">
      <div className="mx-auto flex max-w-[1120px] flex-wrap items-center justify-between gap-2">
        <span className="flex items-start gap-2">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            {networkError
              ? `We couldn't check your wallet network. ${networkError}`
              : `Your wallet is on ${networkName || "a different network"}. Switch it to Stellar Testnet to continue.`}
          </span>
        </span>
        <button
          type="button"
          onClick={() => void refreshNetwork()}
          className="inline-flex min-h-9 items-center gap-1.5 rounded border border-danger/30 bg-surface px-3 py-1 text-xs font-semibold text-danger hover:bg-danger-soft"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          Check again
        </button>
      </div>
    </div>
  );
}
