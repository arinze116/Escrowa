import { describe, expect, it } from "vitest";

import { nativeToScVal, rpc } from "@escrowa/bindings";

import type { AppConfig } from "./config";
import {
  AppError,
  eventLabel,
  fetchDealHistory,
  loadStoredHistory,
  mergeHistory,
  saveStoredHistory,
  toAppError,
  type HistoryEntry,
  type HistoryRpcServer,
  type StorageLike,
} from "./transactions";

const CONFIG: AppConfig = {
  network: "testnet",
  rpcUrl: "https://soroban-testnet.stellar.org",
  networkPassphrase: "Test SDF Network ; September 2015",
  contractId: "CCL5QMMGNFGUQMS3GJYS6GT6ERQITWONU7OZYP3DLLXLLYJSNB3G4QYV",
  tokenId: "CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC",
  arbiterAddress: "GDWZSBYWOE3SSKEDIBB2E37M6MKNTCDGCORD25VUA5ZFKPMZ3B6BQOOZ",
  explorerUrl: "https://stellar.expert/explorer/testnet",
  demoDealIds: [14n, 15n, 16n, 17n, 18n],
  walletConnectProjectId: null,
};

function memoryStorage(): StorageLike {
  const data = new Map<string, string>();
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => {
      data.set(key, value);
    },
  };
}

describe("transaction helpers", () => {
  it("labels every escrow event", () => {
    expect(eventLabel("deal_created")).toBe("Deal created");
    expect(eventLabel("deal_funded")).toBe("Payment funded");
    expect(eventLabel("deal_shipped")).toBe("Marked as shipped");
    expect(eventLabel("deal_released")).toBe("Payment released");
    expect(eventLabel("deal_refunded")).toBe("Payment refunded");
    expect(eventLabel("deal_cancelled")).toBe("Deal cancelled");
    expect(eventLabel("deal_disputed")).toBe("Dispute opened");
    expect(eventLabel("deal_resolved")).toBe("Dispute resolved");
    expect(eventLabel("something_else")).toBe("something else");
  });

  it("merges history entries, removes duplicates, and sorts newest first", () => {
    const entries: HistoryEntry[] = [
      { hash: "aaa", action: "deal_created", label: "Deal created", timestampMs: 1000 },
      { hash: "aaa", action: "deal_created", label: "Deal created", timestampMs: 1000 },
      { hash: "bbb", action: "deal_funded", label: "Payment funded", timestampMs: 3000 },
      { hash: "", action: "deal_shipped", label: "Marked as shipped", timestampMs: 4000 },
      { hash: "ccc", action: "deal_shipped", label: "Marked as shipped", timestampMs: 2000 },
    ];
    expect(mergeHistory(entries).map((entry) => entry.hash)).toEqual(["bbb", "ccc", "aaa"]);
  });

  it("persists and reloads per-deal history in storage", () => {
    const storage = memoryStorage();
    saveStoredHistory(storage, CONFIG.contractId, 7n, {
      hash: "aaa",
      action: "deal_funded",
      label: "Payment funded",
      timestampMs: 1000,
    });
    saveStoredHistory(storage, CONFIG.contractId, 7n, {
      hash: "bbb",
      action: "deal_shipped",
      label: "Marked as shipped",
      timestampMs: 2000,
    });

    const loaded = loadStoredHistory(storage, CONFIG.contractId, 7n);
    expect(loaded.map((entry) => entry.hash)).toEqual(["bbb", "aaa"]);
    expect(loadStoredHistory(storage, CONFIG.contractId, 8n)).toEqual([]);
    expect(loadStoredHistory(null, CONFIG.contractId, 7n)).toEqual([]);
  });

  it("survives corrupt stored history", () => {
    const storage: StorageLike = {
      getItem: () => "not-json",
      setItem: () => undefined,
    };
    expect(loadStoredHistory(storage, CONFIG.contractId, 7n)).toEqual([]);
  });

  it("converts thrown errors into readable app errors with the right source", () => {
    const rejected = toAppError({ code: -4, message: "The user rejected this request." }, CONFIG);
    expect(rejected).toBeInstanceOf(AppError);
    expect(rejected.mapped.kind).toBe("wallet");

    const escrowError = toAppError("HostError: Error(Contract, #10)", CONFIG);
    expect(escrowError.mapped.code).toBe(10);
    expect(escrowError.mapped.message).toMatch(/reserved for a different buyer/i);

    const tokenError = toAppError(
      `HostError: Error(Contract, #10) at ${CONFIG.tokenId}`,
      CONFIG,
    );
    expect(tokenError.mapped.kind).toBe("insufficient_balance");
  });

  it("paginates RPC events across the 10k-ledger query window", async () => {
    const requests: rpc.Api.GetEventsRequest[] = [];
    const event = {
      txHash: "abc123",
      topic: [
        nativeToScVal("deal_created", { type: "symbol" }),
        nativeToScVal(10n, { type: "u64" }),
      ],
      ledgerClosedAt: "2026-12-21T21:00:00Z",
      ledger: 6371067,
    };
    const server: HistoryRpcServer = {
      getHealth: async () => ({ oldestLedger: 6260000, latestLedger: 6382933 }),
      getEvents: async (request) => {
        requests.push(request);
        const base = {
          latestLedger: 6382933,
          oldestLedger: 6260000,
          latestLedgerCloseTime: "1797938322",
          oldestLedgerCloseTime: "1797333523",
        };
        if (request.cursor) {
          return {
            ...base,
            events: [event as unknown as rpc.Api.EventResponse],
            cursor: "0027416962388721663-4294967295",
          } as rpc.Api.GetEventsResponse;
        }
        return {
          ...base,
          events: [],
          cursor: "0027350227186876415-4294967295",
        } as rpc.Api.GetEventsResponse;
      },
    };

    const history = await fetchDealHistory(CONFIG, 10n, { server });

    expect(requests).toHaveLength(2);
    expect(requests[0].startLedger).toBe(6382933 - 25_000);
    expect(requests[1].cursor).toBe("0027350227186876415-4294967295");
    expect(history).toEqual([
      {
        hash: "abc123",
        action: "deal_created",
        label: "Deal created",
        timestampMs: Date.parse("2026-12-21T21:00:00Z"),
        ledger: 6371067,
      },
    ]);
  });
});
