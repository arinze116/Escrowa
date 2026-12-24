# Escrowa Scripts

Scripts for testing and seeding the deployed Escrowa contract on Stellar
testnet. They never contain secret keys or seed phrases; signing uses identities
in the local Stellar CLI key store (outside this repository).

## Scripts

| Script | Purpose |
|---|---|
| `scripts/e2e-testnet.sh` | Runs happy path, timeout claim, refund, and dispute flows against the deployed contract; asserts exact XLM deltas and zero contract-balance delta; prints every transaction hash; exits non-zero on any failure |
| `scripts/seed-demo.sh` | Creates five demo deals (Open, Funded, Shipped, Disputed, and an Open deal with no preassigned buyer) using `e2e-seller`, `e2e-buyer`, and the real demo arbiter address. `--only-anyone-open` creates only the no-buyer Open deal |
| `scripts/deploy-testnet.sh` | After a testnet reset: builds, uploads, deploys, initializes, verifies config, regenerates `packages/bindings/src/index.ts`, and prints the new IDs and tx hashes. Requires `--confirm` |

All scripts require `stellar` CLI `30.1.0` and `python3` (for JSON parsing).
`deploy-testnet.sh` also requires `pnpm`.

## Current testnet values

| Item | Value |
|---|---|
| Network | `testnet` |
| Contract ID | `CCL5QMMGNFGUQMS3GJYS6GT6ERQITWONU7OZYP3DLLXLLYJSNB3G4QYV` |
| WASM hash | `cd998d39db56a53ec7db2ba29672b415fd00a51184f0a7b884bab6c485fea2ce` |
| Native XLM SAC token ID | `CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC` |
| Deployer/admin public key | `GBVJ7ALBTLTXRKDA5DKJCF2SN4YDIXRBYXA353MQIAOQHEKAMOLMJOXL` |
| Fee recipient | `GB5ULVMCIHRKJZGZX7TK4QU5XKYBKHILDXTVXLMMGXJROAATEGCLCRHS` |
| Demo arbiter | `GDWZSBYWOE3SSKEDIBB2E37M6MKNTCDGCORD25VUA5ZFKPMZ3B6BQOOZ` |
| e2e seller public key | `GBQKFXBIP2WTOCYQUTXLUCZHLN7CRMAA2VDM3VILYTFVD4UBHQICTFIX` |
| e2e buyer public key | `GAMM3ZPKK2FNAYTFSE2OUB3JFKKYLZ56C2ZZBRYP63ME7UBLAZVFXDJW` |
| e2e arbiter public key | `GDOPBURXFQHM56AY3S5UF5REMLI3WQ46XITJIW7N2NCFSWULFFTTLWUE` |
| Seeded demo deal IDs | `14` (Open), `15` (Funded), `16` (Shipped), `17` (Disputed), `18` (Open, no preassigned buyer) |

## Run the e2e test

```bash
bash scripts/e2e-testnet.sh
```

The script runs four paths (each deal is 10 XLM):

1. Happy path: create → fund → ship → confirm
2. Timeout claim: create → fund → ship → wait 70s → `claim_after_timeout`
3. Refund: create → fund → wait 70s → `refund_unshipped`
4. Dispute: create → fund → ship → `open_dispute` → `resolve` by `e2e-arbiter`

It prints transaction hashes and explorer links, then asserts exact XLM balance
changes. Source-account transaction fees are fetched with
`stellar tx fetch fee` and subtracted from expected deltas. A full run takes
about three minutes because two paths wait out 60-second windows.

Environment overrides (all optional):

- `ESCROW_CONTRACT_ID`, `ESCROW_TOKEN_CONTRACT_ID`, `STELLAR_NETWORK`
- `E2E_SELLER_KEY`, `E2E_BUYER_KEY`, `E2E_ARBITER_KEY` (CLI key names)
- `READ_SOURCE_ACCOUNT` (identity used for read-only `--send=no` calls; default `escrowa-deployer`)
- `E2E_AMOUNT_STROOPS` (default `100000000` = 10 XLM), `FEE_BPS` (default `100`), `FEE_RECIPIENT_ADDRESS`
- `E2E_WINDOW_SECS` (default `60`), `E2E_WAIT_SECS` (default `70`; must exceed the window)

## Seed demo deals

```bash
bash scripts/seed-demo.sh
```

Creates five 5 XLM deals with 30-day windows using the real demo arbiter
address (`GDWZSBYWOE3SSKEDIBB2E37M6MKNTCDGCORD25VUA5ZFKPMZ3B6BQOOZ`) as arbiter,
`e2e-seller` as seller, and `e2e-buyer` as buyer. It prints deal IDs and
transaction hashes. Re-running creates a fresh set of deals; update
`docs/DEMO_SCRIPT.md` with the new IDs.

The fifth deal is titled `Demo Open - anyone can fund` and has no preassigned
buyer, so a judge can fund it from any testnet wallet. To add only that deal
without creating a fresh set of the other four:

```bash
bash scripts/seed-demo.sh --only-anyone-open
```

This selective mode was used to create deal `10` on the live testnet contract. The current demo set 14 to 18 was reseeded with `--all` on 2026-12-24 after deal 10 was funded in the owner's manual Varial test.

Overrides: `DEMO_ARBITER_ADDRESS`, `DEMO_AMOUNT_STROOPS` (default `50000000` =
5 XLM), `DEMO_SHIP_WINDOW_SECS`, `DEMO_CONFIRM_WINDOW_SECS` (default 30 days),
`E2E_SELLER_KEY`, `E2E_BUYER_KEY`, `ESCROW_CONTRACT_ID`,
`ESCROW_TOKEN_CONTRACT_ID`.

## Rerun everything from scratch

Stellar testnet can be reset. A reset removes deployed contracts and funded
accounts; the old contract ID and WASM hash stop working. Follow these steps to
redeploy and re-test.

### 0. Check disk space

`stellar contract build` and Cargo need roughly 2 GB of cache. Check free space
before building; if it is below 3 GB, run `cargo clean` first.

```bash
df -h /home/ubuntu/Escrowa
```

### 1. Create or fund CLI identities

The deployer key is `escrowa-deployer`; the e2e keys are `e2e-seller`,
`e2e-buyer`, and `e2e-arbiter`. If a key does not exist, generate and fund it
with Friendbot (the CLI stores the secret outside the repo):

```bash
stellar keys generate escrowa-deployer --network testnet --fund
stellar keys generate e2e-seller --network testnet --fund
stellar keys generate e2e-buyer --network testnet --fund
stellar keys generate e2e-arbiter --network testnet --fund
```

To fund an identity on testnet with Friendbot:

```bash
stellar keys fund <name> --network testnet
```

Friendbot normally funds new accounts. If an existing account cannot be
topped up, generate a fresh identity or use a testnet faucet.

Verify public keys only (never print secrets):

```bash
for key in escrowa-deployer e2e-seller e2e-buyer e2e-arbiter; do
  printf '%s: ' "$key"; stellar keys public-key "$key"
done
```

### 2. Build the WASM

```bash
stellar contract build --manifest-path Cargo.toml --locked
sha256sum target/wasm32v1-none/release/escrowa_escrow.wasm
```

The build output is `target/wasm32v1-none/release/escrowa_escrow.wasm`.

### 3. Upload, deploy, and initialize

The one-command path (requires `--confirm` because it deploys a new contract
and overwrites `packages/bindings/src/index.ts`):

```bash
bash scripts/deploy-testnet.sh --confirm
```

The script builds the WASM, uploads it, deploys, initializes with the admin and
100 bps fee recipient, verifies `get_config`, regenerates
`packages/bindings/src/index.ts`, and prints the new contract ID, WASM hash,
token ID, and transaction hashes. The equivalent manual steps are:

```bash
# 1) Upload the WASM; prints the WASM hash.
stellar contract upload \
  --wasm target/wasm32v1-none/release/escrowa_escrow.wasm \
  --source-account escrowa-deployer \
  --network testnet \
  --optimize=false

# 2) Deploy using the printed WASM hash; prints the new contract ID.
stellar contract deploy \
  --wasm-hash <WASM_HASH> \
  --source-account escrowa-deployer \
  --network testnet

# 3) Initialize once: admin, 100 bps fee, fee recipient.
stellar contract invoke \
  --id <CONTRACT_ID> \
  --source-account escrowa-deployer \
  --network testnet \
  -- init \
  --admin GBVJ7ALBTLTXRKDA5DKJCF2SN4YDIXRBYXA353MQIAOQHEKAMOLMJOXL \
  --fee_bps 100 \
  --fee_recipient GB5ULVMCIHRKJZGZX7TK4QU5XKYBKHILDXTVXLMMGXJROAATEGCLCRHS

# 4) Verify config and on-chain WASM hash.
stellar contract invoke --id <CONTRACT_ID> --source-account escrowa-deployer \
  --network testnet --send=no -- get_config
stellar contract info hash --contract-id <CONTRACT_ID> --network testnet
```

Note: the first `init` on a fresh contract extends instance TTL and cost about
234 XLM on testnet in the Milestone 2 deployment (measured fee:
`2,342,487,140` stroops). Friendbot funds a new account with 10,000 XLM, so the
deployer has ample balance for upload, deploy, and init.

### 4. Resolve the native XLM token ID

```bash
stellar contract id asset --asset native --network testnet
# -> CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC
```

No trustlines are needed because this is Stellar's native XLM asset contract.

### 5. Regenerate TypeScript bindings

```bash
stellar contract bindings typescript \
  --contract-id <CONTRACT_ID> \
  --network testnet \
  --output-dir packages/bindings \
  --overwrite
```

The CLI prints a deprecation warning in 30.1.0 but generates the package. Do
not commit `node_modules` or `dist`.

### 6. Update recorded values

Replace the old contract ID, WASM hash, token ID, and transaction hashes in:

- `.env.example` (`ESCROW_CONTRACT_ID`, `ESCROW_TOKEN_CONTRACT_ID`, `VITE_*`)
- `README.md`
- `docs/ARCHITECTURE.md`
- `docs/DEMO_SCRIPT.md`
- `scripts/README.md` (this table)

### 7. Run the e2e and seed demo deals

```bash
bash scripts/e2e-testnet.sh
bash scripts/seed-demo.sh
```

Record the new e2e output in `docs/evidence/E2E_TESTNET.md` and the new demo
deal IDs in `docs/DEMO_SCRIPT.md`.

### 8. Build the web app

Copy `.env.example` to `.env` at the repository root (never commit it) and fill
in the new public `VITE_*` values. Then:

```bash
pnpm install --frozen-lockfile
pnpm build
pnpm --filter @escrowa/web exec vite preview
```

For Vercel, set the project root to `apps/web`; `apps/web/vercel.json` runs
`pnpm install --filter @escrowa/web...` and `pnpm --filter @escrowa/web build`.
Add the same `VITE_*` variables in the Vercel project settings.

## Notes and gotchas

- `stellar contract invoke` requires `--source-account` even for read-only
  calls. Use `--send=no` for reads; the scripts use `escrowa-deployer` for them.
- `Option<Address>` arguments such as `create_deal --buyer` need JSON quoting:
  `--buyer "\"G...\""`. Omitting `--buyer` is valid and leaves the buyer open.
- `deploy-testnet.sh` intentionally refuses to run without `--confirm` so it
  cannot replace the live contract or bindings by accident.
- `stellar contract bindings typescript` is marked deprecated in CLI 30.1.0 in
  favour of the JavaScript SDK CLI, but it still generates the client used by
  `packages/bindings`. The deploy script copies only `src/index.ts`, preserving
  the workspace package metadata.
- `stellar contract invoke` prints `Signing transaction: <hash>` to stderr; the
  scripts capture it and print explorer links.
- `stellar` may warn about `settings.dotenv_parent_resolution`; it is harmless
  and does not affect the scripts.
- Testnet can be reset without notice. If RPC calls start failing or accounts
  disappear, redeploy from step 3 and update the IDs.
- Never print, paste, or commit `stellar keys secret <name>`, seed phrases, or
  `.env` files. Only `G...` public addresses and `C...` contract IDs belong in
  the repository.
