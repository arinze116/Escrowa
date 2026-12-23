import { AlertTriangle, Loader2 } from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";

import { ErrorAlert } from "@/components/ErrorAlert";
import { TxStatus } from "@/components/TxStatus";
import { useConfig } from "@/context/ConfigContext";
import { useWallet } from "@/context/WalletContext";
import {
  eventForAction,
  getAvailableActions,
  getViewerRole,
  type ActionId,
  type AvailableAction,
} from "@/lib/actions";
import { formatBps, formatXlm, splitPayout } from "@/lib/amounts";
import type { NormalizedDeal } from "@/lib/deal";
import { mapError, type MappedError } from "@/lib/errors";
import {
  buttonDanger,
  buttonPrimary,
  buttonQuiet,
  buttonSecondary,
  cardClass,
} from "@/lib/styles";
import {
  getBrowserStorage,
  saveStoredHistory,
  submitDealAction,
  toAppError,
  type TxProgress,
} from "@/lib/transactions";

function actionButtonClass(actionId: ActionId): string {
  if (
    actionId === "refund_unshipped" ||
    actionId === "seller_cancel" ||
    actionId === "cancel_open" ||
    actionId === "resolve_buyer"
  ) {
    return buttonDanger;
  }
  if (actionId === "open_dispute") return buttonSecondary;
  return buttonPrimary;
}

function confirmPrompt(actionId: ActionId, deal: NormalizedDeal): string {
  const payout = splitPayout(deal.amount, deal.feeBps);
  switch (actionId) {
    case "seller_cancel":
      return `Cancel this deal and refund ${formatXlm(deal.amount)} to the buyer?`;
    case "resolve_seller":
      return `Pay ${formatXlm(payout.sellerAmount)} to the seller (after a ${formatBps(deal.feeBps)} fee) and close this dispute?`;
    case "resolve_buyer":
      return `Refund ${formatXlm(deal.amount)} to the buyer and close this dispute?`;
    default:
      return "Are you sure you want to continue?";
  }
}

function confirmLabel(actionId: ActionId): string {
  switch (actionId) {
    case "seller_cancel":
      return "Yes, cancel and refund";
    case "resolve_seller":
      return "Yes, pay seller";
    case "resolve_buyer":
      return "Yes, refund buyer";
    default:
      return "Yes, continue";
  }
}

export function ActionPanel({
  deal,
  nowSecs,
  onChanged,
}: {
  deal: NormalizedDeal;
  nowSecs: number;
  onChanged: () => Promise<void>;
}) {
  const config = useConfig();
  const {
    address,
    isCorrectNetwork,
    isConnecting,
    connect,
    refreshNetwork,
    signTransaction,
  } = useWallet();
  const [confirming, setConfirming] = useState<ActionId | null>(null);
  const [activeAction, setActiveAction] = useState<ActionId | null>(null);
  const [progress, setProgress] = useState<TxProgress | null>(null);
  const [error, setError] = useState<MappedError | null>(null);
  const [txHash, setTxHash] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const role = getViewerRole(deal, address);
  const actions = useMemo(
    () =>
      getAvailableActions({
        deal,
        viewerAddress: address,
        nowSecs,
        isCorrectNetwork,
      }),
    [deal, address, nowSecs, isCorrectNetwork],
  );

  const terminal =
    deal.status === "Released" ||
    deal.status === "Refunded" ||
    deal.status === "Resolved" ||
    deal.status === "Cancelled";

  async function handleConnect() {
    setError(null);
    try {
      await connect();
    } catch (err) {
      setError(mapError(err));
    }
  }

  async function runAction(actionId: ActionId) {
    if (!address) return;
    setConfirming(null);
    setActiveAction(actionId);
    setProgress({ stage: "building" });
    setError(null);
    setTxHash(null);
    setSuccessMessage(null);

    try {
      const result = await submitDealAction(
        config,
        { address, signTransaction },
        actionId,
        deal,
        { onProgress: (next) => setProgress(next) },
      );
      const event = eventForAction(actionId);
      saveStoredHistory(getBrowserStorage(), config.contractId, deal.id, {
        hash: result.hash,
        action: event.action,
        label: event.label,
      });
      setTxHash(result.hash);
      setProgress({ stage: "success", hash: result.hash });
      setSuccessMessage("Deal updated. The latest status is shown above.");
      await onChanged();
    } catch (err) {
      const appError = toAppError(err, config);
      setError(appError.mapped);
      if (appError.txHash) setTxHash(appError.txHash);
      setProgress(null);
    } finally {
      setActiveAction(null);
    }
  }

  function renderAction(action: AvailableAction) {
    const isBusy = activeAction !== null;
    const needsWallet = action.id === "fund_deal" && !address;
    const needsNetworkFix = Boolean(address) && !isCorrectNetwork;

    return (
      <div key={action.id} className={`${cardClass} p-5`}>
        <h3 className="text-[15px] font-medium text-white">{action.label}</h3>
        <p className="mt-1.5 text-[13px] leading-5 text-muted">{action.description}</p>

        {action.disabled ? (
          <div className="mt-4 space-y-3">
            <p className="flex items-start gap-2 rounded-xl border border-warning/20 bg-warning-soft px-3 py-2.5 text-[12px] leading-5 text-warning">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{action.reason ?? "This action isn't available right now."}</span>
            </p>
            {needsWallet ? (
              <button
                type="button"
                onClick={() => void handleConnect()}
                disabled={isConnecting}
                className={`${buttonPrimary} w-full sm:w-auto`}
              >
                {isConnecting ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : null}
                {isConnecting ? "Waiting for wallet approval…" : "Connect wallet"}
              </button>
            ) : null}
            {needsNetworkFix ? (
              <button
                type="button"
                onClick={() => void refreshNetwork()}
                className={`${buttonSecondary} w-full sm:w-auto`}
              >
                Check network again
              </button>
            ) : null}
          </div>
        ) : confirming === action.id ? (
          <div className="mt-4 rounded-xl border border-warning/25 bg-warning-soft p-4">
            <p className="text-[13px] leading-5 font-medium text-warning">{confirmPrompt(action.id, deal)}</p>
            <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
              <button
                type="button"
                onClick={() => void runAction(action.id)}
                disabled={isBusy}
                className={`${actionButtonClass(action.id)} w-full sm:w-auto`}
              >
                {isBusy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
                {confirmLabel(action.id)}
              </button>
              <button
                type="button"
                onClick={() => setConfirming(null)}
                disabled={isBusy}
                className={`${buttonSecondary} w-full sm:w-auto`}
              >
                Not now
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-4">
            <button
              type="button"
              onClick={() => {
                if (action.requiresConfirm) {
                  setConfirming(action.id);
                } else {
                  void runAction(action.id);
                }
              }}
              disabled={isBusy}
              className={`${actionButtonClass(action.id)} w-full sm:w-auto`}
            >
              {activeAction === action.id ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : null}
              {action.label}
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <section aria-labelledby="actions-heading" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="actions-heading" className="text-[16px] font-medium text-white">
          Next step
        </h2>
        {address ? (
          <span className="rounded-full border border-line bg-surface-2 px-2.5 py-1 text-[11px] font-medium text-muted">
            {role === "visitor"
              ? deal.status === "Open" && !deal.buyer
                ? "Viewing as a potential buyer"
                : "Viewing as a visitor"
              : `Viewing as the ${role}`}
          </span>
        ) : null}
      </div>

      {successMessage ? <ErrorAlert kind="success">{successMessage}</ErrorAlert> : null}
      <TxStatus progress={progress} error={error} txHash={txHash} />

      {actions.length > 0 ? (
        <div className="space-y-3">{actions.map(renderAction)}</div>
      ) : (
        <div className={`${cardClass} p-5 text-[13px] leading-6 text-muted`}>
          {terminal ? (
            <p>This deal is complete. No further actions are available.</p>
          ) : !address ? (
            <div className="space-y-3">
              <p>Connect your wallet to see the actions available to you for this deal.</p>
              <button
                type="button"
                onClick={() => void handleConnect()}
                disabled={isConnecting}
                className={`${buttonPrimary} w-full sm:w-auto`}
              >
                {isConnecting ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : null}
                {isConnecting ? "Waiting for wallet approval…" : "Connect wallet"}
              </button>
            </div>
          ) : role === "visitor" ? (
            <div className="space-y-2">
              <p>
                Only the seller, buyer, or assigned arbiter can act on this deal. You&apos;re connected as a
                visitor.
              </p>
              <Link to="/dashboard" className={`${buttonQuiet} px-0`}>
                See your own deals
              </Link>
            </div>
          ) : deal.status === "Disputed" ? (
            <p>This dispute is waiting for the arbiter to decide. No other action is available right now.</p>
          ) : (
            <p>No actions are available for your wallet on this deal right now.</p>
          )}
        </div>
      )}

      <p className="text-[12px] leading-5 text-muted">
        Every action is reviewed and approved in your wallet before anything is sent.
      </p>
    </section>
  );
}
