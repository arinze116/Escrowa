import {
  Client,
  nativeToScVal,
  rpc,
  scValToNative,
  type Config as BindingConfig,
} from "@escrowa/bindings";
import type { AssembledTransaction, Result } from "@stellar/stellar-sdk/contract";

import type { ActionId } from "./actions";
import type { AppConfig } from "./config";
import { normalizeDeal, type NormalizedDeal } from "./deal";
import {
  extractDiagnosticFailure,
  mapContractError,
  mapError,
  mapSimulationFailure,
  parseContractErrorCode,
  type MappedError,
} from "./errors";

export interface WalletSigner {
  address: string;
  signTransaction: (
    xdr: string,
    opts?: { networkPassphrase?: string; address?: string },
  ) => Promise<{ signedTxXdr: string; signerAddress?: string }>;
  signAuthEntry?: (
    authEntry: string,
    opts?: { networkPassphrase?: string; address?: string },
  ) => Promise<{ signedAuthEntry: string; signerAddress?: string }>;
}

export type TxStage =
  | "building"
  | "simulating"
  | "signing"
  | "submitting"
  | "pending"
  | "success";

export interface TxProgress {
  stage: TxStage;
  hash?: string;
}

export interface TxCallbacks {
  onProgress?: (progress: TxProgress) => void;
}

export interface CreateDealArgs {
  seller: string;
  buyer: string | null;
  arbiter: string;
  amount: bigint;
  title: string;
  shipWindowSecs: number;
  confirmWindowSecs: number;
}

export class AppError extends Error {
  readonly mapped: MappedError;
  readonly txHash?: string;

  constructor(mapped: MappedError, txHash?: string) {
    super(mapped.message);
    this.name = "AppError";
    this.mapped = mapped;
    this.txHash = txHash;
  }
}

function sourceFromText(text: string, config: Pick<AppConfig, "tokenId">): "token" | "escrow" {
  return text.includes(config.tokenId) ? "token" : "escrow";
}

export function toAppError(
  error: unknown,
  config?: Pick<AppConfig, "contractId" | "tokenId">,
): AppError {
  if (error instanceof AppError) return error;

  const mapped = mapError(error);
  if (mapped.kind === "wallet") return new AppError(mapped);

  if (config && error && typeof error === "object") {
    const candidate = error as { simulation?: unknown; message?: unknown; diagnosticEvents?: unknown };
    if (
      candidate.simulation &&
      typeof candidate.simulation === "object" &&
      "error" in candidate.simulation
    ) {
      return new AppError(
        mapSimulationFailure(
          candidate.simulation as { error?: string; events?: unknown },
          config,
        ),
      );
    }
    if (typeof candidate.message === "string") {
      const code = parseContractErrorCode(candidate.message);
      if (code !== null) {
        return new AppError(
          mapContractError(code, sourceFromText(candidate.message, config)),
        );
      }
    }
  }

  if (config && typeof error === "string") {
    const code = parseContractErrorCode(error);
    if (code !== null) {
      return new AppError(mapContractError(code, sourceFromText(error, config)));
    }
  }

  return new AppError(mapped);
}

function report(callbacks: TxCallbacks | undefined, progress: TxProgress): void {
  callbacks?.onProgress?.(progress);
}

function simulationHasError(
  simulation: unknown,
): simulation is { error: string; events?: unknown } {
  return Boolean(
    simulation &&
      typeof simulation === "object" &&
      "error" in simulation &&
      typeof (simulation as { error?: unknown }).error === "string",
  );
}

export function createEscrowClient(
  config: AppConfig,
  options: {
    publicKey?: string;
    signTransaction?: WalletSigner["signTransaction"];
    signAuthEntry?: WalletSigner["signAuthEntry"];
  } = {},
): Client {
  return new Client({
    contractId: config.contractId,
    networkPassphrase: config.networkPassphrase,
    rpcUrl: config.rpcUrl,
    publicKey: options.publicKey,
    signTransaction: options.signTransaction,
    signAuthEntry: options.signAuthEntry,
  });
}

async function unwrapResult<T>(
  call: () => Promise<AssembledTransaction<Result<T>>>,
  config: AppConfig,
): Promise<T> {
  let assembled: AssembledTransaction<Result<T>>;
  try {
    assembled = await call();
  } catch (error) {
    throw toAppError(error, config);
  }

  if (simulationHasError(assembled.simulation)) {
    throw new AppError(mapSimulationFailure(assembled.simulation, config));
  }

  const result = assembled.result;
  if (result.isErr()) {
    const message = result.unwrapErr().message ?? "";
    const code = parseContractErrorCode(message);
    if (code !== null) throw new AppError(mapContractError(code, "escrow"));
    throw new AppError(mapError(message));
  }
  return result.unwrap();
}

async function unwrapPlain<T>(
  call: () => Promise<AssembledTransaction<T>>,
  config: AppConfig,
): Promise<T> {
  let assembled: AssembledTransaction<T>;
  try {
    assembled = await call();
  } catch (error) {
    throw toAppError(error, config);
  }

  if (simulationHasError(assembled.simulation)) {
    throw new AppError(mapSimulationFailure(assembled.simulation, config));
  }
  return assembled.result;
}

export async function fetchConfig(client: Client, config: AppConfig): Promise<BindingConfig> {
  return unwrapResult(() => client.get_config(), config);
}

export async function fetchDeal(
  client: Client,
  config: AppConfig,
  dealId: bigint,
): Promise<NormalizedDeal> {
  const raw = await unwrapResult(() => client.get_deal({ deal_id: dealId }), config);
  return normalizeDeal(raw);
}

export async function fetchUserDeals(
  client: Client,
  config: AppConfig,
  address: string,
): Promise<bigint[]> {
  const ids = await unwrapPlain(() => client.get_user_deals({ addr: address }), config);
  return ids.map((id) => BigInt(id));
}

export async function fetchDeals(
  client: Client,
  config: AppConfig,
  ids: bigint[],
  concurrency = 6,
): Promise<NormalizedDeal[]> {
  const results: Array<NormalizedDeal | null> = new Array(ids.length).fill(null);
  let nextIndex = 0;

  async function worker(): Promise<void> {
    while (nextIndex < ids.length) {
      const index = nextIndex;
      nextIndex += 1;
      try {
        results[index] = await fetchDeal(client, config, ids[index]);
      } catch (error) {
        if (error instanceof AppError && error.mapped.code === 7) {
          results[index] = null;
        } else {
          throw error;
        }
      }
    }
  }

  const workerCount = Math.min(Math.max(1, concurrency), Math.max(1, ids.length));
  await Promise.all(Array.from({ length: workerCount }, () => worker()));
  return results.filter((deal): deal is NormalizedDeal => deal !== null);
}

export async function fetchArbiterDeals(
  client: Client,
  config: AppConfig,
  arbiterAddress: string,
): Promise<NormalizedDeal[]> {
  const contractConfig = await fetchConfig(client, config);
  const nextId = BigInt(contractConfig.next_id);
  const ids: bigint[] = [];
  for (let id = 1n; id < nextId; id += 1n) ids.push(id);
  const deals = await fetchDeals(client, config, ids);
  return deals.filter((deal) => deal.arbiter === arbiterAddress);
}

function mapFailedTransactionResponse(
  response: { diagnosticEventsXdr?: unknown },
  config: AppConfig,
): MappedError {
  const diagnostic = extractDiagnosticFailure(
    response.diagnosticEventsXdr,
    config.contractId,
    config.tokenId,
  );
  if (diagnostic?.code != null) {
    return mapContractError(diagnostic.code, diagnostic.source);
  }
  return {
    kind: "contract",
    message:
      "The network rejected this transaction. Check the explorer link for details and try again.",
  };
}

async function submitAssembled<T>(
  config: AppConfig,
  wallet: WalletSigner,
  build: (client: Client) => Promise<AssembledTransaction<Result<T>>>,
  callbacks?: TxCallbacks,
): Promise<{ hash: string; result: T }> {
  report(callbacks, { stage: "building" });
  const client = createEscrowClient(config, {
    publicKey: wallet.address,
    signTransaction: wallet.signTransaction,
    signAuthEntry: wallet.signAuthEntry,
  });

  report(callbacks, { stage: "simulating" });
  let assembled: AssembledTransaction<Result<T>>;
  try {
    assembled = await build(client);
  } catch (error) {
    throw toAppError(error, config);
  }

  if (simulationHasError(assembled.simulation)) {
    throw new AppError(mapSimulationFailure(assembled.simulation, config));
  }

  const simulationResult = assembled.result;
  if (simulationResult.isErr()) {
    const message = simulationResult.unwrapErr().message ?? "";
    const code = parseContractErrorCode(message);
    if (code !== null) throw new AppError(mapContractError(code, "escrow"));
    throw new AppError(mapError(message));
  }

  let hash = "";
  const watcher = {
    onSubmitted: (response?: { hash?: string }) => {
      if (response?.hash) hash = response.hash;
      report(callbacks, { stage: "pending", hash });
    },
    onProgress: (response?: { txHash?: string }) => {
      if (response?.txHash) hash = response.txHash;
    },
  };

  let sent;
  try {
    report(callbacks, { stage: "signing" });
    sent = await assembled.signAndSend({
      signTransaction: async (xdr, opts) => {
        const signed = await wallet.signTransaction(xdr, {
          networkPassphrase: opts?.networkPassphrase ?? config.networkPassphrase,
          address: wallet.address,
        });
        report(callbacks, { stage: "submitting" });
        return signed;
      },
      watcher,
    });
  } catch (error) {
    const appError = toAppError(error, config);
    if (hash) throw new AppError(appError.mapped, hash);
    throw appError;
  }

  const finalHash =
    sent.sendTransactionResponse?.hash ?? sent.getTransactionResponse?.txHash ?? hash;
  const transactionResponse = sent.getTransactionResponse;
  if (transactionResponse && transactionResponse.status === "FAILED") {
    throw new AppError(mapFailedTransactionResponse(transactionResponse, config), finalHash);
  }

  const rawResult = sent.result;
  if (rawResult.isErr()) {
    const message = rawResult.unwrapErr().message ?? "";
    const code = parseContractErrorCode(message);
    throw new AppError(
      code !== null ? mapContractError(code, "escrow") : mapError(message),
      finalHash,
    );
  }

  report(callbacks, { stage: "success", hash: finalHash });
  return { hash: finalHash, result: rawResult.unwrap() };
}

export async function submitCreateDeal(
  config: AppConfig,
  wallet: WalletSigner,
  input: CreateDealArgs,
  callbacks?: TxCallbacks,
): Promise<{ hash: string; dealId: bigint }> {
  const { hash, result } = await submitAssembled<bigint>(
    config,
    wallet,
    (client) =>
      client.create_deal({
        seller: input.seller,
        buyer: input.buyer ?? undefined,
        arbiter: input.arbiter,
        token: config.tokenId,
        amount: input.amount,
        title: input.title,
        ship_window_secs: BigInt(input.shipWindowSecs),
        confirm_window_secs: BigInt(input.confirmWindowSecs),
      }),
    callbacks,
  );
  return { hash, dealId: BigInt(result) };
}

export async function submitDealAction(
  config: AppConfig,
  wallet: WalletSigner,
  action: ActionId,
  deal: NormalizedDeal,
  callbacks?: TxCallbacks,
): Promise<{ hash: string }> {
  let submission: Promise<{ hash: string; result: void }>;

  switch (action) {
    case "fund_deal":
      submission = submitAssembled<void>(config, wallet, (client) =>
        client.fund_deal({ deal_id: deal.id, buyer: wallet.address }),
      callbacks);
      break;
    case "mark_shipped":
      submission = submitAssembled<void>(config, wallet, (client) =>
        client.mark_shipped({ deal_id: deal.id }),
      callbacks);
      break;
    case "confirm_delivery":
      submission = submitAssembled<void>(config, wallet, (client) =>
        client.confirm_delivery({ deal_id: deal.id }),
      callbacks);
      break;
    case "claim_after_timeout":
      submission = submitAssembled<void>(config, wallet, (client) =>
        client.claim_after_timeout({ deal_id: deal.id }),
      callbacks);
      break;
    case "refund_unshipped":
      submission = submitAssembled<void>(config, wallet, (client) =>
        client.refund_unshipped({ deal_id: deal.id }),
      callbacks);
      break;
    case "seller_cancel":
      submission = submitAssembled<void>(config, wallet, (client) =>
        client.seller_cancel({ deal_id: deal.id }),
      callbacks);
      break;
    case "cancel_open":
      submission = submitAssembled<void>(config, wallet, (client) =>
        client.cancel_open({ deal_id: deal.id }),
      callbacks);
      break;
    case "open_dispute":
      submission = submitAssembled<void>(config, wallet, (client) =>
        client.open_dispute({ deal_id: deal.id, caller: wallet.address }),
      callbacks);
      break;
    case "resolve_seller":
      submission = submitAssembled<void>(config, wallet, (client) =>
        client.resolve({ deal_id: deal.id, seller_wins: true }),
      callbacks);
      break;
    case "resolve_buyer":
      submission = submitAssembled<void>(config, wallet, (client) =>
        client.resolve({ deal_id: deal.id, seller_wins: false }),
      callbacks);
      break;
  }

  const { hash } = await submission;
  return { hash };
}

const EVENT_LABELS: Record<string, string> = {
  deal_created: "Deal created",
  deal_funded: "Payment funded",
  deal_shipped: "Marked as shipped",
  deal_released: "Payment released",
  deal_refunded: "Payment refunded",
  deal_cancelled: "Deal cancelled",
  deal_disputed: "Dispute opened",
  deal_resolved: "Dispute resolved",
};

export function eventLabel(action: string): string {
  return EVENT_LABELS[action] ?? action.replace(/_/g, " ");
}

export interface HistoryEntry {
  hash: string;
  action: string;
  label: string;
  timestampMs?: number;
  ledger?: number;
}

export function mergeHistory(entries: HistoryEntry[]): HistoryEntry[] {
  const seen = new Set<string>();
  const unique: HistoryEntry[] = [];
  for (const entry of entries) {
    if (!entry.hash) continue;
    const key = `${entry.hash}:${entry.action}`;
    if (seen.has(key)) continue;
    seen.add(key);
    unique.push(entry);
  }
  return unique.sort((a, b) => (b.timestampMs ?? 0) - (a.timestampMs ?? 0));
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export function getBrowserStorage(): StorageLike | null {
  try {
    return typeof window !== "undefined" ? window.localStorage : null;
  } catch {
    return null;
  }
}

function historyKey(contractId: string, dealId: bigint): string {
  return `escrowa:tx-history:v1:${contractId}:${dealId.toString()}`;
}

export function loadStoredHistory(
  storage: StorageLike | null | undefined,
  contractId: string,
  dealId: bigint,
): HistoryEntry[] {
  if (!storage) return [];
  try {
    const raw = storage.getItem(historyKey(contractId, dealId));
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is HistoryEntry =>
        Boolean(
          item &&
            typeof item === "object" &&
            typeof (item as HistoryEntry).hash === "string" &&
            typeof (item as HistoryEntry).action === "string",
        ),
    );
  } catch {
    return [];
  }
}

export function saveStoredHistory(
  storage: StorageLike | null | undefined,
  contractId: string,
  dealId: bigint,
  entry: HistoryEntry,
): HistoryEntry[] {
  const existing = loadStoredHistory(storage, contractId, dealId);
  const merged = mergeHistory([
    { ...entry, timestampMs: entry.timestampMs ?? Date.now() },
    ...existing,
  ]);
  if (storage) {
    try {
      storage.setItem(historyKey(contractId, dealId), JSON.stringify(merged));
    } catch {
      // Storage may be unavailable in private browsing; on-chain events still load.
    }
  }
  return merged;
}

const HISTORY_LOOKBACK_LEDGERS = 25_000;
const HISTORY_MAX_PAGES = 2;
const HISTORY_PAGE_LIMIT = 50;

export interface HistoryRpcServer {
  getHealth: () => Promise<{ oldestLedger: number; latestLedger: number }>;
  getEvents: (request: rpc.Api.GetEventsRequest) => Promise<rpc.Api.GetEventsResponse>;
}

function cursorLedger(cursor: string): number | null {
  const match = /^(\d+)-/.exec(cursor);
  if (!match) return null;
  try {
    return Number(BigInt(match[1]) >> 32n);
  } catch {
    return null;
  }
}

export async function fetchDealHistory(
  config: AppConfig,
  dealId: bigint,
  options: { server?: HistoryRpcServer } = {},
): Promise<HistoryEntry[]> {
  try {
    const server = options.server ?? new rpc.Server(config.rpcUrl);
    const health = await server.getHealth();
    const startLedger = Math.max(health.oldestLedger, health.latestLedger - HISTORY_LOOKBACK_LEDGERS);
    const filters: rpc.Api.EventFilter[] = [
      {
        type: "contract",
        contractIds: [config.contractId],
        topics: [["*", nativeToScVal(dealId, { type: "u64" }).toXDR("base64")]],
      },
    ];

    let response = await server.getEvents({
      startLedger,
      filters,
      limit: HISTORY_PAGE_LIMIT,
    });
    const rawEvents = [...response.events];

    for (let page = 0; page < HISTORY_MAX_PAGES && response.events.length < HISTORY_PAGE_LIMIT; page += 1) {
      const nextLedger = cursorLedger(response.cursor);
      if (nextLedger === null || nextLedger >= health.latestLedger) break;
      response = await server.getEvents({ cursor: response.cursor, filters, limit: HISTORY_PAGE_LIMIT });
      rawEvents.push(...response.events);
    }

    return rawEvents.map((event) => {
      const action = String(scValToNative(event.topic[0]));
      const timestampMs = Date.parse(event.ledgerClosedAt);
      return {
        hash: event.txHash,
        action,
        label: eventLabel(action),
        timestampMs: Number.isNaN(timestampMs) ? undefined : timestampMs,
        ledger: event.ledger,
      };
    });
  } catch {
    return [];
  }
}
