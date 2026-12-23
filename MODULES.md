# MODULES.md — module contracts

## escrow-contract

- **Owns:** instance `Config`; persistent `Deal(id)` and `UserDeals(address)`;
  token balances held at the contract address.
- **Promises:** every mutating function authenticates the correct role
  (R-AUTH-1); only valid state transitions succeed and terminal states are
  immutable (R-STATE-1); payouts and refunds follow fee rules and clear the
  contract balance (R-FUNDS-1); arithmetic is checked (R-ARITH-1); deadlines use
  strict boundaries (R-TIME-1); TTLs are extended and the index is capped
  (R-TTL-1); errors roll back partial changes (R-ROLLBACK-1).
- **Depends on:** a SEP-41 token contract (`transfer`), Soroban host
  authorization (`require_auth`), and the ledger timestamp.
- **Fails how:** validation errors return `EscrowError` and roll back the
  invocation; an unauthorized call aborts at the host auth layer; a token
  transfer failure aborts the invocation and rolls back the status update.
- **Hard part:** payout arithmetic and state-transition authorization; ensuring
  no terminal deal can retain funds or be settled twice.
- **Red tests:**
  - `test_wrong_caller_cannot_satisfy_role_auth` → R-AUTH-1
  - `test_authorization_every_mutating_function_rejects_missing_auth` → R-AUTH-1
  - `test_terminal_states_are_immutable` → R-STATE-1
  - `test_happy_path_pays_seller_and_fee_and_clears_contract_balance` → R-FUNDS-1
  - `test_rounding_fee_floor_for_small_amounts` → R-FUNDS-1
  - `test_create_deal_valid_and_rejects_invalid_inputs` → R-ARITH-1, R-ROLLBACK-1
  - `test_math_overflow_checked_for_fee_multiplication` → R-ARITH-1
  - `test_timeout_claim_fails_before_window_and_succeeds_after` → R-TIME-1
  - `test_refund_unshipped_fails_before_window_succeeds_after_and_blocked_after_shipping` → R-TIME-1
  - `test_user_deal_index_updates_and_caps` → R-TTL-1
  - `test_ttl_extended_on_storage_reads_and_writes` → R-TTL-1

## web-app (Milestone 4, implemented)

- **Owns:** no persistent backend data; browser state, selected wallet id and
  public address, and per-deal tx history in localStorage. On-chain deal state
  remains the source of truth. No secrets are stored.
- **Promises:** reads contract state through Soroban RPC and `@escrowa/bindings`;
  writes through any supported Stellar wallet via the lazy-loaded Stellar
  Wallets Kit adapter; shows only actions valid for the viewer's role and deal
  status, with a reason when disabled; maps every escrow error code (1–15) and
  relevant token errors to readable messages; handles wallet rejection, wallet
  not installed, popup blocked, unsupported method, insufficient balance,
  missing trustline, WalletConnect startup errors, and network failures; never
  signs a non-testnet passphrase; detects the Varial mobile in-app browser and
  shows guidance instead of "not installed"; is dark-only with no top testnet
  banner and works at 360 px width.
- **Depends on:** Soroban RPC, `@stellar/stellar-sdk` 17.5.0,
  `@creit.tech/stellar-wallets-kit` 2.8.0 (17 modules; WalletConnect gated on
  `VITE_WALLETCONNECT_PROJECT_ID`), and the generated TypeScript bindings in
  `packages/bindings/`.
- **Fails how:** RPC failure shows a retryable error state; wallet rejection
  leaves state unchanged; insufficient balance explains the fix and links to
  Friendbot; invalid config shows a configuration error screen; invalid deal
  links show a friendly message; Varial mobile opens guidance with working
  alternate wallets.
- **Hard part:** role/status → available-actions logic, 7-decimal XLM/stroops
  conversion, distinguishing escrow vs token errors when codes overlap, and
  normalizing wallet/network behavior across 17 kit modules.
- **Red tests (Vitest, 10 files / 108 tests):**
  - `src/lib/actions.test.ts` (41) — role derivation, 8 statuses × 4 roles
    matrix, funding rules, timing boundaries, wrong-network gating, arbiter
    resolution
  - `src/lib/errors.test.ts` (8) — escrow codes 1–15, token vs escrow errors,
    wallet/popup/Varial-mobile/WalletConnect/guard/balance/trustline/network
    mapping, diagnostic-event identification
  - `src/lib/amounts.test.ts` (5) — 7-decimal parsing/formatting, overflow, fee
    floor
  - `src/lib/countdown.test.ts` (6) — countdown formatting and strict/inclusive
    deadline boundaries
  - `src/lib/validation.test.ts` (5), `src/lib/deal.test.ts` (5),
    `src/lib/transactions.test.ts` (6), `src/lib/config.test.ts` (3),
    `src/lib/share.test.ts` (2), `src/lib/wallet.test.ts` (27: kit init,
    modules, connect/reject/disconnect, wrong network, testnet sign guard,
    Varial in-app detection and guidance, WalletConnect env gating)

## bindings (Milestone 2, generated)

- **Owns:** the generated TypeScript client in `packages/bindings/` for the
  deployed testnet contract.
- **Promises:** exports `Client`, `networks.testnet`, contract types, and every
  contract method; contains no secrets and no committed `node_modules` or
  `dist`; compiles under TypeScript (`tsc --noEmit` and `tsc` verified in
  Milestone 3).
- **Depends on:** `@stellar/stellar-sdk` and the deployed contract ID.
- **Fails how:** regeneration is required after a redeploy or contract ID
  change; stale bindings point at the old contract.
