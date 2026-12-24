import { describe, expect, it } from "vitest";

import { explorerContractUrl, explorerTxUrl, loadConfig } from "./config";

const VALID_ENV = {
  VITE_STELLAR_NETWORK: "testnet",
  VITE_STELLAR_RPC_URL: "https://soroban-testnet.stellar.org",
  VITE_STELLAR_NETWORK_PASSPHRASE: "Test SDF Network ; September 2015",
  VITE_ESCROW_CONTRACT_ID:
    "CCL5QMMGNFGUQMS3GJYS6GT6ERQITWONU7OZYP3DLLXLLYJSNB3G4QYV",
  VITE_TOKEN_CONTRACT_ID:
    "CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC",
  VITE_ARBITER_ADDRESS:
    "GDWZSBYWOE3SSKEDIBB2E37M6MKNTCDGCORD25VUA5ZFKPMZ3B6BQOOZ",
  VITE_EXPLORER_URL: "https://stellar.expert/explorer/testnet",
  VITE_DEMO_DEAL_IDS: "14,15,16,17,18",
};

describe("runtime configuration", () => {
  it("loads all required VITE_ values and parses demo IDs", () => {
    const result = loadConfig(VALID_ENV);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.config.contractId).toBe(VALID_ENV.VITE_ESCROW_CONTRACT_ID);
    expect(result.config.tokenId).toBe(VALID_ENV.VITE_TOKEN_CONTRACT_ID);
    expect(result.config.arbiterAddress).toBe(VALID_ENV.VITE_ARBITER_ADDRESS);
    expect(result.config.demoDealIds).toEqual([14n, 15n, 16n, 17n, 18n]);
    expect(result.config.walletConnectProjectId).toBeNull();
    expect(explorerTxUrl(result.config, "abc")).toBe(
      "https://stellar.expert/explorer/testnet/tx/abc",
    );
    expect(explorerContractUrl(result.config)).toBe(
      `https://stellar.expert/explorer/testnet/contract/${VALID_ENV.VITE_ESCROW_CONTRACT_ID}`,
    );
  });

  it("keeps WalletConnect optional and enables it only when a project ID is provided", () => {
    const withWalletConnect = loadConfig({
      ...VALID_ENV,
      VITE_WALLETCONNECT_PROJECT_ID: "public-reown-project-id",
    });
    expect(withWalletConnect.ok).toBe(true);
    if (!withWalletConnect.ok) return;
    expect(withWalletConnect.config.walletConnectProjectId).toBe("public-reown-project-id");

    const blank = loadConfig({ ...VALID_ENV, VITE_WALLETCONNECT_PROJECT_ID: "   " });
    expect(blank.ok).toBe(true);
    if (!blank.ok) return;
    expect(blank.config.walletConnectProjectId).toBeNull();
  });

  it("reports missing and invalid environment variables", () => {
    const result = loadConfig({});
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.missing).toContain("VITE_ESCROW_CONTRACT_ID");
    expect(result.missing).toContain("VITE_STELLAR_RPC_URL");

    const invalid = loadConfig({ ...VALID_ENV, VITE_ESCROW_CONTRACT_ID: "not-a-contract" });
    expect(invalid.ok).toBe(false);
    if (invalid.ok) return;
    expect(invalid.invalid).toContain("VITE_ESCROW_CONTRACT_ID");
  });
});
