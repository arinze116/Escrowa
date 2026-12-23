# Milestone 3 web app evidence

Recorded 2026-12-21 on the VPS (`node v22.23.4`, `pnpm 10.34.5`, Chromium
158.0.8127.88 headless).

## Toolchain and build checks

| Command | Result |
|---|---|
| `pnpm --filter @escrowa/bindings typecheck` (`tsc --noEmit`) | PASS |
| `pnpm --filter @escrowa/bindings build` (`tsc`) | PASS |
| `pnpm --filter @escrowa/web lint` (`eslint .`) | PASS (0 errors, 0 warnings) |
| `pnpm --filter @escrowa/web typecheck` | PASS |
| `pnpm --filter @escrowa/web test` | PASS — 10 files, 79 tests |
| `pnpm build` (bindings + `tsc --noEmit` + `vite build`) | PASS |
| `bash -n scripts/*.sh` | PASS |

Bindings TypeScript compilation was not verified in Milestone 2; it is
verified here with both `tsc --noEmit` and a full `tsc` build of
`@escrowa/bindings`, and the web app consumes the emitted declarations.

Production build output (`apps/web/dist`, 1.5 MB total on disk):

- `index-*.js`: 1,039.11 kB (gzip 252.54 kB)
- `index-*.css`: 32.62 kB (gzip 6.99 kB)
- Fonts and `sac-spec-*.js` as emitted by Vite

Vite reports a chunk-size warning (>500 kB) for the main JS bundle. The build
still succeeds; code-splitting the Stellar SDK is a Milestone 4 polish option.

## Unit tests (10 files, 79 tests)

Full verbose run:

```text
✓ src/lib/actions.test.ts (41 tests)
  - viewer role derivation
  - role and status action matrix: 8 statuses × 4 roles = 32 cases
  - open deal funding (assigned vs unassigned)
  - timing boundaries (strict claim/refund, inclusive dispute)
  - wrong-network gating
  - arbiter resolution actions
✓ src/lib/countdown.test.ts (6 tests)
✓ src/lib/errors.test.ts (6 tests)
  - escrow codes 1–15
  - token vs escrow error disambiguation
  - wallet rejection, insufficient balance, trustline, network, unknown
  - diagnostic-event contract identification
✓ src/lib/validation.test.ts (5 tests)
✓ src/lib/amounts.test.ts (5 tests)
✓ src/lib/deal.test.ts (5 tests)
✓ src/lib/transactions.test.ts (5 tests)
✓ src/lib/config.test.ts (2 tests)
✓ src/lib/share.test.ts (2 tests)
✓ src/lib/wallet.test.ts (2 tests)
```

## Live testnet verification (read paths)

The generated bindings read the deployed contract on testnet:

```text
6  Open     | Demo Open - Handmade leather bag | buyer: GAMM3Z...FXDJW | amount: 50000000
7  Funded   | Demo Funded - Limited sneaker drop | buyer: GAMM3Z...FXDJW | amount: 50000000
8  Shipped  | Demo Shipped - Custom denim jacket | buyer: GAMM3Z...FXDJW | amount: 50000000
9  Disputed | Demo Disputed - Vintage watch | buyer: GAMM3Z...FXDJW | amount: 50000000
10 Open     | Demo Open - anyone can fund | buyer: none | amount: 50000000
config: { next_id: '11', fee_bps: 100 }
```

New seeded deal 10:

- Title: `Demo Open - anyone can fund`
- Buyer: not preassigned
- Arbiter: `GDWZSBYWOE3SSKEDIBB2E37M6MKNTCDGCORD25VUA5ZFKPMZ3B6BQOOZ`
- Create tx: `b5831208e581772f7d63acc6d25006f606211d79cc209a28ec48497ac4879a85`
- Verified with `bash scripts/seed-demo.sh --only-anyone-open` (asserted status
  `Open` and buyer absent).

Deal 9 was not resolved.

## Visual QA

The production build was served with `vite preview` and captured with headless
Chromium. Screenshots are in `docs/design-references/screenshots/m3/`:

| Page | Viewports |
|---|---|
| Landing `/` | 360, 768, 1280 |
| Create `/create` | 360, 1280 |
| Deal `/deal/10` | 360, 1280, 1280 dark |
| Disputed deal `/deal/9` | 1280 |
| Dashboard `/dashboard` (disconnected state) | 360, 1280 |
| Demo `/demo` | 360, 1280 |
| Help `/help` | 360, 1280 |

Checked in the screenshots: testnet banner on every page, readable 360 px
layout with bottom navigation, no horizontal overflow, role-aware action card
on deal 10, disputed state on deal 9, passphrase wrapping on `/help`, and dark
theme contrast.

## Not verified in this environment

- **Live Varial wallet signing in a browser.** The VPS has no browser wallet
  extension; headless Chromium cannot approve transactions. The transaction
  layer is exercised by the Milestone 2 CLI e2e against the same contract and
  bindings, and the manual browser script is in `docs/TEST_PLAN.md`.
- **Vercel hosting.** Deployed after Milestone 3 at
  <https://escrowa-ivory.vercel.app>; see the deployment section in `README.md`.

## Disk

Free space on `/` at the end of Milestone 3: 7.2 GB (97% used). `cargo clean`
was run before web work; `node_modules` (290 MB) and `apps/web/dist` (1.5 MB)
are gitignored.

## Demo-readiness verification (2026-12-22)

A live demo audit against the production deployment found two real issues and
several small UI polish items. All were fixed and re-verified.

### Fixed: wallet connect hung forever without the extension

- **Cause:** `@stellar/varial-sdk@7.0.0`'s `requestAccess()` sends a
  `REQUEST_ACCESS` postMessage with no timeout. With no extension installed,
  the button stayed on “Waiting for wallet approval…” indefinitely.
- **Fix:** `walletRequestAccess()` now checks `walletIsAvailable()` first,
  races `requestAccess()` against a 60-second timeout, and throws clear
  messages. `mapError()` maps both messages to the `wallet` kind. The connect
  UI on `/create`, `/dashboard`, `/help`, the deal action panel, and the header
  panel now shows the explanation instead of hanging.
- **Verified in headless Chromium (no extension):** clicking **Connect wallet**
  on `/create` shows “Varial (formerly Freighter) wasn't detected in this
  browser. Install the extension, refresh this page, and try again.” after
  ~2.4 s, and the button is no longer stuck.

### Fixed: seeded deals had no transaction hashes in Details

- **Cause:** `fetchDealHistory()` queried `getEvents` from
  `latestLedger - 5000` with a single request. Soroban RPC scans at most 10,000
  ledgers per request, and the seeded deals were created ~12k–17k ledgers
  earlier, so every seeded deal returned zero events.
- **Fix:** `fetchDealHistory()` now looks back 25,000 ledgers and follows the
  response cursor for up to two additional pages (covering 30,000 ledgers
  total) until it reaches `latestLedger`.
- **Verified against testnet:** deal 9 shows all 4 tx hashes (create, fund,
  ship, dispute); deal 10 shows its create tx
  `b5831208e581772f7d63acc6d25006f606211d79cc209a28ec48497ac4879a85`.
  The Details empty-state copy now accurately says “No recent on-chain
  transactions were found for this deal.”

### UI polish

- `/dashboard` now shows a compact “Checking for your wallet…” card during the
  2-second extension probe instead of three large skeleton rows.
- On an unassigned Open deal, a connected wallet is labelled “Viewing as a
  potential buyer” instead of the confusing “Viewing as a visitor”.
- Added a branded SVG favicon (`apps/web/public/favicon.svg`), removing the
  `/favicon.ico` 404 on every route.

### Mocked-wallet transaction smoke test against the deployed contract

Because the VPS has no Varial extension, the extension message protocol was
mocked in Playwright (`window.freighter = true` plus
`FREIGHTER_EXTERNAL_MSG_RESPONSE` handlers). For the real transaction test, an
ephemeral keypair was generated in memory, funded by Friendbot, and used by
the mock wallet to sign the exact XDR built by the app:

| Step | Result | Transaction |
|---|---|---|
| Create a 1 XLM, 1-minute deal from `/create` | Success receipt “Deal #11 is ready to share”, copy/WhatsApp links, explorer link | `32cb1d63cd11ea00564ade90aa88c10b5777dce87d03cfa704829a38ca45e900` |
| Open `/deal/11` | Status `Open`, terms correct | — |
| Cancel deal as seller | Status `Cancelled`, success banner, no further actions | `6be45ab72c62e742a253a9f9ae29d938c92e8e2e653d2ac5c34b54aa1b41cfb0` |
| Open Details | Both on-chain tx hashes listed | — |

Deal 11 is a cancelled UI smoke-test deal with a throwaway seller. It is not in
`VITE_DEMO_DEAL_IDS` and does not affect seeded deals 6–10. Because its arbiter
is the demo arbiter, it can appear as `Cancelled` in the demo arbiter's
Arbitrating tab.

Wallet-rejection paths were also exercised with mocked signing (no transaction
was sent):

- Buyer on deal 10, **Fund this deal** → “You cancelled the wallet request.
  Nothing was sent.” (simulation succeeded, sign rejected).
- Demo arbiter on deal 9, **Pay seller** → “Yes, pay seller” → same rejection
  message; deal 9 remains `Disputed` and unresolved.
- Mocked Public network → banner “Your wallet is on PUBLIC. Switch it to
  Stellar Testnet to continue.” and action buttons disabled.

### Regression checks

- `pnpm --filter @escrowa/bindings typecheck`: PASS
- `pnpm --filter @escrowa/web lint`: PASS
- `pnpm --filter @escrowa/web typecheck`: PASS
- `pnpm --filter @escrowa/web test`: **10 files, 85 tests passing**
  (new: 4 wallet tests, 1 error-mapping test, 1 history-pagination test)
- `pnpm build`: PASS
- Live route audit at 360 px, 768 px, and 1440 px in light and dark themes:
  `/`, `/create`, `/deal/9`, `/deal/10`, `/dashboard`, `/demo`, `/help` — all
  return 200 SPA HTML, zero horizontal overflow, zero console/page errors, and
  the testnet banner is present on every route.

> Update 2026-12-23: independent rerun after demo polish commits passed 10 files, 85 tests. The 79-test figures below are the original Milestone 3 run.
