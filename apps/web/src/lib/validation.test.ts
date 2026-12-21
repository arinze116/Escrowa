import { Keypair } from "@stellar/stellar-sdk";
import { describe, expect, it } from "vitest";

import { validateCreateDeal } from "./validation";

const seller = Keypair.random().publicKey();
const buyer = Keypair.random().publicKey();
const arbiter = Keypair.random().publicKey();

describe("create deal validation", () => {
  it("accepts a valid deal and converts XLM to stroops", () => {
    const result = validateCreateDeal({
      title: "Handmade bag",
      amountXlm: "5",
      shipWindowSecs: 86_400,
      confirmWindowSecs: 604_800,
      buyerAddress: "",
      arbiterAddress: arbiter,
      sellerAddress: seller,
    });
    expect(result.ok).toBe(true);
    expect(result.amountStroops).toBe(50_000_000n);
    expect(result.buyer).toBeNull();
    expect(result.arbiter).toBe(arbiter);
  });

  it("accepts an optional preassigned buyer", () => {
    const result = validateCreateDeal({
      title: "Handmade bag",
      amountXlm: "5",
      shipWindowSecs: 60,
      confirmWindowSecs: 60,
      buyerAddress: buyer,
      arbiterAddress: arbiter,
      sellerAddress: seller,
    });
    expect(result.ok).toBe(true);
    expect(result.buyer).toBe(buyer);
  });

  it("rejects invalid title, amount, windows, and addresses", () => {
    const result = validateCreateDeal({
      title: "x".repeat(81),
      amountXlm: "0",
      shipWindowSecs: 59,
      confirmWindowSecs: 2_592_001,
      buyerAddress: "not-an-address",
      arbiterAddress: "bad",
      sellerAddress: seller,
    });
    expect(result.ok).toBe(false);
    expect(result.errors.title).toBeTruthy();
    expect(result.errors.amountXlm).toBeTruthy();
    expect(result.errors.shipWindowSecs).toBeTruthy();
    expect(result.errors.confirmWindowSecs).toBeTruthy();
    expect(result.errors.buyerAddress).toBeTruthy();
    expect(result.errors.arbiterAddress).toBeTruthy();
  });

  it("rejects colliding seller, buyer, and arbiter wallets", () => {
    const result = validateCreateDeal({
      title: "Bag",
      amountXlm: "5",
      shipWindowSecs: 60,
      confirmWindowSecs: 60,
      buyerAddress: seller,
      arbiterAddress: seller,
      sellerAddress: seller,
    });
    expect(result.errors.buyerAddress).toMatch(/same wallet/i);
    expect(result.errors.arbiterAddress).toMatch(/same wallet/i);
  });

  it("counts UTF-8 bytes for the title limit", () => {
    const result = validateCreateDeal({
      title: "é".repeat(41),
      amountXlm: "5",
      shipWindowSecs: 60,
      confirmWindowSecs: 60,
      buyerAddress: "",
      arbiterAddress: arbiter,
      sellerAddress: seller,
    });
    expect(result.errors.title).toBeTruthy();
  });
});
