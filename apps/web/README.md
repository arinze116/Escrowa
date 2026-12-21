# Escrowa Web App

Mobile-first Vite + React + TypeScript + Tailwind CSS app for Escrowa on
Stellar Testnet. It reads deal state directly from Soroban RPC through the
generated `@escrowa/bindings` client and writes through the user's Varial
(formerly Freighter) wallet. There is no backend.

## Routes

| Route | Purpose |
|---|---|
| `/` | Landing page: problem, three-step flow, protections, and CTAs |
| `/create` | Create a deal: title, XLM amount, ship/confirm windows, Demo timing toggle (1 min / 2 min vs 1 day / 7 days), optional buyer, Advanced arbiter (defaults to the demo arbiter), share receipt with copy and WhatsApp links |
| `/deal/:id` | Deal receipt: status badge, timeline, live countdown, terms, role-aware actions, expandable Details with contract ID, deal ID, and tx hashes |
| `/dashboard` | Selling, Buying, and Arbitrating tabs. Selling/Buying use `get_user_deals`; Arbitrating scans `1..next_id` from `get_config` and filters by arbiter |
| `/demo` | Seeded demo deals (IDs from `VITE_DEMO_DEAL_IDS`) with status badges, links, and judge instructions |
| `/help` | Install Varial/Freighter, switch to Testnet, fund with Friendbot, and how to try each role |
| `*` | Friendly 404 page |

## Stack and pinned versions

- React `19.3.1`, React DOM `19.3.1`, React Router DOM `7.18.8`
- Vite `8.4.5`, `@vitejs/plugin-react` `6.3.1`
- TypeScript `5.9.3`, Vitest `5.1.2`
- Tailwind CSS `4.3.5`, `@tailwindcss/vite` `4.3.5`
- `@stellar/stellar-sdk` `17.5.0`
- `@stellar/varial-sdk` `7.0.0` (Varial wallet extension; formerly Freighter)
- `lucide-react` `1.94.0`, `buffer` `6.0.3`
- Fonts: `@fontsource-variable/dm-sans` `5.3.1`, `@fontsource/ibm-plex-mono` `5.3.2`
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
| `VITE_DEMO_DEAL_IDS` | `6,7,8,9,10` |

If required values are missing or malformed, the app renders a configuration
error screen listing the offending variables instead of failing silently.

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
   connected public key and the Varial `signTransaction` callback.
2. The bindings build and simulate the invocation. Simulation errors are mapped
   before asking the wallet to sign.
3. `AssembledTransaction.signAndSend` asks Varial to sign, submits the
   transaction, and polls until it is confirmed.
4. `TxStatus` shows building, simulating, waiting for wallet approval,
   submitting, pending, success (with an explorer link), or a mapped error.
5. The deal is refetched from Soroban RPC after success.

Error handling in `src/lib/errors.ts` maps all 15 escrow error codes, the
relevant native XLM SAC token errors, wallet rejection, insufficient balance,
missing trustline, and network failures. Diagnostic events are inspected to
tell escrow and token errors apart when codes overlap.

## Testing and visual QA

- 10 Vitest files, 79 tests (actions matrix, errors, amounts/stroops, countdowns,
  validation, deal normalization, transaction helpers, config, share, wallet).
- Screenshots at 360 px, 768 px, and 1280 px plus dark mode are in
  `docs/design-references/screenshots/m3/`.
- Manual wallet flows are documented in `docs/TEST_PLAN.md`.

## Deployment (Vercel)

Set the Vercel project root to `apps/web`. `apps/web/vercel.json` installs the
workspace filter, runs `pnpm --filter @escrowa/web build`, outputs `dist`, and
rewrites SPA routes to `index.html`. Add the `VITE_*` variables above in the
Vercel project settings.

## Known limitations

- Testnet only; no mainnet configuration.
- Varial (formerly Freighter) is a browser extension; mobile browsers without
  the extension cannot sign. The UI documents this honestly on `/help`.
- The Arbitrating tab scans every deal from `1..next_id` client-side. This is
  fine at testnet scale but would need an indexer for large production volumes.
- Transaction history in the Details section merges recent RPC events (subject
  to RPC retention) with tx hashes saved in the browser's localStorage.
- The JS bundle is ~1 MB minified (~253 kB gzip) because the Stellar SDK and
  bindings are loaded eagerly; Vite emits a chunk-size warning but the build
  succeeds.
