# Escrowa Scripts (Milestone 2)

This directory is reserved for testnet deployment, end-to-end testing, and
faucet/token helper scripts. No deployment scripts run in Milestone 1.

Planned scripts:

- `deploy-testnet` — deploy and initialize the contract on Stellar testnet
- `e2e-testnet` — run happy path and dispute flows and print transaction hashes
- `faucet` — fund demo accounts with testnet XLM and the documented test token

Scripts must never contain secret keys or seed phrases. Signing uses the
configured Stellar CLI identity or environment variables kept outside the repo.
