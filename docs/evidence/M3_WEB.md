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
- **Vercel hosting.** Left to the owner per Milestone 3 instructions; the
  Vercel configuration and required `VITE_*` variables are documented.

## Disk

Free space on `/` at the end of Milestone 3: 7.2 GB (97% used). `cargo clean`
was run before web work; `node_modules` (290 MB) and `apps/web/dist` (1.5 MB)
are gitignored.
