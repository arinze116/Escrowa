#!/usr/bin/env bash
# Redeploy Escrowa to Stellar testnet after a testnet reset (or for a fresh deployment).
#
# This script:
#   1. builds the contract WASM
#   2. uploads the WASM and deploys a new contract
#   3. initializes it with admin, 100 bps fee, and fee recipient
#   4. verifies get_config
#   5. regenerates packages/bindings/src/index.ts for the new contract ID
#
# Safety: it deploys a NEW contract and overwrites the generated bindings client.
# It refuses to run unless you pass --confirm. It never reads or prints secret keys.
#
# Usage:
#   bash scripts/deploy-testnet.sh --confirm
#
# Optional environment overrides:
#   STELLAR_NETWORK (testnet), DEPLOYER_KEY (escrowa-deployer),
#   FEE_RECIPIENT_ADDRESS, FEE_BPS (100), ARBITER_ADDRESS,
#   STELLAR_RPC_URL, STELLAR_EXPLORER_BASE, WASM_PATH
set -euo pipefail

if [[ "${1:-}" != "--confirm" ]]; then
  cat >&2 <<'MSG'
This script deploys a NEW Escrowa contract to Stellar testnet, initializes it,
and overwrites packages/bindings/src/index.ts with bindings for the new contract.
Run it only after a testnet reset or when you intentionally want a new deployment.

Re-run with: bash scripts/deploy-testnet.sh --confirm
MSG
  exit 1
fi

NETWORK="${STELLAR_NETWORK:-testnet}"
RPC_URL="${STELLAR_RPC_URL:-https://soroban-testnet.stellar.org}"
DEPLOYER_KEY="${DEPLOYER_KEY:-escrowa-deployer}"
FEE_RECIPIENT="${FEE_RECIPIENT_ADDRESS:-GB5ULVMCIHRKJZGZX7TK4QU5XKYBKHILDXTVXLMMGXJROAATEGCLCRHS}"
FEE_BPS="${FEE_BPS:-100}"
ARBITER="${ARBITER_ADDRESS:-GDWZSBYWOE3SSKEDIBB2E37M6MKNTCDGCORD25VUA5ZFKPMZ3B6BQOOZ}"
EXPLORER_BASE="${STELLAR_EXPLORER_BASE:-https://stellar.expert/explorer/testnet}"

die() {
  echo "ERROR: $*" >&2
  exit 1
}

command -v stellar >/dev/null 2>&1 || die "stellar CLI is required"
command -v python3 >/dev/null 2>&1 || die "python3 is required"
command -v pnpm >/dev/null 2>&1 || die "pnpm is required"

ADMIN="$(stellar keys public-key "$DEPLOYER_KEY" 2>/dev/null)" || die "cannot read public key for CLI identity '$DEPLOYER_KEY'"
[[ "$ADMIN" =~ ^G[A-Z2-7]{55}$ ]] || die "unexpected admin public key for '$DEPLOYER_KEY'"
[[ "$FEE_RECIPIENT" =~ ^G[A-Z2-7]{55}$ ]] || die "invalid fee recipient address"
[[ "$ARBITER" =~ ^G[A-Z2-7]{55}$ ]] || die "invalid arbiter address"
[[ "$FEE_BPS" =~ ^[0-9]+$ ]] || die "FEE_BPS must be a whole number"

FREE_KB="$(df -Pk . | awk 'NR==2 {print $4}')"
if [[ "$FREE_KB" -lt 3145728 ]]; then
  echo "WARNING: free disk space is below 3 GB. Run 'cargo clean' if the build fails." >&2
fi

TMP_DIR="$(mktemp -d)"
trap 'rm -rf "$TMP_DIR"' EXIT

extract_tx_hash() {
  grep -oE 'Signing transaction: [0-9a-f]{64}' "$1" 2>/dev/null | awk '{print $3}' | tail -n 1 || true
}

echo "Escrowa testnet redeploy"
echo "network:        $NETWORK"
echo "rpc:            $RPC_URL"
echo "admin:          $ADMIN ($DEPLOYER_KEY)"
echo "fee recipient:  $FEE_RECIPIENT"
echo "fee:            $FEE_BPS bps"
echo "demo arbiter:   $ARBITER"
echo

echo "=== 1/5 Building contract WASM ==="
stellar contract build --manifest-path Cargo.toml --locked >"$TMP_DIR/build.out" 2>"$TMP_DIR/build.err" || {
  cat "$TMP_DIR/build.err" >&2
  die "stellar contract build failed"
}

WASM_PATH="${WASM_PATH:-target/wasm32v1-none/release/escrowa_escrow.wasm}"
if [[ ! -f "$WASM_PATH" ]]; then
  WASM_PATH="$(find target/wasm32v1-none/release -maxdepth 1 -name '*.wasm' -print -quit 2>/dev/null || true)"
fi
[[ -n "$WASM_PATH" && -f "$WASM_PATH" ]] || die "could not find built WASM under target/wasm32v1-none/release"
LOCAL_SHA="$(sha256sum "$WASM_PATH" | awk '{print $1}')"
echo "WASM: $WASM_PATH"
echo "Local sha256: $LOCAL_SHA"
echo

echo "=== 2/5 Uploading WASM ==="
stellar contract upload \
  --wasm "$WASM_PATH" \
  --source-account "$DEPLOYER_KEY" \
  --network "$NETWORK" \
  --optimize=false >"$TMP_DIR/upload.out" 2>"$TMP_DIR/upload.err" || {
  cat "$TMP_DIR/upload.err" >&2
  die "WASM upload failed"
}
WASM_HASH="$(grep -oE '[0-9a-f]{64}' "$TMP_DIR/upload.out" | tail -n 1 || true)"
[[ -n "$WASM_HASH" ]] || die "could not parse WASM hash from upload output: $(cat "$TMP_DIR/upload.out")"
TX_UPLOAD="$(extract_tx_hash "$TMP_DIR/upload.err")"
echo "WASM hash: $WASM_HASH"
[[ -n "$TX_UPLOAD" ]] && echo "Upload tx: $TX_UPLOAD"
echo

echo "=== 3/5 Deploying contract ==="
stellar contract deploy \
  --wasm-hash "$WASM_HASH" \
  --source-account "$DEPLOYER_KEY" \
  --network "$NETWORK" >"$TMP_DIR/deploy.out" 2>"$TMP_DIR/deploy.err" || {
  cat "$TMP_DIR/deploy.err" >&2
  die "contract deploy failed"
}
CONTRACT_ID="$(grep -oE 'C[A-Z2-7]{55}' "$TMP_DIR/deploy.out" | tail -n 1 || true)"
[[ -n "$CONTRACT_ID" ]] || die "could not parse contract ID from deploy output: $(cat "$TMP_DIR/deploy.out")"
TX_DEPLOY="$(extract_tx_hash "$TMP_DIR/deploy.err")"
echo "Contract ID: $CONTRACT_ID"
[[ -n "$TX_DEPLOY" ]] && echo "Deploy tx: $TX_DEPLOY"
echo

echo "=== 4/5 Initializing contract ==="
stellar contract invoke \
  --id "$CONTRACT_ID" \
  --source-account "$DEPLOYER_KEY" \
  --network "$NETWORK" \
  -- init \
  --admin "$ADMIN" \
  --fee_bps "$FEE_BPS" \
  --fee_recipient "$FEE_RECIPIENT" >"$TMP_DIR/init.out" 2>"$TMP_DIR/init.err" || {
  cat "$TMP_DIR/init.err" >&2
  die "contract init failed"
}
TX_INIT="$(extract_tx_hash "$TMP_DIR/init.err")"
[[ -n "$TX_INIT" ]] && echo "Init tx: $TX_INIT"

stellar contract invoke \
  --id "$CONTRACT_ID" \
  --source-account "$DEPLOYER_KEY" \
  --network "$NETWORK" \
  --send=no \
  -- get_config >"$TMP_DIR/config.out" 2>"$TMP_DIR/config.err" || {
  cat "$TMP_DIR/config.err" >&2
  die "could not verify get_config"
}
python3 - "$TMP_DIR/config.out" "$ADMIN" "$FEE_RECIPIENT" "$FEE_BPS" <<'PY'
import json
import sys

path, admin, recipient, fee_bps = sys.argv[1:5]
text = open(path, encoding="utf-8").read().strip()
config = json.loads(text.splitlines()[-1])
assert config["admin"] == admin, f"admin mismatch: {config['admin']}"
assert config["fee_recipient"] == recipient, f"fee recipient mismatch: {config['fee_recipient']}"
assert int(config["fee_bps"]) == int(fee_bps), f"fee mismatch: {config['fee_bps']}"
print(f"Verified config: next_id={config['next_id']}, fee_bps={config['fee_bps']}")
PY
echo

echo "=== 5/5 Regenerating TypeScript bindings ==="
TMP_BINDINGS="$TMP_DIR/bindings"
stellar contract bindings typescript \
  --contract-id "$CONTRACT_ID" \
  --network "$NETWORK" \
  --output-dir "$TMP_BINDINGS" \
  --overwrite >"$TMP_DIR/bindings.out" 2>"$TMP_DIR/bindings.err" || {
  cat "$TMP_DIR/bindings.err" >&2
  die "bindings generation failed"
}
[[ -f "$TMP_BINDINGS/src/index.ts" ]] || die "bindings output missing src/index.ts"
cp "$TMP_BINDINGS/src/index.ts" packages/bindings/src/index.ts
echo "Updated packages/bindings/src/index.ts"
echo

TOKEN_ID="$(stellar contract id asset --asset native --network "$NETWORK" 2>/dev/null | grep -oE 'C[A-Z2-7]{55}' | tail -n 1 || true)"

echo "=== Redeploy complete ==="
echo "contract_id:  $CONTRACT_ID"
echo "wasm_hash:    $WASM_HASH"
echo "token_id:     ${TOKEN_ID:-unknown}"
[[ -n "$TX_UPLOAD" ]] && echo "upload_tx:    $TX_UPLOAD"
[[ -n "$TX_DEPLOY" ]] && echo "deploy_tx:    $TX_DEPLOY"
[[ -n "$TX_INIT" ]] && echo "init_tx:      $TX_INIT"
echo
echo "Next steps:"
echo "  1. Update .env.example, README.md, docs/ARCHITECTURE.md, docs/DEMO_SCRIPT.md and scripts/README.md"
echo "     with the new contract ID, WASM hash, token ID, and transaction hashes."
echo "  2. Update VITE_ESCROW_CONTRACT_ID and VITE_TOKEN_CONTRACT_ID wherever the web app is hosted."
echo "  3. Run: pnpm --filter @escrowa/bindings build && pnpm --filter @escrowa/web typecheck"
echo "  4. Seed demo deals: bash scripts/seed-demo.sh"
echo "  5. Explorer: $EXPLORER_BASE/contract/$CONTRACT_ID"
