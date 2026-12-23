import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";

import type { AppConfig } from "@/lib/config";
import {
  VARIAL_MOBILE_GUIDANCE_MESSAGE,
  WALLET_NETWORK_GUARD_MESSAGE,
} from "@/lib/errors";
import {
  STELLAR_TESTNET_PASSPHRASE,
  configureWalletKit,
  connectWalletById,
  connectWithWalletPicker,
  isExpectedNetwork,
  isNetworkUnsupportedError,
  isVarialInAppContext,
  restoreWalletConnection,
  walletDisconnect,
  walletGetNetworkDetails,
  walletSignAuthEntry,
  walletSignTransaction,
  type WalletConnection,
} from "@/lib/wallet";
import { ConfigContext } from "./ConfigContext";
import { WalletContext, type WalletContextValue } from "./WalletContext";

const THEME_STORAGE_KEY = "escrowa-theme";

function DarkThemeOnly() {
  useEffect(() => {
    document.documentElement.dataset.theme = "dark";
    document.documentElement.style.colorScheme = "dark";
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", "#040506");
    try {
      window.localStorage.removeItem(THEME_STORAGE_KEY);
    } catch {
      // Ignore storage failures.
    }
  }, []);

  return null;
}

function WalletProvider({
  config,
  children,
}: {
  config: AppConfig;
  children: ReactNode;
}) {
  const [address, setAddress] = useState<string | null>(null);
  const [walletId, setWalletId] = useState<string | null>(null);
  const [walletName, setWalletName] = useState<string | null>(null);
  const [isChecking, setIsChecking] = useState(true);
  const [isConnecting, setIsConnecting] = useState(false);
  const [networkPassphrase, setNetworkPassphrase] = useState<string | null>(null);
  const [networkName, setNetworkName] = useState<string | null>(null);
  const [networkError, setNetworkError] = useState<string | null>(null);
  const [networkUnsupported, setNetworkUnsupported] = useState(false);

  const isVarialInApp = useMemo(() => isVarialInAppContext(), []);
  const isWalletConnectConfigured = Boolean(config.walletConnectProjectId);

  useEffect(() => {
    configureWalletKit({ walletConnectProjectId: config.walletConnectProjectId });
  }, [config.walletConnectProjectId]);

  const readNetwork = useCallback(async () => {
    setNetworkError(null);
    setNetworkUnsupported(false);
    try {
      const details = await walletGetNetworkDetails();
      setNetworkPassphrase(details.networkPassphrase);
      setNetworkName(details.network);
    } catch (error) {
      setNetworkPassphrase(null);
      setNetworkName(null);
      if (isNetworkUnsupportedError(error)) {
        setNetworkUnsupported(true);
        return;
      }
      setNetworkError(error instanceof Error ? error.message : "Could not read your wallet network.");
    }
  }, []);

  const applyConnection = useCallback((connection: WalletConnection | null) => {
    setAddress(connection?.address ?? null);
    setWalletId(connection?.walletId ?? null);
    setWalletName(connection?.walletName ?? null);
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function restore() {
      setIsChecking(true);
      try {
        const connection = await restoreWalletConnection();
        if (cancelled || !connection) return;
        applyConnection(connection);
        await readNetwork();
      } finally {
        if (!cancelled) setIsChecking(false);
      }
    }

    void restore();
    return () => {
      cancelled = true;
    };
  }, [applyConnection, readNetwork]);

  useEffect(() => {
    if (!address) return;
    const onFocus = () => {
      void readNetwork();
    };
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [address, readNetwork]);

  const connectWallet = useCallback(
    async (selectedWalletId: string) => {
      setIsConnecting(true);
      try {
        const connection = await connectWalletById(selectedWalletId);
        applyConnection(connection);
        await readNetwork();
      } finally {
        setIsConnecting(false);
      }
    },
    [applyConnection, readNetwork],
  );

  const connectWithPicker = useCallback(async () => {
    setIsConnecting(true);
    try {
      const connection = await connectWithWalletPicker();
      applyConnection(connection);
      await readNetwork();
    } finally {
      setIsConnecting(false);
    }
  }, [applyConnection, readNetwork]);

  const connect = useCallback(async () => {
    if (isVarialInApp) {
      if (!isWalletConnectConfigured) {
        throw new Error(VARIAL_MOBILE_GUIDANCE_MESSAGE);
      }
      await connectWallet("wallet_connect");
      return;
    }
    await connectWithPicker();
  }, [connectWallet, connectWithPicker, isVarialInApp, isWalletConnectConfigured]);

  const disconnect = useCallback(async () => {
    await walletDisconnect();
    applyConnection(null);
    setNetworkPassphrase(null);
    setNetworkName(null);
    setNetworkError(null);
    setNetworkUnsupported(false);
  }, [applyConnection]);

  const refreshNetwork = useCallback(async () => {
    if (!address) return;
    await readNetwork();
  }, [address, readNetwork]);

  const signTransaction = useCallback<WalletContextValue["signTransaction"]>(
    async (xdr, opts) => {
      if (!address) throw new Error("Connect your wallet before signing a transaction.");
      const requestedPassphrase = opts?.networkPassphrase ?? config.networkPassphrase;
      if (
        config.networkPassphrase !== STELLAR_TESTNET_PASSPHRASE ||
        requestedPassphrase !== STELLAR_TESTNET_PASSPHRASE
      ) {
        throw new Error(WALLET_NETWORK_GUARD_MESSAGE);
      }
      return walletSignTransaction(xdr, {
        networkPassphrase: STELLAR_TESTNET_PASSPHRASE,
        address,
      });
    },
    [address, config.networkPassphrase],
  );

  const signAuthEntry = useCallback<WalletContextValue["signAuthEntry"]>(
    async (authEntry, opts) => {
      if (!address) throw new Error("Connect your wallet before signing a transaction.");
      const requestedPassphrase = opts?.networkPassphrase ?? config.networkPassphrase;
      if (
        config.networkPassphrase !== STELLAR_TESTNET_PASSPHRASE ||
        requestedPassphrase !== STELLAR_TESTNET_PASSPHRASE
      ) {
        throw new Error(WALLET_NETWORK_GUARD_MESSAGE);
      }
      return walletSignAuthEntry(authEntry, {
        networkPassphrase: STELLAR_TESTNET_PASSPHRASE,
        address,
      });
    },
    [address, config.networkPassphrase],
  );

  const value = useMemo<WalletContextValue>(
    () => ({
      address,
      walletId,
      walletName,
      isChecking,
      isConnecting,
      isVarialInApp,
      isWalletConnectConfigured,
      networkPassphrase,
      networkName,
      networkError,
      networkUnsupported,
      isCorrectNetwork:
        !networkError &&
        (networkUnsupported || isExpectedNetwork(networkPassphrase, config.networkPassphrase)),
      connect,
      connectWallet,
      connectWithPicker,
      disconnect,
      refreshNetwork,
      signTransaction,
      signAuthEntry,
    }),
    [
      address,
      walletId,
      walletName,
      isChecking,
      isConnecting,
      isVarialInApp,
      isWalletConnectConfigured,
      networkPassphrase,
      networkName,
      networkError,
      networkUnsupported,
      config.networkPassphrase,
      connect,
      connectWallet,
      connectWithPicker,
      disconnect,
      refreshNetwork,
      signTransaction,
      signAuthEntry,
    ],
  );

  return <WalletContext.Provider value={value}>{children}</WalletContext.Provider>;
}

export function AppProviders({
  config,
  children,
}: {
  config: AppConfig;
  children: ReactNode;
}) {
  return (
    <>
      <DarkThemeOnly />
      <ConfigContext.Provider value={config}>
        <WalletProvider config={config}>{children}</WalletProvider>
      </ConfigContext.Provider>
    </>
  );
}
