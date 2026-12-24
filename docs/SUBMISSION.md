# Escrowa — DoraHacks BUIDL submission pack

Stellar Hacks: Full Orbit. Deadline 2026-12-29 20:00 UTC. Target submit 2026-12-28.
Status 2026-12-24: product live on testnet, seeded demo deals reseeded as 14 to 18 after deal 10 was funded in the owner's manual Varial test, demo video recorded, approved by the owner and committed at docs/demo/escrowa-demo.mp4. Public repo switch and DoraHacks submission still pending owner approval.

## One-liner

Escrowa. Pay when it lands. Payment protection for deals closed in DMs: funds stay locked on Stellar until the buyer confirms delivery.

## Description (paste-ready)

The sale already happened in the DM. Price agreed, delivery discussed, seller waiting. One question remains: who moves first?

Today the buyer transfers and hopes the parcel comes. Or the seller ships and hopes the money comes. Whoever moves first carries all the risk, so honest sellers lose sales and buyers learn to fear paying strangers. In Nigeria and across Africa, where a large share of retail closes in Instagram, WhatsApp and TikTok DMs, that first move is where the deal dies.

Escrowa removes the first move. A seller creates a payment link for an item. The buyer opens the link, connects a Stellar wallet, and locks the payment in a Soroban escrow contract, not with the seller and not with the arbiter. The seller ships against committed money. The buyer confirms delivery from their own wallet and the contract releases payment to the seller minus a 1% platform fee. No delivery code to share or lose. If the seller never ships, the buyer reclaims a full refund after the ship window. If the buyer goes silent after shipping, the seller claims after the confirm window. If either side disagrees, a designated arbiter decides, and the contract still moves the funds. The arbiter never touches the money. Pay when it lands.

There is no custom backend and no custodial wallet. The mobile-first web app reads deal state directly from Soroban RPC and writes through the user's Stellar wallet using Stellar Wallets Kit. The picker supports 17 wallet modules, including Varial (formerly Freighter), xBull, Albedo, LOBSTR, Hana, Rabet, HOT Wallet, and Ledger. Deal pages show terms, status timeline, live countdowns, and only the actions valid for the connected role, in plain language with technical details one tap away.

Built during the Full Orbit window: a Rust Soroban contract with 17 unit tests covering authorization rejection, terminal-state immutability, fee rounding, events and TTL; a four-path testnet end-to-end suite (happy, timeout, refund, dispute) passing 21/21 assertions with recorded transaction hashes; generated TypeScript bindings; and a React web app with 108 unit tests. CI runs contract format, clippy, tests and WASM build plus web lint, typecheck, tests and production build on every push.

Testnet only. Known limits are stated plainly: the arbiter is a trusted party per deal, arbitrary SEP-41 tokens carry token-contract risk (the demo uses native XLM), and the arbitrating dashboard scans deals client-side at testnet scale. WalletConnect is implemented but disabled because this deployment has no public Reown project ID, so connecting inside the Varial mobile app is blocked on that project ID; desktop browsers and the other 17 wallet modules work without it. Trezor is omitted because it needs app metadata. Future work: WalletConnect once the project ID is configured, Trezor, reputation, arbiter marketplace and multi-sig arbitration, milestone payments, local on/off-ramps, and mainnet.

## Links

- Live demo: https://escrowa-app.vercel.app
- Demo deals: https://escrowa-app.vercel.app/demo (deals 14 Open, 15 Funded, 16 Shipped, 17 Disputed, 18 Open anyone can fund)
- GitHub repository: https://github.com/arinze116/Escrowa (private until owner approval)
- GitHub homepage: https://escrowa-app.vercel.app
- Contract (Stellar testnet): CCL5QMMGNFGUQMS3GJYS6GT6ERQITWONU7OZYP3DLLXLLYJSNB3G4QYV
- Explorer: https://stellar.expert/explorer/testnet/contract/CCL5QMMGNFGUQMS3GJYS6GT6ERQITWONU7OZYP3DLLXLLYJSNB3G4QYV
- Demo token: native XLM SAC CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC
- Wallet support: Stellar Wallets Kit 2.8.0; 17 modules shipped; WalletConnect and Varial mobile gated on `VITE_WALLETCONNECT_PROJECT_ID` (currently unset)
- Demo video: https://github.com/arinze116/Escrowa/blob/main/docs/demo/escrowa-demo.mp4 (2 minutes 16 seconds, in this repo at docs/demo/escrowa-demo.mp4, captions at docs/demo/captions.srt, thumbnail at docs/demo/escrowa-thumbnail.jpg). Fresh deal 20 full journey in Varial on testnet, arbiter role explained, deal 18 left open for judges

## Sample transactions

| Flow | Transaction |
|---|---|
| Happy path confirm | a927ac8eb7eee479ef94b1149eccbd5b9301600afae5d3c2ec29f820e00cf0e6 |
| Timeout claim | b3647ba17b376181fa809e73c13ff038b1508855f774f171572faf0bf28c76bb |
| Refund unshipped | 1c2094ac3191d33ab8c5ddfd2e5bd3408a13e4c07e20e723fc871009afd4bd68 |
| Dispute opened (deal 17, live) | 0fe33058b145bb8d4c4d563655ab63f850a9ca8bfdd71fdc12bbb40b4f1901fd |
| Dispute resolved (e2e deal 5) | 5f0a6bfdd5e93e7881a0ed85134e02ef09f97b261b5bb336fef8bde91bf139c8 |
| Contract deploy | 9444e8d5839e90ea75e835cfba23d904175c1cddc57dc64ea7fbb6629a7f05ef |

## Tech stack

Rust, soroban-sdk 30.1.0 pinned, Stellar CLI 30.1.0, wasm32v1-none; React 19, Vite 8, TypeScript 5.9, Tailwind CSS 4; @stellar/stellar-sdk 17.5.0, @creit.tech/stellar-wallets-kit 2.8.0; generated TypeScript bindings; Vercel hosting; GitHub Actions CI.

## Screenshots to upload

- docs/design-references/screenshots/m7/landing-1280.png
- docs/design-references/screenshots/m7/demo-1280.png
- docs/design-references/screenshots/m7/demo-360.png (mobile)
- docs/demo/escrowa-thumbnail.jpg (video thumbnail)
- docs/design-references/screenshots/m7/create-360.png (mobile)
- Logo: apps/web/public/favicon.svg (export PNG if DoraHacks rejects SVG)

## Submission checklist

- [x] Contract deployed and initialized on testnet, ID and hashes recorded
- [x] Live demo URL public, all routes return 200 without login
- [x] Seeded demo deals in five states, deal 18 fundable by any judge wallet
- [x] Tests and CI green, counts verified 2026-12-23 (17 contract, 108 web)
- [x] No secrets in tracked files, .env.example public values only
- [x] Owner manual wallet journey in Varial desktop extension, 2026-12-24: created practice deal 13 as Seller, funded as Buyer, marked shipped, confirmed delivery, status Released. Deal 18 stays fundable for judges; do not use it in rehearsal.
- [ ] Optional second-wallet manual check (for example Albedo). xBull desktop connection failed once on 2026-12-24 and is not yet verified in a real browser.
- [ ] Optional: add a Reown project ID in `VITE_WALLETCONNECT_PROJECT_ID` to enable WalletConnect and Varial-mobile connection, then test inside Varial mobile
- [x] Demo video recorded, edited to 2 minutes 16 seconds, owner approved 2026-12-24, committed at docs/demo/escrowa-demo.mp4 and linked in README and here
- [ ] Demo video URL verified logged out after the repo goes public, or uploaded to a public video host if DoraHacks needs a streaming URL
- [ ] Repository switched to public (owner approval), logged-out README and CI badge verified
- [ ] GitHub repo description, homepage set to https://escrowa-app.vercel.app, and topics set
- [ ] DoraHacks BUIDL created with copy above, screenshots, video, links, team info
- [ ] Submitted before 2026-12-29 20:00 UTC and visible on hackathon page, screenshot saved
- [x] Deal 17 left Disputed for judges, not resolved in the recording. Old deal 9 stays untouched.

## Judge FAQ

- Why Stellar? Fast finality, low fees, native asset contracts, and wallet UX that fits small social-commerce payments.
- Why a trusted arbiter? It matches how marketplaces resolve disputes today; multi-sig and arbiter marketplace are future work, stated honestly.
- What stops double release? Status guard plus check-effects-interactions; terminal states are immutable and tested.
- What if the buyer disappears? Seller claims after the confirm window. What if the seller disappears? Buyer refunds after the ship window.
- Real money? No. Testnet only for this submission, stated in UI and README.
