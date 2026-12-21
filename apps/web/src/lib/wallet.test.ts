import { describe, expect, it } from "vitest";

import { isExpectedNetwork, shortenAddress } from "./wallet";

describe("wallet helpers", () => {
  it("shortens public addresses for display", () => {
    const address = "GBVJ7ALBTLTXRKDA5DKJCF2SN4YDIXRBYXA353MQIAOQHEKAMOLMJOXL";
    expect(shortenAddress(address)).toBe("GBVJ…JOXL");
    expect(shortenAddress("GABC")).toBe("GABC");
    expect(shortenAddress("")).toBe("");
  });

  it("checks the wallet passphrase against the expected testnet passphrase", () => {
    const testnet = "Test SDF Network ; September 2015";
    expect(isExpectedNetwork(testnet, testnet)).toBe(true);
    expect(isExpectedNetwork("Public Global Stellar Network ; September 2015", testnet)).toBe(false);
    expect(isExpectedNetwork(null, testnet)).toBe(false);
  });
});
