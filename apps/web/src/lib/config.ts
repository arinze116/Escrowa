import { StrKey } from "@stellar/stellar-sdk";

export interface AppConfig {
  network: string;
  rpcUrl: string;
  networkPassphrase: string;
  contractId: string;
  tokenId: string;
  arbiterAddress: string;
  explorerUrl: string;
  demoDealIds: bigint[];
  walletConnectProjectId: string | null;
}

export type LoadConfigResult =
  | { ok: true; config: AppConfig }
  | { ok: false; missing: string[]; invalid: string[] };

const REQUIRED_KEYS = [
  "VITE_STELLAR_RPC_URL",
  "VITE_STELLAR_NETWORK_PASSPHRASE",
  "VITE_ESCROW_CONTRACT_ID",
  "VITE_TOKEN_CONTRACT_ID",
  "VITE_ARBITER_ADDRESS",
  "VITE_EXPLORER_URL",
] as const;

export function loadConfig(env: Record<string, string | undefined>): LoadConfigResult {
  const missing: string[] = [];
  const invalid: string[] = [];

  for (const key of REQUIRED_KEYS) {
    if (!env[key]?.trim()) missing.push(key);
  }

  if (!missing.includes("VITE_ESCROW_CONTRACT_ID") && !StrKey.isValidContract(env.VITE_ESCROW_CONTRACT_ID ?? "")) {
    invalid.push("VITE_ESCROW_CONTRACT_ID");
  }
  if (!missing.includes("VITE_TOKEN_CONTRACT_ID") && !StrKey.isValidContract(env.VITE_TOKEN_CONTRACT_ID ?? "")) {
    invalid.push("VITE_TOKEN_CONTRACT_ID");
  }
  if (!missing.includes("VITE_ARBITER_ADDRESS") && !StrKey.isValidEd25519PublicKey(env.VITE_ARBITER_ADDRESS ?? "")) {
    invalid.push("VITE_ARBITER_ADDRESS");
  }
  if (!missing.includes("VITE_STELLAR_RPC_URL") && !isHttpUrl(env.VITE_STELLAR_RPC_URL ?? "")) {
    invalid.push("VITE_STELLAR_RPC_URL");
  }
  if (!missing.includes("VITE_EXPLORER_URL") && !isHttpUrl(env.VITE_EXPLORER_URL ?? "")) {
    invalid.push("VITE_EXPLORER_URL");
  }

  const demoDealIds: bigint[] = [];
  const rawDemoIds = env.VITE_DEMO_DEAL_IDS?.trim();
  if (rawDemoIds) {
    for (const part of rawDemoIds.split(",")) {
      const trimmed = part.trim();
      if (!trimmed) continue;
      if (!/^\d+$/.test(trimmed)) {
        if (!invalid.includes("VITE_DEMO_DEAL_IDS")) invalid.push("VITE_DEMO_DEAL_IDS");
        break;
      }
      demoDealIds.push(BigInt(trimmed));
    }
  }

  if (missing.length > 0 || invalid.length > 0) {
    return { ok: false, missing, invalid };
  }

  return {
    ok: true,
    config: {
      network: env.VITE_STELLAR_NETWORK?.trim() || "testnet",
      rpcUrl: env.VITE_STELLAR_RPC_URL!.trim(),
      networkPassphrase: env.VITE_STELLAR_NETWORK_PASSPHRASE!.trim(),
      contractId: env.VITE_ESCROW_CONTRACT_ID!.trim(),
      tokenId: env.VITE_TOKEN_CONTRACT_ID!.trim(),
      arbiterAddress: env.VITE_ARBITER_ADDRESS!.trim(),
      explorerUrl: env.VITE_EXPLORER_URL!.trim().replace(/\/+$/, ""),
      demoDealIds,
      walletConnectProjectId: env.VITE_WALLETCONNECT_PROJECT_ID?.trim() || null,
    },
  };
}

function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

export function explorerTxUrl(config: Pick<AppConfig, "explorerUrl">, hash: string): string {
  return `${config.explorerUrl.replace(/\/+$/, "")}/tx/${hash}`;
}

export function explorerContractUrl(config: Pick<AppConfig, "explorerUrl" | "contractId">): string {
  return `${config.explorerUrl.replace(/\/+$/, "")}/contract/${config.contractId}`;
}
