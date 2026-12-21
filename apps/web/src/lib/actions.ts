import { describeDeadline } from "./countdown";

export type DealStatus =
  | "Open"
  | "Funded"
  | "Shipped"
  | "Disputed"
  | "Released"
  | "Refunded"
  | "Resolved"
  | "Cancelled";

export type ViewerRole = "seller" | "buyer" | "arbiter" | "visitor";

export type ActionId =
  | "fund_deal"
  | "mark_shipped"
  | "confirm_delivery"
  | "claim_after_timeout"
  | "refund_unshipped"
  | "seller_cancel"
  | "cancel_open"
  | "open_dispute"
  | "resolve_seller"
  | "resolve_buyer";

export interface ActionDeal {
  status: DealStatus;
  seller: string;
  buyer: string | null;
  arbiter: string;
  amount: bigint;
  feeBps: number;
  shipWindowSecs: number;
  confirmWindowSecs: number;
  fundedAt: number;
  shippedAt: number;
  disputedAt: number;
}

export interface AvailableAction {
  id: ActionId;
  label: string;
  description: string;
  disabled: boolean;
  reason?: string;
  requiresConfirm?: boolean;
}

export interface ActionContext {
  deal: ActionDeal;
  viewerAddress: string | null;
  nowSecs: number;
  isCorrectNetwork: boolean;
}

const NETWORK_REASON = "Switch your wallet to Stellar Testnet to continue.";

export function getViewerRole(
  deal: Pick<ActionDeal, "seller" | "buyer" | "arbiter">,
  viewerAddress: string | null,
): ViewerRole {
  if (!viewerAddress) return "visitor";
  if (viewerAddress === deal.seller) return "seller";
  if (deal.buyer && viewerAddress === deal.buyer) return "buyer";
  if (viewerAddress === deal.arbiter) return "arbiter";
  return "visitor";
}

function networkGate(action: AvailableAction, isCorrectNetwork: boolean): AvailableAction {
  if (isCorrectNetwork || action.disabled) return action;
  return { ...action, disabled: true, reason: NETWORK_REASON };
}

function action(
  id: ActionId,
  label: string,
  description: string,
  options: { disabled?: boolean; reason?: string; requiresConfirm?: boolean } = {},
): AvailableAction {
  return {
    id,
    label,
    description,
    disabled: options.disabled ?? false,
    reason: options.reason,
    requiresConfirm: options.requiresConfirm,
  };
}

export function getAvailableActions({
  deal,
  viewerAddress,
  nowSecs,
  isCorrectNetwork,
}: ActionContext): AvailableAction[] {
  const role = getViewerRole(deal, viewerAddress);
  const shipDeadline = deal.fundedAt + deal.shipWindowSecs;
  const confirmDeadline = deal.shippedAt + deal.confirmWindowSecs;
  let actions: AvailableAction[] = [];

  if (deal.status === "Open") {
    if (role === "seller") {
      actions = [
        action("cancel_open", "Cancel deal", "Cancel this unfunded deal and close the link."),
      ];
    } else if (role === "buyer") {
      actions = [
        action("fund_deal", "Fund this deal", "Send your payment to be held safely until delivery is confirmed."),
      ];
    } else if (role === "visitor") {
      if (deal.buyer) {
        actions = [
          action("fund_deal", "Fund this deal", "This deal is reserved for a specific buyer.", {
            disabled: true,
            reason: viewerAddress
              ? "This deal is reserved for a different buyer."
              : "Connect your wallet to check whether this deal is reserved for you.",
          }),
        ];
      } else {
        actions = [
          action("fund_deal", "Fund this deal", "Send your payment to be held safely until delivery is confirmed.", {
            disabled: !viewerAddress,
            reason: viewerAddress ? undefined : "Connect your wallet to fund this deal.",
          }),
        ];
      }
    }
  } else if (deal.status === "Funded") {
    if (role === "seller") {
      actions = [
        action("mark_shipped", "Mark as shipped", "Tell the buyer the item is on its way."),
        action(
          "seller_cancel",
          "Cancel and refund buyer",
          "Cancel before shipping and return the full payment to the buyer.",
          { requiresConfirm: true },
        ),
      ];
    } else if (role === "buyer") {
      const timing = describeDeadline(nowSecs, shipDeadline, "after");
      actions = [
        action("refund_unshipped", "Refund unshipped payment", "Reclaim your full payment if the seller does not ship in time.", {
          disabled: timing.state !== "available",
          reason: timing.state !== "available" ? timing.shortLabel : undefined,
        }),
      ];
    }
  } else if (deal.status === "Shipped") {
    if (role === "seller") {
      const claimTiming = describeDeadline(nowSecs, confirmDeadline, "after");
      const disputeTiming = describeDeadline(nowSecs, confirmDeadline, "before");
      actions = [
        action("claim_after_timeout", "Claim after timeout", "Receive payment if the buyer does not confirm or dispute in time.", {
          disabled: claimTiming.state !== "available",
          reason: claimTiming.state !== "available" ? claimTiming.shortLabel : undefined,
        }),
        action("open_dispute", "Open a dispute", "Ask the arbiter to review the delivery before the window closes.", {
          disabled: disputeTiming.state !== "available",
          reason:
            disputeTiming.state !== "available"
              ? "The dispute window closed after the confirmation deadline."
              : undefined,
        }),
      ];
    } else if (role === "buyer") {
      const disputeTiming = describeDeadline(nowSecs, confirmDeadline, "before");
      actions = [
        action("confirm_delivery", "Confirm delivery", "Release the held payment to the seller."),
        action("open_dispute", "Open a dispute", "Ask the arbiter to review the delivery before the window closes.", {
          disabled: disputeTiming.state !== "available",
          reason:
            disputeTiming.state !== "available"
              ? "The dispute window closed after the confirmation deadline."
              : undefined,
        }),
      ];
    }
  } else if (deal.status === "Disputed" && role === "arbiter") {
    actions = [
      action("resolve_seller", "Pay seller", "Release the held payment to the seller, minus the platform fee.", {
        requiresConfirm: true,
      }),
      action("resolve_buyer", "Refund buyer", "Return the full held payment to the buyer.", {
        requiresConfirm: true,
      }),
    ];
  }

  return actions.map((item) => networkGate(item, isCorrectNetwork));
}

const ACTION_EVENTS: Record<ActionId, { action: string; label: string }> = {
  fund_deal: { action: "deal_funded", label: "Payment funded" },
  mark_shipped: { action: "deal_shipped", label: "Marked as shipped" },
  confirm_delivery: { action: "deal_released", label: "Payment released" },
  claim_after_timeout: { action: "deal_released", label: "Payment released" },
  refund_unshipped: { action: "deal_refunded", label: "Payment refunded" },
  seller_cancel: { action: "deal_refunded", label: "Payment refunded" },
  cancel_open: { action: "deal_cancelled", label: "Deal cancelled" },
  open_dispute: { action: "deal_disputed", label: "Dispute opened" },
  resolve_seller: { action: "deal_resolved", label: "Dispute resolved" },
  resolve_buyer: { action: "deal_resolved", label: "Dispute resolved" },
};

export function eventForAction(id: ActionId): { action: string; label: string } {
  return ACTION_EVENTS[id];
}
