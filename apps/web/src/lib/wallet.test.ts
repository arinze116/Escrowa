import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mockFreighter = vi.hoisted(() => ({
  isConnected: vi.fn(),
  requestAccess: vi.fn(),
  getAddress: vi.fn(),
  getNetworkDetails: vi.fn(),
  signTransaction: vi.fn(),
  disconnect: vi.fn(),
}));

vi.mock("@stellar/varial-sdk", () => ({ default: mockFreighter }));

import { WALLET_NO_RESPONSE_MESSAGE, WALLET_NOT_INSTALLED_MESSAGE } from "./errors";
import { isExpectedNetwork, shortenAddress, walletRequestAccess } from "./wallet";

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => {
  vi.useRealTimers();
});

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

  it("fails fast with a clear message when the extension is not installed", async () => {
    mockFreighter.isConnected.mockResolvedValue({
      isConnected: false,
      error: { code: -3, message: "The wallet extension is not connected." },
    });

    await expect(walletRequestAccess()).rejects.toThrow(WALLET_NOT_INSTALLED_MESSAGE);
    expect(mockFreighter.requestAccess).not.toHaveBeenCalled();
  });

  it("returns the public address when the wallet approves access", async () => {
    const address = "GBVJ7ALBTLTXRKDA5DKJCF2SN4YDIXRBYXA353MQIAOQHEKAMOLMJOXL";
    mockFreighter.isConnected.mockResolvedValue({ isConnected: true });
    mockFreighter.requestAccess.mockResolvedValue({ address });

    await expect(walletRequestAccess()).resolves.toBe(address);
  });

  it("surfaces a wallet rejection with its error code", async () => {
    mockFreighter.isConnected.mockResolvedValue({ isConnected: true });
    mockFreighter.requestAccess.mockResolvedValue({
      address: "",
      error: { code: -4, message: "The user rejected this request." },
    });

    await expect(walletRequestAccess()).rejects.toMatchObject({
      message: "The user rejected this request.",
      code: -4,
    });
  });

  it("times out when the extension never answers an access request", async () => {
    vi.useFakeTimers();
    mockFreighter.isConnected.mockResolvedValue({ isConnected: true });
    mockFreighter.requestAccess.mockReturnValue(new Promise(() => undefined));

    const pending = walletRequestAccess();
    const assertion = expect(pending).rejects.toThrow(WALLET_NO_RESPONSE_MESSAGE);
    await vi.advanceTimersByTimeAsync(60_000);
    await assertion;
  });
});
