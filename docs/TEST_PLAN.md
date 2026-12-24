# Escrowa Test Plan

## Milestone 1 contract tests

All contract tests live in `contracts/escrow/src/test.rs` and use
`soroban-sdk` test utilities with a real Stellar Asset Contract for token
transfers. Run them with:

```bash
cargo test --all-targets
```

The suite contains 17 tests:

| # | Test | PRD 10.1 mapping | What it verifies |
|---|---|---|---|
| 1 | `test_init_succeeds_once_and_rejects_second_and_high_fee` | 1 | Init succeeds once; second call fails; `fee_bps > 500` fails; config fields stored |
| 2 | `test_create_deal_valid_and_rejects_invalid_inputs` | 2 | Valid creation; zero/negative amount, invalid windows, long title, party collisions, and overflow amount rejected; failed calls do not advance `next_id` or index |
| 3 | `test_fund_deal_moves_tokens_and_enforces_preassigned_buyer` | 3 | Tokens move into contract; preassigned buyer enforced; seller/arbiter cannot fund; double funding fails without changing balances |
| 4 | `test_happy_path_pays_seller_and_fee_and_clears_contract_balance` | 4 | Fund → ship → confirm pays seller minus fee, pays fee recipient, clears contract balance |
| 5 | `test_timeout_claim_fails_before_window_and_succeeds_after` | 5 | Claim fails at deadline, succeeds one second later, fee applied |
| 6 | `test_refund_unshipped_fails_before_window_succeeds_after_and_blocked_after_shipping` | 6 | Refund fails at ship deadline, succeeds after, returns full amount, blocked after shipping |
| 7 | `test_seller_cancel_and_open_cancel` | 7 | Open cancel sets `Cancelled`; funded seller cancel refunds full amount and sets `Refunded` |
| 8 | `test_dispute_rules_and_resolution_fee_rules` | 8 | Dispute only in `Shipped`; fails after confirm window; buyer/seller can open; outsider rejected; arbiter resolves both ways; fee only when seller wins |
| 9 | `test_authorization_every_mutating_function_rejects_missing_auth` | 9 | Every mutating entrypoint fails at the host auth layer when no auth is supplied, including `init` on a fresh environment |
| 10 | `test_wrong_caller_cannot_satisfy_role_auth` | 9 | An outsider's mocked auth cannot satisfy seller, buyer, or arbiter role checks |
| 11 | `test_terminal_states_are_immutable` | 10 | Every mutating function fails on `Released`, `Refunded`, `Resolved`, and `Cancelled` deals |
| 12 | `test_rounding_fee_floor_for_small_amounts` | 11 | Amount 1 with 100 bps fee yields 0 fee and 1 to seller; contract balance clears |
| 13 | `test_events_emitted_for_each_transition` | 12 | All eight required events are emitted with expected topics and payloads |
| 14 | `test_user_deal_index_updates_and_caps` | 13 | Seller and buyer indexes update; 200-entry cap returns `IndexFull` |
| 15 | `test_math_overflow_checked_for_fee_multiplication` | 7.5 | `fee_split(i128::MAX, 500)` returns `MathOverflow`; a safe large amount succeeds |
| 16 | `test_get_errors_for_missing_deal_and_config` | 7.7 | Missing deal returns `DealNotFound`; uninitialized config returns `NotInitialized` |
| 17 | `test_ttl_extended_on_storage_reads_and_writes` | 7.3 | Instance TTL, deal TTL, seller index TTL, and buyer index TTL are extended on writes and reads |

### Fault-injection evidence

The `system-design-red-tests` workflow records at least one RED run per
protected rule with a protecting line temporarily removed, followed by a GREEN
run after restoring it. The rules and test mapping are in `SYSTEM.md` and
`MODULES.md`.

## Milestone 2 testnet integration tests

`scripts/e2e-testnet.sh` runs against the deployed testnet contract and prints
the transaction hash for every step. The latest run passed **21/21 assertions**
and is recorded in `docs/evidence/E2E_TESTNET.md`.

```bash
bash scripts/e2e-testnet.sh
```

The four paths are:

1. Happy path: create → fund → ship → confirm (deal 2, `Released`). Asserts
   seller receives 99%, fee recipient receives 1%, buyer pays amount + fees,
   and the contract balance delta is 0.
2. Timeout claim: create → fund → ship → wait past the 60-second confirm
   window → `claim_after_timeout` (deal 3, `Released`). Asserts 99% / 1% payout
   and zero contract balance delta.
3. Refund: create → fund → wait past the 60-second ship window →
   `refund_unshipped` (deal 4, `Refunded`). Asserts full refund, zero fee, and
   zero contract balance delta.
4. Dispute: create → fund → ship → `open_dispute` → `resolve` by `e2e-arbiter`
   with `seller_wins = true` (deal 5, `Resolved`). Asserts 99% / 1% payout,
   arbiter pays only the transaction fee, and zero contract balance delta.

The script subtracts each source account's actual `fee_charged` (read with
`stellar tx fetch fee`) from expected XLM deltas. It exits non-zero on any
failed assertion or failed transaction. Because two paths wait out 60-second
windows, a full run takes about three minutes.

The native XLM Stellar Asset Contract is used as the demo token
(`CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC`), so no trustlines
are needed. `scripts/seed-demo.sh` creates the five demo deals recorded in
`docs/DEMO_SCRIPT.md`.

## Milestone 3 frontend unit tests

Run from the repository root:

```bash
pnpm --filter @escrowa/bindings typecheck
pnpm --filter @escrowa/bindings build
pnpm --filter @escrowa/web lint
pnpm --filter @escrowa/web typecheck
pnpm --filter @escrowa/web test
pnpm build
```

Result on 2026-12-23: **10 test files, 108 tests passing**; bindings compile
under TypeScript (`tsc --noEmit` and `tsc`), web lint/typecheck pass, and the
production build succeeds (`index` entry 432.95 kB minified, 128.93 kB gzip).

| File | Tests | What it verifies |
|---|---:|---|
| `src/lib/actions.test.ts` | 41 | Role derivation; the full **8 statuses × 4 roles = 32-case action matrix**; open-deal funding (assigned vs anyone); strict/inclusive timing boundaries; wrong-network gating; arbiter-only `Pay seller` / `Refund buyer` actions |
| `src/lib/errors.test.ts` | 8 | Every escrow error code 1–15 maps to a human-readable message; parsing RPC error shapes; token vs escrow error distinction; wallet rejection, missing/unresponsive wallet, Varial mobile guidance, WalletConnect errors, popup blocked, unsupported method, testnet guard, insufficient balance, trustline, network, and unknown errors; diagnostic-event contract identification (including token #10 vs escrow #10) |
| `src/lib/amounts.test.ts` | 5 | XLM ↔ stroops with exactly 7 decimals; invalid input and >7 decimals rejected; i128 overflow guard; no floating-point loss in formatting; floor fee rounding and payout split |
| `src/lib/countdown.test.ts` | 6 | Countdown and window formatting; strict claim/refund boundaries; inclusive dispute boundary; after/before deadline descriptions; deterministic dates |
| `src/lib/validation.test.ts` | 5 | Create-deal validation: title, amount, windows, addresses, optional buyer, party collisions, UTF-8 byte title limit |
| `src/lib/deal.test.ts` | 5 | Binding deal normalization; missing buyer; status parsing; status-aware timeline; safe deal-ID route parsing |
| `src/lib/transactions.test.ts` | 6 | Event labels; history merge/dedupe/sort; localStorage persistence; corrupt storage recovery; thrown-error mapping with token vs escrow source; RPC event pagination across the 10k-ledger query window |
| `src/lib/config.test.ts` | 3 | Required `VITE_*` values and demo ID parsing; missing/invalid variable reporting; optional `VITE_WALLETCONNECT_PROJECT_ID` treated as disabled when empty |
| `src/lib/share.test.ts` | 2 | Stable deal URLs and encoded WhatsApp share links |
| `src/lib/wallet.test.ts` | 27 | Address shortening; lazy kit initialisation on TESTNET; default modules plus HOT Wallet and Ledger; conditional WalletConnect module gated on `VITE_WALLETCONNECT_PROJECT_ID`; connect success and rejection; disconnect and stored state; wrong-network detection and unverified-network fallback; hard testnet passphrase guard before `signTransaction` and `signAuthEntry`; Varial in-app beacon and user-agent detection; in-app guidance state with alternate wallets; picker filtering in Varial mobile; wallet error mapping and retry path |

The full verbose test list and build output are recorded in
`docs/evidence/M3_WEB.md`.

## Manual test script (Milestone 3 web app)

These flows use the deployed testnet contract and any supported Stellar
wallet through Stellar Wallets Kit. Varial (formerly Freighter) desktop
extension is the primary manual path; Albedo (no install) and xBull are the
backup paths. Live wallet signing cannot be automated in the headless VPS
browser, so these steps are the acceptance script for a real browser.

### Setup

1. Build and serve the app locally with the public testnet values from
   `.env.example`:

   ```bash
   cp .env.example .env
   pnpm install --frozen-lockfile
   pnpm build
   pnpm --filter @escrowa/web preview
   ```

2. Install Varial (formerly Freighter) from <https://varialwallet.com/> or
   xBull, or use Albedo at <https://albedo.link/> with no install. Switch the
   wallet to **Stellar Testnet** (`Test SDF Network ; September 2015`).
3. Connect a testnet wallet and confirm the header shows the wallet name and
   shortened address. On `/help`, use **Fund with Friendbot** or open
   `https://friendbot.stellar.org/?addr=<your-address>`.
4. Prepare two browser profiles (or two wallets): seller and buyer. For
   disputes, use a third wallet or the demo arbiter for deal 17. Keep the
   picker open to verify **Switch wallet** and **Disconnect**.

### 1. Happy path: create → fund → ship → confirm

1. Seller connects on `/create` and enters title `UI happy path`, amount `1`
   (or `1.2345678` to exercise 7 decimals), keeps **Demo timing** on and picks
   `1 min` for both windows. Leave buyer blank and keep the default demo arbiter.
2. Submit, approve in Varial, and verify the success receipt shows a shareable
   `/deal/<id>` link, a working **Copy link** button, a WhatsApp share link, and
   an explorer link for the create transaction.
3. Open the link in the buyer profile. Verify the status badge is `Open`, the
   timeline is at `Created`, and the buyer sees only **Fund this deal** with a
   one-line explanation.
4. Fund the deal and approve. Verify the pending → success state, explorer link,
   and that the page refetches to `Funded` with the payment shown as held safely.
5. As seller, verify **Mark as shipped** and **Cancel and refund buyer** appear;
   as buyer, verify **Refund unshipped payment** is disabled with a countdown
   reason until the ship window passes.
6. Seller marks shipped. Verify status `Shipped`, live confirm countdown, and
   buyer actions **Confirm delivery** and **Open a dispute**.
7. Buyer confirms delivery. Verify status `Paid` (`Released`), the timeline is
   complete, and Details lists the tx hashes.
8. Verify balances: seller +99% of amount, fee recipient +1% (floor), contract
   balance unchanged. The existing `scripts/e2e-testnet.sh` asserts these exact
   deltas automatically.

### 2. Timeout claim

1. Create a 1-minute ship / 1-minute confirm deal, fund it, and mark it shipped.
2. Before the confirm window closes, verify **Claim after timeout** is disabled
   with `Available after <time>`.
3. Wait past the confirm window (countdown reaches `Closed`), refresh, and
   verify **Claim after timeout** is enabled for the seller and **Open a dispute**
   is disabled with the closed-window reason.
4. Claim, approve, and verify status `Paid` and the explorer tx.

### 3. Refund unshipped

1. Create a 1-minute ship-window deal and fund it.
2. As buyer, verify **Refund unshipped payment** is disabled with a countdown.
3. Wait past the ship window, refresh, and refund. Verify status `Refunded`, full
   amount returned, and no fee charged.
4. Verify the seller can no longer mark the deal shipped or cancel it.

### 4. Dispute and resolve

1. Create a 1-minute ship / 5-minute confirm deal with a second test wallet as
   arbiter (under **Advanced: arbiter**), fund it, and mark it shipped.
2. Buyer (or seller) opens a dispute. Verify status `Disputed`, both parties see
   no actions, and only the arbiter sees **Pay seller** and **Refund buyer**,
   each with a confirmation prompt.
3. Resolve once with **Pay seller** (verify 99% / 1% split and `Resolved`) and
   repeat with **Refund buyer** on another deal (verify full refund and no fee).
4. For the seeded deal 17, the owner resolves it from the real demo arbiter
   wallet (`GDWZ...BQOOZ`). Automated tests must not resolve deal 17.

### 5. Cancellations

1. Seller creates a deal and cancels before funding: **Cancel deal** →
   status `Cancelled`, no funds move.
2. Seller creates a deal, buyer funds it, then seller uses **Cancel and refund
   buyer** before shipping: status `Refunded`, full refund to buyer.

### 6. Wallet and network failure cases

1. **Picker:** click **Connect wallet** on a fresh profile. The dark Stellar
   Wallets Kit modal opens with 17 modules (Albedo, xBull, GHOSTSIG, HOT
   Wallet, Ledger, Varial, Fordefi, Rabet, LOBSTR, Hana, Klever, OneKey,
   Bitget, Cactus Link, D'CENT, Scopuly, MetaMask). It fits at 360 px and
   scrolls without overflowing the viewport.
2. **Wallet not installed:** choose a wallet that is not installed (for example
   Rabet) and verify a plain message with a retry path, not a hanging button.
3. **Wrong network:** switch a wallet that reports network (for example Varial
   or xBull) to Public. Verify the warning appears, actions are disabled with
   “Switch your wallet to Stellar Testnet to continue.”, and **Check network
   again** clears it after switching back. Wallets that cannot report network
   show an unverified-network note, and signing still sends only the testnet
   passphrase.
4. **Wallet rejection:** start a create or fund action and reject it in the
   wallet. Verify “You cancelled the wallet request. Nothing was sent.” and
   that deal state is unchanged.
5. **Popup blocked:** use Albedo or xBull with popups blocked for the site and
   verify the plain error explains how to allow popups and retry.
6. **Varial in-app browser:** open the site with a `FreighterMobile` user agent
   and `window.stellar = { provider: "freighter", platform: "mobile" }`. Click
   Connect and verify the guidance dialog opens, never says “not installed”,
   offers the available alternate wallets (Albedo, xBull, and others), clears
   the mobile dock, and links to `/help`.
7. **WalletConnect gating:** with `VITE_WALLETCONNECT_PROJECT_ID` empty, the
   picker has no WalletConnect row and Varial-mobile guidance says it is not
   enabled. With a public Reown project ID set, WalletConnect appears and
   Varial-mobile guidance offers a WalletConnect button.
8. **Sign guard:** unit tests verify `signTransaction` and `signAuthEntry`
   reject any passphrase other than `Test SDF Network ; September 2015`.
9. **Insufficient balance:** use a fresh unfunded testnet wallet and try to fund
   a deal. Verify the readable balance message and the Friendbot link.
10. **RPC/network failure:** block `soroban-testnet.stellar.org` or go offline
    and open a deal page. Verify an error state with **Try again** rather than a
    blank screen; restore connectivity and retry.
11. **Invalid route:** open `/deal/abc` and `/deal/0`; verify the friendly
    invalid link message. Open an unknown path; verify the 404 page.

### 7. Dashboard, demo, and help pages

1. `/dashboard`: connect the seller wallet and verify **Selling** lists deals
   created by it; connect the buyer wallet and verify **Buying** lists funded
   deals; connect an arbiter wallet and verify **Arbitrating** lists disputes
   assigned to it (scanned from `next_id`).
2. Verify tab keyboard navigation with Left/Right/Home/End and `aria-selected`.
3. `/demo`: verify deals 14–18 render with status badges and links; deal 18 is
   Open with “Anyone with the link”; deal 17 is Disputed.
4. `/help`: verify the supported wallet list and install links (Varial, xBull,
   Albedo, LOBSTR, Hana), the Varial-mobile explanation, Testnet instructions,
   the passphrase, Friendbot link with the connected address, role
   instructions, and the note that native XLM needs no trustline.

### 8. Responsive, dark-only, and accessibility checks

- [x] Headless Chromium screenshots at 360, 768, 1280, and 1440 px for landing,
  create, deal 10, deal 9, dashboard, demo, and help pages, plus the real
  wallet picker and simulated Varial in-app guidance at 360 and 1280 px (see
  `docs/design-references/screenshots/m7/`). The M6 logo candidate sheet is in
  `docs/design-references/screenshots/m6/`.
- [x] Dark-only theme checked on every route: `data-theme="dark"`,
  `color-scheme: dark`, `theme-color #040506`, and no theme toggle. The retired
  `escrowa-theme` localStorage value is cleared gracefully.
- [x] No top testnet banner strip appears. Testnet is stated in the nav
  `Testnet` badge, hero trust line, Help copy, footer, and deal notices.
- [x] First 360x800 mobile viewport shows only functional marks: 2 Cradle logo
  marks (nav and receipt), 1 wallet icon, 1 CTA arrow, and 5 dock icons. No
  shields, decorative icons, or circular icon containers.
- [x] Landing headline is balanced at 360, 768, 1280, and 1440 px; the receipt
  uses plain label/value rows and a horizontal progress line with no nested
  boxes.
- [x] Bottom-scrolled 360px check on every route shows 41px of clear space
  between the last footer line and the fixed mobile dock.
- [x] Primary copy uses “payment held safely” rather than “smart contract”.
- [x] Zero horizontal document overflow at 360 px, 768 px, and 1280 px on every
  route, with zero page/console errors during the M4 headless sweep
  (2026-12-23).
- [x] Mobile touch-target audit: standalone buttons, links, inputs, and dock
  items are at least 44 px high at 360 px. Inline links inside sentences follow
  the WCAG 2.5.8 inline-link exception.
- [x] Measured contrast: body secondary text (`#9c9c9d`) is 7.44:1 on the
  `#040506` canvas; `#6a6b6c` is used only for decorative `aria-hidden`
  separators. Full table in `design.md`.
- [ ] Keyboard-only walkthrough with the real browser extension (manual).
- [x] Live signing in Varial desktop extension on fresh practice deal 13
  (manual, owner, 2026-12-24): create, fund, ship, confirm, Released.
- [ ] Optional live signing in one other wallet (for example Albedo). Do not
  use deal 18 for this test; it stays fundable for judges.
- [ ] Varial-mobile signing after a Reown project ID is added to
  `VITE_WALLETCONNECT_PROJECT_ID` (manual, owner).
- [x] Vercel production deployment live at <https://escrowa-app.vercel.app>.

## Manual verification checklist

- [x] Testnet notice and faucet/test-token help are implemented and visible.
- [x] Every contract error code maps to a readable message (unit tested).
- [x] Wallet rejection, insufficient balance, missing trustline, and RPC failure
      are handled without a blank screen (unit tested; live rejection is manual).
- [x] Countdowns update and disabled actions explain why they are disabled.
- [x] Contract balance is zero after every terminal flow on testnet (M2 e2e).
- [ ] Live wallet signing in Varial plus one other wallet (manual, owner).
- [x] Hosted Vercel URL live at <https://escrowa-app.vercel.app>.
