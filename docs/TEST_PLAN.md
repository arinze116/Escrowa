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

## Planned Milestone 2 integration tests

`scripts/e2e-testnet` (or a TypeScript script) will run against the deployed
testnet contract and print transaction hashes for:

1. Create → fund → ship → confirm (happy path)
2. Create → fund → dispute → arbiter resolves
3. Create → fund → buyer waits out ship window → refund
4. Create → fund → ship → seller waits out confirm window → claim

## Planned Milestone 3 frontend tests

- Unit tests for role/status → available-actions logic.
- Unit tests for contract error-code mapping.
- Unit tests for 7-decimal amount formatting and parsing.
- At least one end-to-end smoke test or scripted manual test plan covering
  desktop, tablet, and 360 px mobile layouts.

## Manual verification checklist (later milestones)

- [ ] Testnet banner and faucet/test-token help are visible.
- [ ] Every contract error code maps to a readable message.
- [ ] Wallet rejection, insufficient balance, missing trustline, and RPC failure
      are handled without a blank screen.
- [ ] Countdowns update and disabled actions explain why they are disabled.
- [ ] Contract balance is zero after every terminal flow on testnet.
