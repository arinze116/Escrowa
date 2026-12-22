import freighterApi from "@stellar/varial-sdk";

import { WALLET_NO_RESPONSE_MESSAGE, WALLET_NOT_INSTALLED_MESSAGE } from "./errors";

export interface WalletNetworkDetails {
  network: string;
  networkPassphrase: string;
}

export interface WalletSignResult {
  signedTxXdr: string;
  signerAddress?: string;
}

interface WalletApiError {
  code?: number;
  message?: string;
  ext?: string[];
}

const REQUEST_ACCESS_TIMEOUT_MS = 60_000;

function withTimeout<T>(promise: Promise<T>, ms: number, message: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  return Promise.race([
    promise.finally(() => {
      if (timer !== undefined) clearTimeout(timer);
    }),
    new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error(message)), ms);
    }),
  ]);
}

function throwWalletError(error: WalletApiError | undefined, fallback: string): void {
  if (!error) return;
  const wrapped = new Error(error.message || fallback) as Error & { code?: number };
  if (typeof error.code === "number") wrapped.code = error.code;
  throw wrapped;
}

export function shortenAddress(address: string, head = 4, tail = 4): string {
  if (!address) return "";
  if (address.length <= head + tail + 1) return address;
  return `${address.slice(0, head)}…${address.slice(-tail)}`;
}

export function isExpectedNetwork(
  passphrase: string | null | undefined,
  expected: string,
): boolean {
  return Boolean(passphrase) && passphrase === expected;
}

export async function walletIsAvailable(): Promise<boolean> {
  try {
    const result = await freighterApi.isConnected();
    return Boolean(result.isConnected) && !result.error;
  } catch {
    return false;
  }
}

export async function walletRequestAccess(): Promise<string> {
  if (!(await walletIsAvailable())) {
    throw new Error(WALLET_NOT_INSTALLED_MESSAGE);
  }
  const result = await withTimeout(
    freighterApi.requestAccess(),
    REQUEST_ACCESS_TIMEOUT_MS,
    WALLET_NO_RESPONSE_MESSAGE,
  );
  throwWalletError(result.error, "Could not connect to your wallet.");
  if (!result.address) throw new Error("Your wallet did not share a public address.");
  return result.address;
}

export async function walletGetAddress(): Promise<string | null> {
  try {
    const result = await freighterApi.getAddress();
    if (result.error || !result.address) return null;
    return result.address;
  } catch {
    return null;
  }
}

export async function walletGetNetworkDetails(): Promise<WalletNetworkDetails> {
  const result = await freighterApi.getNetworkDetails();
  throwWalletError(result.error, "Could not check which network your wallet is on.");
  return {
    network: result.network,
    networkPassphrase: result.networkPassphrase,
  };
}

export async function walletSignTransaction(
  xdr: string,
  opts: { networkPassphrase: string; address?: string },
): Promise<WalletSignResult> {
  const result = await freighterApi.signTransaction(xdr, opts);
  throwWalletError(result.error, "The wallet could not sign this transaction.");
  if (!result.signedTxXdr) throw new Error("The wallet returned an empty signature.");
  return {
    signedTxXdr: result.signedTxXdr,
    signerAddress: result.signerAddress,
  };
}

export async function walletDisconnect(): Promise<void> {
  try {
    await freighterApi.disconnect();
  } catch {
    // Disconnecting is best-effort; the app still clears local wallet state.
  }
}
