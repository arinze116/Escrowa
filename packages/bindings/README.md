# Escrowa TypeScript bindings

Generated TypeScript/JavaScript client for the Escrowa Soroban contract on
Stellar testnet.

- Contract ID: `CCL5QMMGNFGUQMS3GJYS6GT6ERQITWONU7OZYP3DLLXLLYJSNB3G4QYV`
- Network: Stellar testnet (`Test SDF Network ; September 2015`)
- Generated with Stellar CLI `30.1.0`:

```bash
stellar contract bindings typescript \
  --contract-id CCL5QMMGNFGUQMS3GJYS6GT6ERQITWONU7OZYP3DLLXLLYJSNB3G4QYV \
  --network testnet \
  --output-dir packages/bindings \
  --overwrite
```

The generated `src/index.ts` exports `Client`, `networks`, the contract types
(`Deal`, `Config`, `Status`, `EscrowError`), and every contract method. The
`networks.testnet` constant contains the testnet passphrase and contract ID.

## Usage

```ts
import { Client, networks } from "@escrowa/bindings";

const client = new Client({
  ...networks.testnet,
  rpcUrl: "https://soroban-testnet.stellar.org",
});

const config = await client.get_config();
```

This package is not published to npm. The web app (Milestone 3) consumes it as
a workspace package. Regenerate it after any redeployment and update the
contract ID in `networks` (the generator does this automatically).

## Build

```bash
pnpm install
pnpm build
```

The generated package depends on `@stellar/stellar-sdk` and `buffer`; no
`node_modules` or build output is committed.
