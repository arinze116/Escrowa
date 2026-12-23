import { useWallet } from "@/context/WalletContext";

export function NetworkWarning() {
  const { address, isCorrectNetwork, networkName, networkError, refreshNetwork } = useWallet();

  if (!address || (isCorrectNetwork && !networkError)) return null;

  return (
    <div role="alert" className="border-b border-brand/25 bg-ember px-4 py-2.5 text-[13px] text-[#ffd1d1]">
      <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-2 px-0 sm:px-2 lg:px-4">
        <span>
          {networkError
            ? `We couldn't check your wallet network. ${networkError}`
            : `Your wallet is on ${networkName || "a different network"}. Switch it to Stellar Testnet to continue.`}
        </span>
        <button
          type="button"
          onClick={() => void refreshNetwork()}
          className="inline-flex min-h-11 items-center rounded-full border border-brand/30 px-3.5 text-xs font-medium text-white transition-colors duration-150 hover:bg-brand/15"
        >
          Check again
        </button>
      </div>
    </div>
  );
}
