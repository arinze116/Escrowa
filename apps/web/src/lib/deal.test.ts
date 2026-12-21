import { describe, expect, it } from "vitest";

import { normalizeDeal, parseDealId, statusTag, timelineForDeal } from "./deal";

function rawDeal(status: string, extra: Record<string, unknown> = {}) {
  return {
    amount: 50_000_000n,
    arbiter: "GARBITER",
    buyer: "GBUYER",
    confirm_window_secs: 120n,
    disputed_at: 0n,
    fee_bps: 100,
    funded_at: 1_000_000n,
    id: 6n,
    seller: "GSELLER",
    ship_window_secs: 60n,
    shipped_at: 1_000_100n,
    status: { tag: status },
    title: "Test deal",
    token: "CTOKEN",
    ...extra,
  };
}

describe("deal normalization and timeline", () => {
  it("normalizes generated binding deals", () => {
    const deal = normalizeDeal(rawDeal("Open") as never);
    expect(deal.id).toBe(6n);
    expect(deal.status).toBe("Open");
    expect(deal.buyer).toBe("GBUYER");
    expect(deal.amount).toBe(50_000_000n);
    expect(deal.feeBps).toBe(100);
    expect(deal.shipWindowSecs).toBe(60);
    expect(deal.confirmWindowSecs).toBe(120);
  });

  it("treats a missing buyer as null", () => {
    const deal = normalizeDeal(rawDeal("Open", { buyer: undefined }) as never);
    expect(deal.buyer).toBeNull();
  });

  it("handles string statuses and rejects unknown statuses", () => {
    expect(statusTag("Shipped")).toBe("Shipped");
    expect(statusTag({ tag: "Disputed" })).toBe("Disputed");
    expect(() => statusTag("Bogus" as never)).toThrow();
  });

  it("builds a status-aware timeline", () => {
    expect(
      timelineForDeal(normalizeDeal(rawDeal("Open") as never)).map((s) => s.label),
    ).toEqual(["Created", "Funded", "Shipped", "Released"]);
    expect(
      timelineForDeal(normalizeDeal(rawDeal("Funded") as never)).map((s) => s.label),
    ).toEqual(["Created", "Funded", "Shipped", "Released"]);
    expect(
      timelineForDeal(normalizeDeal(rawDeal("Shipped") as never)).map((s) => s.label),
    ).toEqual(["Created", "Funded", "Shipped", "Released"]);
    expect(
      timelineForDeal(normalizeDeal(rawDeal("Released") as never)).map((s) => s.label),
    ).toEqual(["Created", "Funded", "Shipped", "Released"]);
    expect(
      timelineForDeal(normalizeDeal(rawDeal("Refunded") as never)).map((s) => s.label),
    ).toEqual(["Created", "Funded", "Refunded"]);
    expect(
      timelineForDeal(normalizeDeal(rawDeal("Cancelled") as never)).map((s) => s.label),
    ).toEqual(["Created", "Cancelled"]);
    expect(
      timelineForDeal(normalizeDeal(rawDeal("Disputed") as never)).map((s) => s.label),
    ).toEqual(["Created", "Funded", "Shipped", "Disputed", "Resolved"]);
    expect(
      timelineForDeal(normalizeDeal(rawDeal("Resolved") as never)).map((s) => s.label),
    ).toEqual(["Created", "Funded", "Shipped", "Disputed", "Resolved"]);
  });
});

describe("deal id parsing", () => {
  it("accepts positive integer deal ids and rejects other route values", () => {
    expect(parseDealId("9")).toBe(9n);
    expect(parseDealId("0010")).toBe(10n);
    expect(parseDealId("0")).toBeNull();
    expect(parseDealId("-3")).toBeNull();
    expect(parseDealId("9.5")).toBeNull();
    expect(parseDealId("abc")).toBeNull();
    expect(parseDealId("")).toBeNull();
    expect(parseDealId(undefined)).toBeNull();
  });
});
