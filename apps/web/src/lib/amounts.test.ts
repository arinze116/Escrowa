import { describe, expect, it } from "vitest";

import {
  calculateFee,
  formatBps,
  formatStroops,
  formatXlm,
  parseXlmToStroops,
  splitPayout,
  stroopsToXlm,
  xlmToStroops,
} from "./amounts";

describe("amount and stroops conversion", () => {
  it("converts XLM to stroops with exactly 7 decimals", () => {
    expect(xlmToStroops("1")).toBe(10_000_000n);
    expect(xlmToStroops("10")).toBe(100_000_000n);
    expect(xlmToStroops("0.0000001")).toBe(1n);
    expect(xlmToStroops("0.5")).toBe(5_000_000n);
    expect(xlmToStroops(".5")).toBe(5_000_000n);
    expect(xlmToStroops("12.3456789")).toBe(123_456_789n);
    expect(xlmToStroops("50")).toBe(500_000_000n);
    expect(xlmToStroops(" 5 ")).toBe(50_000_000n);
  });

  it("rejects invalid amounts and more than 7 decimal places", () => {
    expect(parseXlmToStroops("")).toMatchObject({ ok: false });
    expect(parseXlmToStroops("abc")).toMatchObject({ ok: false });
    expect(parseXlmToStroops("-1")).toMatchObject({ ok: false });
    expect(parseXlmToStroops("1.23456789")).toMatchObject({
      ok: false,
      error: expect.stringMatching(/7 decimal/i),
    });
    expect(parseXlmToStroops("1,000")).toMatchObject({ ok: false });
    expect(parseXlmToStroops("1.")).toMatchObject({ ok: false });
    expect(parseXlmToStroops("1e3")).toMatchObject({ ok: false });
    expect(parseXlmToStroops("+5")).toMatchObject({ ok: false });
  });

  it("rejects amounts beyond the contract i128 range", () => {
    expect(
      parseXlmToStroops("170141183460469231731687303715884105728"),
    ).toMatchObject({ ok: false });
  });

  it("formats stroops as XLM without floating point loss", () => {
    expect(stroopsToXlm(0n)).toBe("0");
    expect(stroopsToXlm(1n)).toBe("0.0000001");
    expect(stroopsToXlm(10_000_000n)).toBe("1");
    expect(stroopsToXlm(49_500_000n)).toBe("4.95");
    expect(stroopsToXlm(123_456_789n)).toBe("12.3456789");
    expect(formatXlm(50_000_000n)).toBe("5 XLM");
    expect(formatXlm(49_500_000n)).toBe("4.95 XLM");
    expect(formatXlm(1_234_567_890_000n)).toBe("123,456.789 XLM");
    expect(formatStroops(50_000_000n)).toBe("50,000,000 stroops");
  });

  it("calculates fees with floor rounding and splits payouts", () => {
    expect(calculateFee(1n, 100)).toBe(0n);
    expect(splitPayout(1n, 100)).toEqual({ sellerAmount: 1n, feeAmount: 0n });
    expect(splitPayout(100n, 100)).toEqual({ sellerAmount: 99n, feeAmount: 1n });
    expect(splitPayout(50_000_000n, 100)).toEqual({
      sellerAmount: 49_500_000n,
      feeAmount: 500_000n,
    });
    expect(formatBps(100)).toBe("1%");
    expect(formatBps(250)).toBe("2.5%");
    expect(formatBps(0)).toBe("0%");
  });
});
