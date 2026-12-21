import { createContext, useContext } from "react";

import type { WalletSigner } from "@/lib/transactions";

export interface WalletContextValue {
  address: string | null;
  isChecking: boolean;
  isConnecting: boolean;
  isAvailable: boolean | null;
  networkPassphrase: string | null;
  networkName: string | null;
  networkError: string | null;
  isCorrectNetwork: boolean;
  connect: () => Promise<void>;
  disconnect: () => Promise<void>;
  refreshNetwork: () => Promise<void>;
  signTransaction: WalletSigner["signTransaction"];
}

export const WalletContext = createContext<WalletContextValue | null>(null);

export function useWallet(): WalletContextValue {
  const value = useContext(WalletContext);
  if (!value) throw new Error("useWallet must be used inside WalletContext.Provider");
  return value;
}
