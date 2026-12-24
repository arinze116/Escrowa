# Escrowa Web App

Mobile-first Vite + React + TypeScript + Tailwind CSS app for Escrowa on
Stellar Testnet. It reads deal state directly from Soroban RPC through the
generated `@escrowa/bindings` client and writes through the user's connected
Stellar wallet using Stellar Wallets Kit 2.8.0. There is no backend.

## Routes

| Route | Purpose |
|---|---|
| `/` | Landing page: problem, three-step flow, protections, and CTAs |
| `/create` | Create a deal: title, XLM amount, ship/confirm windows, Demo timing toggle (1 min / 2 min vs 1 day / 7 days), optional buyer, Advanced arbiter (defaults to the demo arbiter), share receipt with copy and WhatsApp links |
| `/deal/:id` | Deal receipt: status badge, timeline, live countdown, terms, role-aware actions, expandable Details with contract ID, deal ID, and tx hashes |
| `/dashboard` | Selling, Buying, and Arbitrating tabs. Selling/Buying use `get_user_deals`; Arbitrating scans `1..next_id` from `get_config` and filters by arbiter |
| `/demo` | Seeded demo deals (IDs from `VITE_DEMO_DEAL_IDS`) with status badges, links, and judge instructions |
| `/help` | Choose any supported Stellar wallet, switch to Testnet, fund with Friendbot, and how to try each role |
| `*` | Friendly 404 page |

## Stack and pinned versions

- React `19.3.1`, React DOM `19.3.1`, React Router DOM `7.18.8`
- Vite `8.4.5`, `@vitejs/plugin-react` `6.3.1`
- TypeScript `5.9.3`, Vitest `5.1.2`
- Tailwind CSS `4.3.5`, `@tailwindcss/vite` `4.3.5`
- `@stellar/stellar-sdk` `17.5.0`
- `@creit.tech/stellar-wallets-kit` `2.8.0` (lazy-loaded multi-wallet adapter)
- `lucide-react` `1.94.0`, `buffer` `6.0.3`
- Fonts: `@fontsource-variable/inter` `5.3.2`, `@fontsource/ibm-plex-mono` `5.3.2`
- Generated contract client: workspace package `@escrowa/bindings`

## Environment variables

Vite reads env files from the repository root (`envDir` in `vite.config.ts`).
Copy `../../.env.example` to `../../.env` for local development, or set the same
variables in Vercel. All values are public testnet configuration — never add
secret keys or seed phrases.

| Variable | Example / current testnet value |
|---|---|
| `VITE_STELLAR_NETWORK` | `testnet` |
| `VITE_STELLAR_RPC_URL` | `https://soroban-testnet.stellar.org` |
| `VITE_STELLAR_NETWORK_PASSPHRASE` | `Test SDF Network ; September 2015` |
| `VITE_ESCROW_CONTRACT_ID` | `CCL5QMMGNFGUQMS3GJYS6GT6ERQITWONU7OZYP3DLLXLLYJSNB3G4QYV` |
| `VITE_TOKEN_CONTRACT_ID` | `CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC` |
| `VITE_ARBITER_ADDRESS` | `GDWZSBYWOE3SSKEDIBB2E37M6MKNTCDGCORD25VUA5ZFKPMZ3B6BQOOZ` |
| `VITE_EXPLORER_URL` | `https://stellar.expert/explorer/testnet` |
| `VITE_DEMO_DEAL_IDS` | `14,15,16,17,18` |
| `VITE_WALLETCONNECT_PROJECT_ID` | optional, empty by default; public Reown project ID needed only to enable WalletConnect and Varial mobile |

If required values are missing or malformed, the app renders a configuration
error screen listing the offending variables instead of failing silently.
`VITE_WALLETCONNECT_PROJECT_ID` is optional: when empty, WalletConnect is not
registered and the other 17 wallet modules work without it.

## Commands

Run from the repository root (workspace-aware):

```bash
pnpm install --frozen-lockfile
pnpm --filter @escrowa/bindings build
pnpm --filter @escrowa/web dev
pnpm --filter @escrowa/web lint
pnpm --filter @escrowa/web typecheck
pnpm --filter @escrowa/web test
pnpm build
pnpm --filter @escrowa/web preview
```

`pnpm build` builds the bindings, typechecks the web app, and produces
`apps/web/dist/`.

## How a transaction works

1. `src/lib/transactions.ts` creates the generated bindings `Client` with the
   connected public key and the wallet callback from `src/lib/wallet.ts`.
2. The bindings build and simulate the invocation. Simulation errors are mapped
   before asking the wallet to sign.
3. `AssembledTransaction.signAndSend` asks the selected wallet to sign through
   Stellar Wallets Kit, submits the transaction, and polls until it is
   confirmed. A hard guard rejects any passphrase other than the Testnet
   passphrase before `signTransaction` or `signAuthEntry`.
4. `TxStatus` shows building, simulating, waiting for wallet approval,
   submitting, pending, success (with an explorer link), or a mapped error.
5. The deal is refetched from Soroban RPC after success.

Error handling in `src/lib/errors.ts` maps all 15 escrow error codes, the
relevant native XLM SAC token errors, wallet rejection, wallet not installed,
popup blocked, unsupported method, WalletConnect startup failures, Varial
mobile guidance, insufficient balance, missing trustline, and network
failures. Diagnostic events are inspected to tell escrow and token errors apart
when codes overlap.

## Testing and visual QA

- 10 Vitest files, 108 tests (actions matrix, errors, amounts/stroops,
  countdowns, validation, deal normalization, transaction helpers, config,
  share, Stellar Wallets Kit adapter including in-app Varial detection and
  WalletConnect env gating).
- Screenshots at 360, 768, 1280, and 1440 px, plus the wallet picker and
  Varial in-app guidance, are in `docs/design-references/screenshots/m7/`.
- Manual wallet flows are documented in `docs/TEST_PLAN.md`.

## Deployment (Vercel)

Set the Vercel project root to `apps/web`. `apps/web/vercel.json` installs the
workspace filter, runs `pnpm --filter @escrowa/web build`, outputs `dist`, and
rewrites SPA routes to `index.html`. Add the `VITE_*` variables above in the
Vercel project settings.

## Known limitations

- Testnet only; no mainnet configuration.
- Stellar Wallets Kit 2.8.0 ships 17 modules: Albedo, Varial, Fordefi, Rabet,
  xBull, LOBSTR, Hana Wallet, Klever Wallet, OneKey Wallet, Bitget Wallet,
  Cactus Link, D'CENT Wallet, Scopuly, MetaMask, GHOSTSIG, HOT Wallet, and
  Ledger. WalletConnect is gated on `VITE_WALLETCONNECT_PROJECT_ID`, so
  connecting inside the Varial mobile app is blocked until a public Reown
  project ID is added. Trezor is omitted because it requires app metadata and
  contact configuration. The UI documents this honestly on `/help`.
- The Arbitrating tab scans every deal from `1..next_id` client-side. This is
  fine at testnet scale but would need an indexer for large production volumes.
- Transaction history in the Details section merges recent RPC events (subject
  to RPC retention) with tx hashes saved in the browser's localStorage.
- The main JS entry is ~433 kB minified (~129 kB gzip). Wallet kit modules are
  lazy loaded (HOT Wallet 278 kB, SDK 72 kB, Ledger 51 kB, WalletConnect 365 kB
  only when enabled), so the landing page does not download them before Connect
  is clicked. Vite emits a chunk-size warning for some lazy chunks; the build
  succeeds.
