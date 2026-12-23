import { createContext, useContext } from "react";

import type { WalletSigner } from "@/lib/transactions";

export interface WalletContextValue {
  address: string | null;
  walletId: string | null;
  walletName: string | null;
  isChecking: boolean;
  isConnecting: boolean;
  isVarialInApp: boolean;
  isWalletConnectConfigured: boolean;
  networkPassphrase: string | null;
  networkName: string | null;
  networkError: string | null;
  networkUnsupported: boolean;
  isCorrectNetwork: boolean;
  connect: () => Promise<void>;
  connectWallet: (walletId: string) => Promise<void>;
  connectWithPicker: () => Promise<void>;
  disconnect: () => Promise<void>;
  refreshNetwork: () => Promise<void>;
  signTransaction: WalletSigner["signTransaction"];
  signAuthEntry: NonNullable<WalletSigner["signAuthEntry"]>;
}

export const WalletContext = createContext<WalletContextValue | null>(null);

export function useWallet(): WalletContextValue {
  const value = useContext(WalletContext);
  if (!value) throw new Error("useWallet must be used inside WalletContext.Provider");
  return value;
}
