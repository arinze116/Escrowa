import { describe, expect, it } from "vitest";

import {
  getAvailableActions,
  getViewerRole,
  type ActionDeal,
  type ActionId,
  type DealStatus,
  type ViewerRole,
} from "./actions";

const SELLER = "GSELLER";
const BUYER = "GBUYER";
const ARBITER = "GARBITER";
const OUTSIDER = "GOUTSIDER";
const FUNDED_AT = 1_000_000;
const SHIPPED_AT = 1_000_100;
const SHIP_WINDOW = 60;
const CONFIRM_WINDOW = 120;
const SHIP_DEADLINE = FUNDED_AT + SHIP_WINDOW;
const CONFIRM_DEADLINE = SHIPPED_AT + CONFIRM_WINDOW;

function makeDeal(overrides: Partial<ActionDeal> = {}): ActionDeal {
  return {
    status: "Open",
    seller: SELLER,
    buyer: BUYER,
    arbiter: ARBITER,
    amount: 50_000_000n,
    feeBps: 100,
    shipWindowSecs: SHIP_WINDOW,
    confirmWindowSecs: CONFIRM_WINDOW,
    fundedAt: FUNDED_AT,
    shippedAt: SHIPPED_AT,
    disputedAt: 0,
    ...overrides,
  };
}

function actionsFor(
  deal: ActionDeal,
  viewerAddress: string | null,
  nowSecs: number,
  isCorrectNetwork = true,
) {
  return getAvailableActions({ deal, viewerAddress, nowSecs, isCorrectNetwork });
}

const expectedIds: Record<DealStatus, Record<ViewerRole, ActionId[]>> = {
  Open: {
    seller: ["cancel_open"],
    buyer: ["fund_deal"],
    arbiter: [],
    visitor: ["fund_deal"],
  },
  Funded: {
    seller: ["mark_shipped", "seller_cancel"],
    buyer: ["refund_unshipped"],
    arbiter: [],
    visitor: [],
  },
  Shipped: {
    seller: ["claim_after_timeout", "open_dispute"],
    buyer: ["confirm_delivery", "open_dispute"],
    arbiter: [],
    visitor: [],
  },
  Disputed: {
    seller: [],
    buyer: [],
    arbiter: ["resolve_seller", "resolve_buyer"],
    visitor: [],
  },
  Released: { seller: [], buyer: [], arbiter: [], visitor: [] },
  Refunded: { seller: [], buyer: [], arbiter: [], visitor: [] },
  Resolved: { seller: [], buyer: [], arbiter: [], visitor: [] },
  Cancelled: { seller: [], buyer: [], arbiter: [], visitor: [] },
};

describe("viewer roles", () => {
  it("derives seller, buyer, arbiter, visitor, and disconnected roles", () => {
    const deal = makeDeal();
    expect(getViewerRole(deal, SELLER)).toBe("seller");
    expect(getViewerRole(deal, BUYER)).toBe("buyer");
    expect(getViewerRole(deal, ARBITER)).toBe("arbiter");
    expect(getViewerRole(deal, OUTSIDER)).toBe("visitor");
    expect(getViewerRole(deal, null)).toBe("visitor");
  });
});

describe("role and status action matrix", () => {
  for (const status of Object.keys(expectedIds) as DealStatus[]) {
    for (const role of ["seller", "buyer", "arbiter", "visitor"] as ViewerRole[]) {
      it(`${status} / ${role}`, () => {
        const deal = makeDeal({ status });
        const address =
          role === "seller"
            ? SELLER
            : role === "buyer"
              ? BUYER
              : role === "arbiter"
                ? ARBITER
                : OUTSIDER;
        const nowSecs =
          status === "Funded"
            ? FUNDED_AT + 50
            : status === "Open"
              ? FUNDED_AT
              : SHIPPED_AT + 50;

        const actions = actionsFor(deal, address, nowSecs);
        expect(actions.map((action) => action.id)).toEqual(
          expectedIds[status][role],
        );
      });
    }
  }
});

describe("Open deal funding", () => {
  it("lets an assigned buyer fund and explains why others cannot", () => {
    const deal = makeDeal();
    const buyerActions = actionsFor(deal, BUYER, FUNDED_AT);
    expect(buyerActions).toHaveLength(1);
    expect(buyerActions[0]).toMatchObject({ id: "fund_deal", disabled: false });

    const visitorActions = actionsFor(deal, OUTSIDER, FUNDED_AT);
    expect(visitorActions[0]).toMatchObject({ id: "fund_deal", disabled: true });
    expect(visitorActions[0]?.reason).toMatch(/reserved for a different buyer/i);

    const disconnectedActions = actionsFor(deal, null, FUNDED_AT);
    expect(disconnectedActions[0]).toMatchObject({
      id: "fund_deal",
      disabled: true,
    });
    expect(disconnectedActions[0]?.reason).toMatch(/connect your wallet/i);
  });

  it("lets any connected non-seller, non-arbiter wallet fund an unassigned deal", () => {
    const deal = makeDeal({ buyer: null });
    const visitorActions = actionsFor(deal, OUTSIDER, FUNDED_AT);
    expect(visitorActions[0]).toMatchObject({ id: "fund_deal", disabled: false });

    expect(actionsFor(deal, SELLER, FUNDED_AT).map((a) => a.id)).toEqual([
      "cancel_open",
    ]);
    expect(actionsFor(deal, ARBITER, FUNDED_AT)).toEqual([]);
  });
});

describe("timing boundaries", () => {
  it("allows refund only strictly after the ship deadline", () => {
    const deal = makeDeal({ status: "Funded" });
    const atDeadline = actionsFor(deal, BUYER, SHIP_DEADLINE);
    expect(atDeadline[0]).toMatchObject({ id: "refund_unshipped", disabled: true });
    expect(atDeadline[0]?.reason).toMatch(/Available after/i);

    const afterDeadline = actionsFor(deal, BUYER, SHIP_DEADLINE + 1);
    expect(afterDeadline[0]).toMatchObject({
      id: "refund_unshipped",
      disabled: false,
    });
  });

  it("allows timeout claim only strictly after the confirm deadline", () => {
    const deal = makeDeal({ status: "Shipped" });
    const atDeadline = actionsFor(deal, SELLER, CONFIRM_DEADLINE);
    expect(atDeadline[0]).toMatchObject({
      id: "claim_after_timeout",
      disabled: true,
    });
    expect(atDeadline[0]?.reason).toMatch(/Available after/i);

    const afterDeadline = actionsFor(deal, SELLER, CONFIRM_DEADLINE + 1);
    expect(afterDeadline[0]).toMatchObject({
      id: "claim_after_timeout",
      disabled: false,
    });
  });

  it("allows opening a dispute through the confirm deadline, then closes it", () => {
    const deal = makeDeal({ status: "Shipped" });
    for (const roleAddress of [SELLER, BUYER]) {
      const atDeadline = actionsFor(deal, roleAddress, CONFIRM_DEADLINE);
      const dispute = atDeadline.find((a) => a.id === "open_dispute");
      expect(dispute).toMatchObject({ disabled: false });

      const afterDeadline = actionsFor(deal, roleAddress, CONFIRM_DEADLINE + 1);
      const closed = afterDeadline.find((a) => a.id === "open_dispute");
      expect(closed).toMatchObject({ disabled: true });
      expect(closed?.reason).toMatch(/dispute window closed/i);
    }
  });

  it("keeps buyer confirmation available after the confirm deadline", () => {
    const deal = makeDeal({ status: "Shipped" });
    const actions = actionsFor(deal, BUYER, CONFIRM_DEADLINE + 500);
    expect(actions.find((a) => a.id === "confirm_delivery")).toMatchObject({
      disabled: false,
    });
  });
});

describe("network gating", () => {
  it("disables otherwise-available actions on the wrong network", () => {
    const openDeal = makeDeal();
    const fund = actionsFor(openDeal, BUYER, FUNDED_AT, false)[0];
    expect(fund).toMatchObject({ id: "fund_deal", disabled: true });
    expect(fund?.reason).toMatch(/Stellar Testnet/i);

    const fundedDeal = makeDeal({ status: "Funded" });
    const sellerActions = actionsFor(fundedDeal, SELLER, FUNDED_AT + 10, false);
    expect(sellerActions.every((action) => action.disabled)).toBe(true);
    expect(sellerActions.every((action) => /Stellar Testnet/i.test(action.reason ?? ""))).toBe(
      true,
    );

    const buyerRefund = actionsFor(fundedDeal, BUYER, FUNDED_AT + 10, false)[0];
    expect(buyerRefund?.reason).toMatch(/Available after/i);

    const disputedDeal = makeDeal({ status: "Disputed" });
    const resolveActions = actionsFor(disputedDeal, ARBITER, SHIPPED_AT + 50, false);
    expect(resolveActions.every((action) => action.disabled)).toBe(true);
    expect(resolveActions.every((action) => /Stellar Testnet/i.test(action.reason ?? ""))).toBe(
      true,
    );
  });
});

describe("arbiter resolution actions", () => {
  it("offers two clear resolution choices to the arbiter only", () => {
    const deal = makeDeal({ status: "Disputed" });
    const actions = actionsFor(deal, ARBITER, SHIPPED_AT + 50);
    expect(actions.map((action) => action.label)).toEqual([
      "Pay seller",
      "Refund buyer",
    ]);
    expect(actions.every((action) => action.requiresConfirm)).toBe(true);
  });
});
