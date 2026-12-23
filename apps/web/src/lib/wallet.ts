import type {
  ISupportedWallet,
  ModuleInterface,
  SwkAppTheme,
} from "@creit.tech/stellar-wallets-kit/types";

import {
  VARIAL_MOBILE_GUIDANCE_MESSAGE,
  WALLET_CONNECT_NOT_CONFIGURED_MESSAGE,
  WALLET_CONNECT_START_MESSAGE,
  WALLET_NETWORK_GUARD_MESSAGE,
  WALLET_NO_RESPONSE_MESSAGE,
  WALLET_NOT_INSTALLED_MESSAGE,
} from "./errors";

export const STELLAR_TESTNET_PASSPHRASE = "Test SDF Network ; September 2015";

export const WALLET_SELECTION_STORAGE_KEYS = {
  walletId: "escrowa-wallet-id",
  address: "escrowa-wallet-address",
} as const;

export interface WalletNetworkDetails {
  network: string;
  networkPassphrase: string;
}

export interface WalletSignResult {
  signedTxXdr: string;
  signerAddress?: string;
}

export interface WalletAuthEntryResult {
  signedAuthEntry: string;
  signerAddress?: string;
}

export interface WalletConnection {
  address: string;
  walletId: string;
  walletName: string;
}

export interface WalletOption {
  id: string;
  name: string;
  url: string;
  isAvailable: boolean;
  isPlatformWrapper: boolean;
}

export interface StellarInjectedBeacon {
  provider?: string;
  platform?: string;
  version?: string;
}

export interface VarialInAppInput {
  userAgent?: string;
  stellar?: StellarInjectedBeacon | null;
}

export interface VarialMobileGuidance {
  show: boolean;
  canUseWalletConnect: boolean;
  title: string;
  body: string;
  actionLabel: string;
  showDesktopFallback: boolean;
}

interface WalletError extends Error {
  code?: number;
  ext?: string[];
}

interface KitRuntime {
  kit: typeof import("@creit.tech/stellar-wallets-kit/sdk").StellarWalletsKit;
  Networks: typeof import("@creit.tech/stellar-wallets-kit/types").Networks;
  modules: ModuleInterface[];
  inApp: boolean;
  walletConnectEnabled: boolean;
}

const REQUEST_TIMEOUT_MS = 180_000;
const NETWORK_TIMEOUT_MS = 15_000;
const WALLET_CONNECT_START_TIMEOUT_MS = 8_000;

const ESCROWA_WALLET_THEME: SwkAppTheme = {
  background: "#07080a",
  "background-secondary": "#111214",
  "foreground-strong": "#ffffff",
  foreground: "#e6e6e6",
  "foreground-secondary": "#9c9c9d",
  primary: "#e6e6e6",
  "primary-foreground": "#454647",
  transparent: "rgba(0, 0, 0, 0)",
  lighter: "#1b1c1e",
  light: "#1b1c1e",
  "light-gray": "#363739",
  gray: "#6a6b6c",
  danger: "#ff6363",
  border: "#363739",
  shadow: "none",
  "border-radius": "8px",
  "font-family": "\"Inter Variable\", Inter, system-ui, -apple-system, BlinkMacSystemFont, \"Segoe UI\", sans-serif",
};

let walletKitProjectId: string | null = null;
let walletKitPromise: Promise<KitRuntime> | null = null;

function getBrowserWindow(): (Window & { stellar?: StellarInjectedBeacon }) | null {
  if (typeof window === "undefined") return null;
  return window as Window & { stellar?: StellarInjectedBeacon };
}

function getBrowserStorage(): Storage | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function normalizeProjectId(value: string | null | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

function withTimeout<T>(promise: Promise<T>, ms: number, message: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  return new Promise<T>((resolve, reject) => {
    timer = setTimeout(() => reject(new Error(message)), ms);
    promise.then(
      (value) => {
        if (timer !== undefined) clearTimeout(timer);
        resolve(value);
      },
      (error: unknown) => {
        if (timer !== undefined) clearTimeout(timer);
        reject(error);
      },
    );
  });
}

function asWalletError(error: unknown, fallback: string): WalletError {
  if (error instanceof Error) {
    const wrapped = error as WalletError;
    if (!wrapped.message) wrapped.message = fallback;
    return wrapped;
  }

  if (typeof error === "object" && error !== null) {
    const record = error as { message?: unknown; code?: unknown; ext?: unknown };
    const wrapped = new Error(
      typeof record.message === "string" && record.message ? record.message : fallback,
    ) as WalletError;
    if (typeof record.code === "number") wrapped.code = record.code;
    if (Array.isArray(record.ext)) wrapped.ext = record.ext.map(String);
    return wrapped;
  }

  return new Error(typeof error === "string" && error ? error : fallback);
}

function getStoredWalletConnection(): { walletId: string; address: string } | null {
  const storage = getBrowserStorage();
  if (!storage) return null;
  try {
    const walletId = storage.getItem(WALLET_SELECTION_STORAGE_KEYS.walletId);
    const address = storage.getItem(WALLET_SELECTION_STORAGE_KEYS.address);
    if (!walletId || !address) return null;
    return { walletId, address };
  } catch {
    return null;
  }
}

function persistWalletConnection(connection: WalletConnection): void {
  const storage = getBrowserStorage();
  if (!storage) return;
  try {
    storage.setItem(WALLET_SELECTION_STORAGE_KEYS.walletId, connection.walletId);
    storage.setItem(WALLET_SELECTION_STORAGE_KEYS.address, connection.address);
  } catch {
    // Storage can be unavailable in private browsing; the connection still works in memory.
  }
}

function clearPersistedWalletConnection(): void {
  const storage = getBrowserStorage();
  if (!storage) return;
  try {
    storage.removeItem(WALLET_SELECTION_STORAGE_KEYS.walletId);
    storage.removeItem(WALLET_SELECTION_STORAGE_KEYS.address);
  } catch {
    // Ignore storage failures.
  }
}

function getSelectedModule(runtime: KitRuntime): ModuleInterface | null {
  try {
    return runtime.kit.selectedModule;
  } catch {
    return null;
  }
}

async function waitForModuleAvailable(module: ModuleInterface, timeoutMs: number): Promise<void> {
  const startedAt = Date.now();
  while (Date.now() - startedAt < timeoutMs) {
    const available = await module.isAvailable().catch(() => false);
    if (available) return;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
}

function enhanceKitModal(): () => void {
  if (
    typeof document === "undefined" ||
    typeof MutationObserver === "undefined" ||
    typeof window === "undefined"
  ) {
    return () => undefined;
  }

  let disposed = false;
  let root: HTMLElement | null = null;
  const cleanupCallbacks: Array<() => void> = [];

  const apply = () => {
    if (disposed) return;
    const container = document.querySelector<HTMLElement>(".stellar-wallets-kit");
    if (!container || container === root) return;

    root = container;
    container.setAttribute("role", "dialog");
    container.setAttribute("aria-modal", "true");
    container.setAttribute("aria-label", "Choose a Stellar wallet");

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        const buttons = container.querySelectorAll<HTMLButtonElement>("header button");
        buttons[buttons.length - 1]?.click();
        return;
      }

      if (event.key === "Tab") {
        const focusable = Array.from(
          container.querySelectorAll<HTMLElement>(
            'button, [href], input, [tabindex]:not([tabindex="-1"])',
          ),
        ).filter((element) => !element.hasAttribute("disabled"));
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }

      const target = event.target as HTMLElement | null;
      if (
        target?.matches?.("[data-swk-wallet]") &&
        (event.key === "Enter" || event.key === " ")
      ) {
        event.preventDefault();
        target.click();
      }
    };

    container.addEventListener("keydown", onKeyDown);
    cleanupCallbacks.push(() => container.removeEventListener("keydown", onKeyDown));

    container.querySelectorAll<HTMLElement>("li").forEach((item) => {
      item.setAttribute("data-swk-wallet", "");
      item.setAttribute("role", "button");
      item.setAttribute("tabindex", "0");
      const label = item.textContent?.trim().replace(/\s*Install\s*$/i, "") || "Stellar wallet";
      item.setAttribute("aria-label", `Connect with ${label}`);
    });

    const firstWallet = container.querySelector<HTMLElement>("[data-swk-wallet]");
    if (firstWallet && !container.contains(document.activeElement)) firstWallet.focus();
  };

  const observer = new MutationObserver(apply);
  observer.observe(document.body, { childList: true, subtree: true });
  const interval = window.setInterval(apply, 250);
  apply();

  return () => {
    disposed = true;
    observer.disconnect();
    window.clearInterval(interval);
    for (const cleanup of cleanupCallbacks) cleanup();
  };
}

async function buildKitRuntime(): Promise<KitRuntime> {
  const globalScope = globalThis as typeof globalThis & { global?: typeof globalThis };
  if (!globalScope.global) globalScope.global = globalThis;

  const inApp = isVarialInAppContext();
  const [sdk, types, utils, hotModule, ledgerModule] = await Promise.all([
    import("@creit.tech/stellar-wallets-kit/sdk"),
    import("@creit.tech/stellar-wallets-kit/types"),
    import("@creit.tech/stellar-wallets-kit/modules/utils"),
    import("@creit.tech/stellar-wallets-kit/modules/hotwallet"),
    import("@creit.tech/stellar-wallets-kit/modules/ledger"),
  ]);

  const modules = utils.defaultModules({
    filterBy: (module) => !(inApp && module.productId === "varial"),
  });
  modules.push(new hotModule.HotWalletModule());
  modules.push(new ledgerModule.LedgerModule());

  let walletConnectEnabled = false;
  if (walletKitProjectId) {
    const walletConnect = await import("@creit.tech/stellar-wallets-kit/modules/wallet-connect");
    const origin =
      typeof window !== "undefined" && window.location.origin
        ? window.location.origin
        : "https://escrowa-app.vercel.app";
    modules.push(
      new walletConnect.WalletConnectModule({
        projectId: walletKitProjectId,
        metadata: {
          name: "Escrowa",
          description: "Payment held safely for social-commerce sellers on Stellar Testnet.",
          url: origin,
          icons: [`${origin}/favicon.svg`],
        },
        allowedChains: [walletConnect.WalletConnectTargetChain.TESTNET],
      }),
    );
    walletConnectEnabled = true;
  }

  sdk.StellarWalletsKit.init({
    modules,
    network: types.Networks.TESTNET,
    theme: ESCROWA_WALLET_THEME,
    authModal: { showInstallLabel: true },
  });

  return {
    kit: sdk.StellarWalletsKit,
    Networks: types.Networks,
    modules,
    inApp,
    walletConnectEnabled,
  };
}

async function loadKitRuntime(selectedWalletId?: string | null): Promise<KitRuntime> {
  if (!walletKitPromise) {
    walletKitPromise = buildKitRuntime().catch((error: unknown) => {
      walletKitPromise = null;
      throw error;
    });
  }
  const runtime = await walletKitPromise;
  if (selectedWalletId) runtime.kit.setWallet(selectedWalletId);
  return runtime;
}

export function configureWalletKit(options: {
  walletConnectProjectId?: string | null;
  reset?: boolean;
}): void {
  const next = normalizeProjectId(options.walletConnectProjectId);
  if (!options.reset && next === walletKitProjectId && walletKitPromise) return;
  walletKitProjectId = next;
  walletKitPromise = null;
}

export function isVarialInAppContext(input?: VarialInAppInput): boolean {
  const userAgent =
    input?.userAgent ?? (typeof navigator !== "undefined" ? navigator.userAgent : "");
  const beacon =
    input && "stellar" in input
      ? input.stellar
      : getBrowserWindow()?.stellar;
  const provider = beacon?.provider?.toLowerCase();
  const platform = beacon?.platform?.toLowerCase();
  const hasMobileBeacon =
    platform === "mobile" && (provider === "freighter" || provider === "varial");
  return hasMobileBeacon || /FreighterMobile|VarialMobile/i.test(userAgent);
}

export function getVarialMobileGuidance(options: {
  isVarialInApp: boolean;
  walletConnectConfigured: boolean;
}): VarialMobileGuidance {
  if (!options.isVarialInApp) {
    return {
      show: false,
      canUseWalletConnect: false,
      title: "",
      body: "",
      actionLabel: "",
      showDesktopFallback: false,
    };
  }

  if (options.walletConnectConfigured) {
    return {
      show: true,
      canUseWalletConnect: true,
      title: "Connect inside the Varial app",
      body: "Varial's in-app browser can't use the desktop extension directly. Continue with WalletConnect to connect your Varial mobile wallet.",
      actionLabel: "Connect with WalletConnect",
      showDesktopFallback: true,
    };
  }

  return {
    show: true,
    canUseWalletConnect: false,
    title: "Connect inside the Varial app",
    body: "Varial's in-app browser can't use the desktop extension directly. WalletConnect isn't enabled on this demo yet. Open Escrowa in a desktop browser with the Varial extension, or try Albedo or xBull and allow popups.",
    actionLabel: "Choose another wallet",
    showDesktopFallback: true,
  };
}

export function isNetworkUnsupportedError(error: unknown): boolean {
  const wrapped = asWalletError(error, "");
  return (
    /does not support.*getNetwork|doesn't report its network|does not report its network|getNetwork.*not supported/i.test(
      wrapped.message,
    ) || (wrapped.code === -3 && /getNetwork|network/i.test(wrapped.message))
  );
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

export function readStoredWalletConnection(): { walletId: string; address: string } | null {
  return getStoredWalletConnection();
}

export async function listSupportedWallets(): Promise<WalletOption[]> {
  const runtime = await loadKitRuntime();
  const wallets: ISupportedWallet[] = await runtime.kit.refreshSupportedWallets();
  return wallets.map((wallet) => ({
    id: wallet.id,
    name: wallet.name,
    url: wallet.url,
    isAvailable: wallet.isAvailable,
    isPlatformWrapper: wallet.isPlatformWrapper,
  }));
}

export async function connectWalletById(walletId: string): Promise<WalletConnection> {
  if (walletId === "varial" && isVarialInAppContext()) {
    throw new Error(VARIAL_MOBILE_GUIDANCE_MESSAGE);
  }

  const runtime = await loadKitRuntime();
  const module = runtime.modules.find((item) => item.productId === walletId);
  if (!module) {
    throw new Error(
      walletId === "wallet_connect"
        ? WALLET_CONNECT_NOT_CONFIGURED_MESSAGE
        : WALLET_NOT_INSTALLED_MESSAGE,
    );
  }

  try {
    if (walletId === "wallet_connect") {
      await waitForModuleAvailable(module, WALLET_CONNECT_START_TIMEOUT_MS);
      if (!(await module.isAvailable().catch(() => false))) {
        throw new Error(WALLET_CONNECT_START_MESSAGE);
      }
    }

    runtime.kit.setWallet(walletId);
    const result = await withTimeout(
      runtime.kit.fetchAddress(),
      REQUEST_TIMEOUT_MS,
      WALLET_NO_RESPONSE_MESSAGE,
    );
    if (!result.address) throw new Error("Your wallet did not share a public address.");

    const connection: WalletConnection = {
      address: result.address,
      walletId: module.productId,
      walletName: module.productName,
    };
    persistWalletConnection(connection);
    return connection;
  } catch (error) {
    throw asWalletError(error, "Could not connect to your wallet.");
  }
}

export async function connectWithWalletPicker(): Promise<WalletConnection> {
  const runtime = await loadKitRuntime();

  if (runtime.inApp) {
    if (!runtime.walletConnectEnabled) throw new Error(VARIAL_MOBILE_GUIDANCE_MESSAGE);
    return connectWalletById("wallet_connect");
  }

  if (runtime.walletConnectEnabled) {
    const walletConnectModule = runtime.modules.find((item) => item.productId === "wallet_connect");
    if (walletConnectModule) {
      await waitForModuleAvailable(walletConnectModule, WALLET_CONNECT_START_TIMEOUT_MS);
    }
  }

  let stopEnhance: () => void = () => {};
  try {
    const modalPromise = runtime.kit.authModal();
    stopEnhance = enhanceKitModal();
    const result = await modalPromise;
    if (!result.address) throw new Error("Your wallet did not share a public address.");

    const module = getSelectedModule(runtime);
    const connection: WalletConnection = {
      address: result.address,
      walletId: module?.productId ?? "unknown",
      walletName: module?.productName ?? "Stellar wallet",
    };
    persistWalletConnection(connection);
    return connection;
  } catch (error) {
    throw asWalletError(error, "Could not connect to your wallet.");
  } finally {
    stopEnhance();
  }
}

export async function restoreWalletConnection(): Promise<WalletConnection | null> {
  const stored = getStoredWalletConnection();
  if (!stored) return null;

  try {
    if (stored.walletId === "varial" && isVarialInAppContext()) {
      clearPersistedWalletConnection();
      return null;
    }

    const runtime = await loadKitRuntime(stored.walletId);
    const module = runtime.modules.find((item) => item.productId === stored.walletId);
    if (!module) {
      clearPersistedWalletConnection();
      return null;
    }

    const result = await runtime.kit.getAddress();
    if (!result.address || result.address !== stored.address) {
      clearPersistedWalletConnection();
      return null;
    }

    return {
      address: result.address,
      walletId: module.productId,
      walletName: module.productName,
    };
  } catch {
    clearPersistedWalletConnection();
    return null;
  }
}

export async function walletGetNetworkDetails(): Promise<WalletNetworkDetails> {
  try {
    const runtime = await loadKitRuntime();
    const module = getSelectedModule(runtime);
    if (!module) throw new Error("No wallet has been connected.");

    if (module.productId === "hot-wallet" || typeof module.getNetwork !== "function") {
      const unsupported = new Error(
        module.productId === "hot-wallet"
          ? "HOT Wallet doesn't report its network through the wallet kit."
          : `${module.productName} doesn't report its network through the wallet kit.`,
      ) as WalletError;
      unsupported.code = -3;
      throw unsupported;
    }

    const details = await withTimeout(
      runtime.kit.getNetwork(),
      NETWORK_TIMEOUT_MS,
      WALLET_NO_RESPONSE_MESSAGE,
    );
    return {
      network: details.network,
      networkPassphrase: details.networkPassphrase,
    };
  } catch (error) {
    throw asWalletError(error, "Could not check which network your wallet is on.");
  }
}

function assertTestnetPassphrase(networkPassphrase: string | undefined): void {
  if (networkPassphrase !== STELLAR_TESTNET_PASSPHRASE) {
    throw new Error(WALLET_NETWORK_GUARD_MESSAGE);
  }
}

export async function walletSignTransaction(
  xdr: string,
  opts: { networkPassphrase: string; address?: string },
): Promise<WalletSignResult> {
  assertTestnetPassphrase(opts.networkPassphrase);

  try {
    const runtime = await loadKitRuntime();
    const result = await withTimeout(
      runtime.kit.signTransaction(xdr, {
        networkPassphrase: STELLAR_TESTNET_PASSPHRASE,
        address: opts.address,
      }),
      REQUEST_TIMEOUT_MS,
      WALLET_NO_RESPONSE_MESSAGE,
    );
    if (!result.signedTxXdr) {
      throw new Error("Your wallet returned an empty signature. Try again.");
    }
    return result;
  } catch (error) {
    throw asWalletError(error, "Your wallet couldn't sign this transaction.");
  }
}

export async function walletSignAuthEntry(
  authEntry: string,
  opts: { networkPassphrase: string; address?: string },
): Promise<WalletAuthEntryResult> {
  assertTestnetPassphrase(opts.networkPassphrase);

  try {
    const runtime = await loadKitRuntime();
    const result = await withTimeout(
      runtime.kit.signAuthEntry(authEntry, {
        networkPassphrase: STELLAR_TESTNET_PASSPHRASE,
        address: opts.address,
      }),
      REQUEST_TIMEOUT_MS,
      WALLET_NO_RESPONSE_MESSAGE,
    );
    if (!result.signedAuthEntry) {
      throw new Error("Your wallet returned an empty signature. Try again.");
    }
    return result;
  } catch (error) {
    throw asWalletError(error, "Your wallet couldn't sign this request.");
  }
}

export async function walletDisconnect(): Promise<void> {
  clearPersistedWalletConnection();
  if (!walletKitPromise) return;
  try {
    const runtime = await walletKitPromise;
    await runtime.kit.disconnect();
  } catch {
    // Disconnecting is best-effort; the app still clears local wallet state.
  }
}
