import { describe, expect, it } from "vitest";

import {
  CONTRACT_ERROR_MESSAGES,
  CONTRACT_ERROR_NAMES,
  VARIAL_MOBILE_GUIDANCE_MESSAGE,
  WALLET_CONNECT_NOT_CONFIGURED_MESSAGE,
  WALLET_CONNECT_START_MESSAGE,
  WALLET_NETWORK_GUARD_MESSAGE,
  WALLET_NO_RESPONSE_MESSAGE,
  WALLET_NOT_INSTALLED_MESSAGE,
  WALLET_POPUP_BLOCKED_MESSAGE,
  WALLET_SIGN_FAILED_MESSAGE,
  WALLET_UNSUPPORTED_MESSAGE,
  extractDiagnosticFailure,
  getContractErrorMessage,
  mapContractError,
  mapError,
  mapSimulationFailure,
  parseContractErrorCode,
} from "./errors";
import { StrKey } from "@stellar/stellar-sdk";

const ESCROW_ID = "CCL5QMMGNFGUQMS3GJYS6GT6ERQITWONU7OZYP3DLLXLLYJSNB3G4QYV";
const TOKEN_ID = "CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC";

function diagnosticEvent(contractId: string, code: number) {
  return {
    event: {
      contractId: { value: StrKey.decodeContract(contractId) },
      body: {
        v0: {
          topics: [
            { sym: "error" },
            { error: { contractCode: code } },
          ],
        },
      },
    },
  };
}

describe("contract error mapping", () => {
  it("maps every escrow error code 1-15 to a human-readable message", () => {
    for (let code = 1; code <= 15; code++) {
      expect(CONTRACT_ERROR_NAMES[code]).toBeTruthy();
      expect(CONTRACT_ERROR_MESSAGES[code]).toBeTruthy();
      const message = getContractErrorMessage(code);
      expect(message).toBe(CONTRACT_ERROR_MESSAGES[code]);
      expect(message.length).toBeGreaterThan(12);
      const mapped = mapContractError(code, "escrow");
      expect(mapped.code).toBe(code);
      expect(mapped.message).toBe(message);
    }
  });

  it("parses contract error codes from RPC and error shapes", () => {
    expect(parseContractErrorCode("HostError: Error(Contract, #7)")).toBe(7);
    expect(
      parseContractErrorCode(
        new Error(
          'Transaction simulation failed: "HostError: Error(Contract, #12)"',
        ),
      ),
    ).toBe(12);
    expect(parseContractErrorCode({ message: "Error(Contract, #3)" })).toBe(3);
    expect(
      parseContractErrorCode({ cause: new Error("Error(Contract, #15)") }),
    ).toBe(15);
    expect(parseContractErrorCode("EscrowError::TooEarly")).toBe(12);
    expect(parseContractErrorCode("TooLate")).toBe(13);
    expect(parseContractErrorCode("garbage")).toBeNull();
    expect(parseContractErrorCode(null)).toBeNull();
  });

  it("distinguishes token balance errors from escrow buyer mismatch", () => {
    const tokenBalance = mapContractError(10, "token");
    expect(tokenBalance.kind).toBe("insufficient_balance");
    expect(tokenBalance.message).toMatch(/enough testnet XLM/i);

    const escrowMismatch = mapContractError(10, "escrow");
    expect(escrowMismatch.kind).toBe("contract");
    expect(escrowMismatch.message).toMatch(/reserved for a different buyer/i);

    expect(mapContractError(13, "token").kind).toBe("missing_trustline");
    expect(mapContractError(8, "escrow").message).toMatch(/moved on/i);
    expect(mapContractError(7, "escrow").message).toMatch(/couldn't find this deal/i);
  });

  it("maps wallet rejection, insufficient balance, trustline, network, and unknown errors", () => {
    const rejected = mapError({ code: -4, message: "The user rejected this request." });
    expect(rejected.kind).toBe("wallet");
    expect(rejected.message).toMatch(/cancelled/i);

    expect(mapError("balance is not sufficient to spend").kind).toBe(
      "insufficient_balance",
    );
    expect(mapError("trustline entry is missing for account").kind).toBe(
      "missing_trustline",
    );
    expect(mapError(new TypeError("Failed to fetch")).kind).toBe("network");
    expect(
      mapError("HostError: Error(Contract, #8)", { source: "escrow" }).message,
    ).toMatch(/moved on/i);
    expect(mapError("something completely unknown").kind).toBe("unknown");
  });

  it("explains when the wallet extension is missing or unresponsive", () => {
    const missing = mapError(new Error(WALLET_NOT_INSTALLED_MESSAGE));
    expect(missing.kind).toBe("wallet");
    expect(missing.message).toBe(WALLET_NOT_INSTALLED_MESSAGE);

    const unresponsive = mapError(new Error(WALLET_NO_RESPONSE_MESSAGE));
    expect(unresponsive.kind).toBe("wallet");
    expect(unresponsive.message).toBe(WALLET_NO_RESPONSE_MESSAGE);

    const sdkMessage = mapError("The wallet extension is not installed.");
    expect(sdkMessage.kind).toBe("wallet");
    expect(sdkMessage.message).toBe(WALLET_NOT_INSTALLED_MESSAGE);
  });

  it("maps multi-wallet connection and signing failures to plain language", () => {
    expect(mapError(new Error(VARIAL_MOBILE_GUIDANCE_MESSAGE))).toMatchObject({
      kind: "wallet",
      message: VARIAL_MOBILE_GUIDANCE_MESSAGE,
    });
    expect(mapError(new Error(WALLET_CONNECT_NOT_CONFIGURED_MESSAGE))).toMatchObject({
      kind: "wallet",
      message: WALLET_CONNECT_NOT_CONFIGURED_MESSAGE,
    });
    expect(mapError(new Error(WALLET_CONNECT_START_MESSAGE))).toMatchObject({
      kind: "wallet",
      message: WALLET_CONNECT_START_MESSAGE,
    });
    expect(mapError(new Error(WALLET_NETWORK_GUARD_MESSAGE))).toMatchObject({
      kind: "wallet",
      message: WALLET_NETWORK_GUARD_MESSAGE,
    });
    expect(mapError(new Error(WALLET_POPUP_BLOCKED_MESSAGE))).toMatchObject({
      kind: "wallet",
      message: WALLET_POPUP_BLOCKED_MESSAGE,
    });
    expect(mapError(new Error(WALLET_UNSUPPORTED_MESSAGE))).toMatchObject({
      kind: "wallet",
      message: WALLET_UNSUPPORTED_MESSAGE,
    });
    expect(mapError(new Error(WALLET_SIGN_FAILED_MESSAGE))).toMatchObject({
      kind: "wallet",
      message: WALLET_SIGN_FAILED_MESSAGE,
    });

    expect(mapError("The user closed the modal.").message).toMatch(/cancelled/i);
    expect(mapError('xBull does not support the "signAuthEntry" function').message).toBe(
      WALLET_UNSUPPORTED_MESSAGE,
    );
    expect(mapError("Popup window blocked").message).toBe(WALLET_POPUP_BLOCKED_MESSAGE);
    expect(mapError("Varial is not connected").message).toBe(WALLET_NOT_INSTALLED_MESSAGE);
  });

  it("identifies the failing contract from diagnostic events", () => {
    const escrowFailure = extractDiagnosticFailure(
      [diagnosticEvent(ESCROW_ID, 7)],
      ESCROW_ID,
      TOKEN_ID,
    );
    expect(escrowFailure).toEqual({ source: "escrow", code: 7 });

    const tokenFailure = extractDiagnosticFailure(
      [diagnosticEvent(TOKEN_ID, 10)],
      ESCROW_ID,
      TOKEN_ID,
    );
    expect(tokenFailure).toEqual({ source: "token", code: 10 });
    expect(extractDiagnosticFailure([], ESCROW_ID, TOKEN_ID)).toBeNull();
  });

  it("uses diagnostic events to distinguish token #10 from escrow #10", () => {
    const tokenSimulation = {
      error: "HostError: Error(Contract, #10)",
      events: [diagnosticEvent(TOKEN_ID, 10)],
    };
    expect(
      mapSimulationFailure(tokenSimulation, { contractId: ESCROW_ID, tokenId: TOKEN_ID }).kind,
    ).toBe("insufficient_balance");

    const escrowSimulation = {
      error: "HostError: Error(Contract, #10)",
      events: [diagnosticEvent(ESCROW_ID, 10)],
    };
    expect(
      mapSimulationFailure(escrowSimulation, { contractId: ESCROW_ID, tokenId: TOKEN_ID }).message,
    ).toMatch(/reserved for a different buyer/i);

    const unfundedAccount = mapContractError(6, "token");
    expect(unfundedAccount.kind).toBe("insufficient_balance");
    expect(unfundedAccount.message).toMatch(/Friendbot/i);
  });
});
