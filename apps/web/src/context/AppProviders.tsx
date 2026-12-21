import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";

import type { AppConfig } from "@/lib/config";
import {
  isExpectedNetwork,
  walletDisconnect,
  walletGetAddress,
  walletGetNetworkDetails,
  walletIsAvailable,
  walletRequestAccess,
  walletSignTransaction,
} from "@/lib/wallet";
import { ConfigContext } from "./ConfigContext";
import { ThemeContext, type Theme } from "./ThemeContext";
import { WalletContext, type WalletContextValue } from "./WalletContext";

const THEME_STORAGE_KEY = "escrowa-theme";

function readInitialTheme(): Theme {
  if (typeof window === "undefined") return "light";
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (stored === "light" || stored === "dark") return stored;
  } catch {
    // Storage may be blocked; fall back to the system preference.
  }
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>(readInitialTheme);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", theme === "dark" ? "#0F1614" : "#F4F6F2");
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage failures.
    }
  }, [theme]);

  const value = useMemo(
    () => ({ theme, toggleTheme: () => setTheme((current) => (current === "dark" ? "light" : "dark")) }),
    [theme],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

function WalletProvider({
  config,
  children,
}: {
  config: AppConfig;
  children: ReactNode;
}) {
  const [address, setAddress] = useState<string | null>(null);
  const [isChecking, setIsChecking] = useState(true);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isAvailable, setIsAvailable] = useState<boolean | null>(null);
  const [networkPassphrase, setNetworkPassphrase] = useState<string | null>(null);
  const [networkName, setNetworkName] = useState<string | null>(null);
  const [networkError, setNetworkError] = useState<string | null>(null);

  const readNetwork = useCallback(async () => {
    setNetworkError(null);
    try {
      const details = await walletGetNetworkDetails();
      setNetworkPassphrase(details.networkPassphrase);
      setNetworkName(details.network);
    } catch (error) {
      setNetworkPassphrase(null);
      setNetworkName(null);
      setNetworkError(error instanceof Error ? error.message : "Could not read your wallet network.");
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function restore() {
      setIsChecking(true);
      try {
        const available = await walletIsAvailable();
        if (cancelled) return;
        setIsAvailable(available);
        if (!available) return;
        const restoredAddress = await walletGetAddress();
        if (cancelled) return;
        if (restoredAddress) {
          setAddress(restoredAddress);
          await readNetwork();
        }
      } finally {
        if (!cancelled) setIsChecking(false);
      }
    }

    void restore();
    return () => {
      cancelled = true;
    };
  }, [readNetwork]);

  useEffect(() => {
    if (!address) return;
    const onFocus = () => {
      void readNetwork();
    };
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [address, readNetwork]);

  const connect = useCallback(async () => {
    setIsConnecting(true);
    try {
      const nextAddress = await walletRequestAccess();
      setAddress(nextAddress);
      setIsAvailable(true);
      await readNetwork();
    } finally {
      setIsConnecting(false);
    }
  }, [readNetwork]);

  const disconnect = useCallback(async () => {
    await walletDisconnect();
    setAddress(null);
    setNetworkPassphrase(null);
    setNetworkName(null);
    setNetworkError(null);
  }, []);

  const refreshNetwork = useCallback(async () => {
    if (!address) return;
    await readNetwork();
  }, [address, readNetwork]);

  const signTransaction = useCallback<WalletContextValue["signTransaction"]>(
    async (xdr, opts) => {
      if (!address) throw new Error("Connect your wallet before signing a transaction.");
      return walletSignTransaction(xdr, {
        networkPassphrase: opts?.networkPassphrase ?? config.networkPassphrase,
        address,
      });
    },
    [address, config.networkPassphrase],
  );

  const value = useMemo<WalletContextValue>(
    () => ({
      address,
      isChecking,
      isConnecting,
      isAvailable,
      networkPassphrase,
      networkName,
      networkError,
      isCorrectNetwork: isExpectedNetwork(networkPassphrase, config.networkPassphrase),
      connect,
      disconnect,
      refreshNetwork,
      signTransaction,
    }),
    [
      address,
      isChecking,
      isConnecting,
      isAvailable,
      networkPassphrase,
      networkName,
      networkError,
      config.networkPassphrase,
      connect,
      disconnect,
      refreshNetwork,
      signTransaction,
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
    <ConfigContext.Provider value={config}>
      <ThemeProvider>
        <WalletProvider config={config}>{children}</WalletProvider>
      </ThemeProvider>
    </ConfigContext.Provider>
  );
}
