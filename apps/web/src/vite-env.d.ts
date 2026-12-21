/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_STELLAR_NETWORK?: string;
  readonly VITE_STELLAR_RPC_URL?: string;
  readonly VITE_STELLAR_NETWORK_PASSPHRASE?: string;
  readonly VITE_ESCROW_CONTRACT_ID?: string;
  readonly VITE_TOKEN_CONTRACT_ID?: string;
  readonly VITE_ARBITER_ADDRESS?: string;
  readonly VITE_EXPLORER_URL?: string;
  readonly VITE_DEMO_DEAL_IDS?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
