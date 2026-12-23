import { AlertTriangle, RefreshCw } from "lucide-react";

import { useWallet } from "@/context/WalletContext";

export function NetworkWarning() {
  const { address, isCorrectNetwork, networkName, networkError, refreshNetwork } = useWallet();

  if (!address || (isCorrectNetwork && !networkError)) return null;

  return (
    <div role="alert" className="border-b border-brand/25 bg-ember px-4 py-2.5 text-[13px] text-[#ffd1d1]">
      <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-2">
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
          className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-brand/30 bg-black/20 px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-brand/20"
        >
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          Check again
        </button>
      </div>
    </div>
  );
}
