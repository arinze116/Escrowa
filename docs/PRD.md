Escrowa — Product Requirements Document
Escrow for social-commerce sellers, built on Stellar (Soroban). Submission for Stellar Hacks: Full Orbit (DoraHacks).
Version 1.0 · Owner: project lead · Audience: the coding agent that will implement this end to end.
0. How to use this document (instructions to the implementing agent)
1.  Read the whole PRD before writing code. Section 14 lists decisions already made; do not re-litigate them. Section 15 lists open items where you may choose and must document your choice in the README.
2.  Verify against current docs. Your knowledge of Soroban, the Stellar CLI, soroban-sdk, @stellar/stellar-sdk and wallet libraries may be out of date. Before using any API, check the current documentation at developers.stellar.org and the crate/package docs, and pin the versions you actually use. Never invent API names.
3.  Build in the order given in Section 12 (milestones). A finished, tested contract plus a working end-to-end demo flow matters more than extra features.
4.  Everything runs on Stellar testnet. State this plainly in the README and UI. Do not imply real money.
5.  Commit early and often with meaningful messages. Judges see the repo history.
6.  Do not add features outside Sections 5 and 6 until every “Must” item is done and tested.
1. Overview
Escrowa lets an online seller (Instagram, WhatsApp, TikTok, Facebook Marketplace) create a payment link for a sale. The buyer opens the link, connects a Stellar wallet and locks the payment in a Soroban smart contract. The money is released to the seller only after the buyer confirms delivery, or automatically after a timeout. If there is a disagreement, a designated arbiter decides.
The core idea: remove the trust gap that makes social-commerce transactions risky for buyers (“will they ship?”) and for sellers (“will they pay?”), without a bank or a centralized escrow company.
Why this exists
In Nigeria and across Africa, a large share of retail happens in DMs and comment sections. Payment is usually a bank transfer made on faith. Buyers get scammed by fake sellers; honest sellers lose sales because buyers do not trust them. A neutral, programmable escrow solves both.
Hackathon context
• Event: Stellar Hacks: Full Orbit (DoraHacks). Open theme, anything that runs on Stellar.
• Submissions close December 29, 2026 at 20:00 UTC. Target internal completion by December 28.
• Judging: Working product 30%, Innovation 25%, Market fit 25%, Code quality 20%.
• Required: public GitHub repo with README and run instructions; testnet or mainnet deployment with contract IDs or transaction hashes that judges can verify.
• Only work done during the hackathon window (from December 14) is expected to count, so commit history should clearly show work in that window.
2. Goals and non-goals
Goals
• G1. A correct, well-tested Soroban escrow contract written in Rust.
• G2. A complete, polished happy-path demo: seller creates link → buyer funds → seller marks shipped → buyer confirms → funds released.
• G3. Working unhappy paths: refund, timeout claim, dispute and arbiter resolution.
• G4. A simple, mobile-first web app that a non-crypto user can follow.
• G5. Clear documentation so judges can verify the product in under five minutes.
Non-goals (explicitly out of scope for this submission)
• Fiat on/off ramps and bank integrations.
• KYC/AML, user accounts, or any custodial wallet.
• A native mobile app.
• Multi-currency conversion or cross-asset swaps.
• Reputation scoring, ratings, or an arbiter marketplace (list under “Future work” in README).
• Mainnet deployment (optional stretch only after everything else is done).
3. Users and personas
PersonaDescriptionMain need
Seller (Ada)Sells fashion/phones/food via Instagram and WhatsApp. Moderately tech-savvy.Get paid reliably, look trustworthy, share a link in chat.
Buyer (Tunde)Buys from social sellers; has been burned before.Know money is safe until the item arrives.
Arbiter (Platform or trusted third party)Resolves disputes. For the demo, a platform-controlled address.Clear evidence view and a simple decision action.
JudgeEvaluates the submission.Verify it works fast: live link, contract IDs, demo video, clean code.
4. User stories
Seller
• S1. As a seller, I can create a deal (item description, amount, token, ship window, confirmation window, arbiter) and get a shareable link.
• S2. As a seller, I can cancel a deal that has not been funded yet.
• S3. As a seller, I can mark a funded deal as shipped.
• S4. As a seller, I can cancel a funded-but-unshipped deal and refund the buyer.
• S5. As a seller, I can claim the funds automatically owed to me if the buyer does not confirm or dispute before the confirmation window ends.
• S6. As a seller, I can open a dispute on a shipped deal.
• S7. As a seller, I see all my deals and their status in one dashboard.
Buyer
• B1. As a buyer, I can open a link, review the terms, connect my wallet and fund the deal.
• B2. As a buyer, I can confirm delivery to release funds to the seller.
• B3. As a buyer, I can reclaim my funds if the seller does not ship in time.
• B4. As a buyer, I can open a dispute after the seller marks the deal shipped.
• B5. As a buyer, I see all my deals and their status.
Arbiter
• A1. As an arbiter, I can view disputed deals assigned to me and resolve each in favor of the buyer or the seller.
Judge
• J1. As a judge, I can open a live demo, use test accounts, and see transactions on a Stellar testnet explorer.
5. Functional requirements
Priority: M = must, S = should, C = could (stretch).
5.1 Smart contract
IDRequirementPriority
C1Seller creates a deal; a unique deal_id is returned.M
C2Buyer funds a deal; tokens transfer from buyer into the contract.M
C3Seller marks a funded deal as shipped.M
C4Buyer confirms delivery; funds release to the seller (minus fee).M
C5Seller claims funds after the confirmation window expires with no dispute.M
C6Buyer reclaims funds if the ship window expires without shipping.M
C7Seller can cancel an unfunded deal.M
C8Seller can cancel a funded, unshipped deal, refunding the buyer.M
C9Buyer or seller can open a dispute on a shipped deal.M
C10Arbiter resolves a dispute in favor of buyer or seller.M
C11Platform fee in basis points, set at initialization, taken only on funds paid to the seller.S
C12Events emitted on every state change.M
C13Per-address index of deal IDs for dashboards.S
C14Arbiter timeout fallback: if the arbiter does not resolve within a window, either party can trigger a 50/50 split.C
5.2 Web application
IDRequirementPriority
W1Wallet connection (Freighter at minimum) on Stellar testnet.M
W2Create-deal form with validation, producing a shareable link and a copy button.M
W3Deal page at a stable URL showing terms, status timeline, countdowns and role-aware action buttons.M
W4Dashboard listing the connected wallet’s deals (as seller and as buyer).S
W5Transaction feedback: pending, success (with explorer link), and readable error messages.M
W6Arbiter view: list of disputes assigned to the connected address with resolve actions.S
W7Mobile-first responsive layout; usable at 360px width.M
W8Testnet banner and faucet/test-token help in the UI.M
W9Share helpers: copy link, WhatsApp share link (https://wa.me/?text=...).S
W10Light/dark theme.C
5.3 Backend
No custom backend is required. The web app reads state directly from the contract through Soroban RPC and writes through the user’s wallet. If the agent finds a backend unavoidable (for example, for indexing), it must be minimal and documented. Prefer no backend.
6. Core user flows
Flow A — Happy path
1.  Seller connects wallet, fills the form (title, amount, token, ship window, confirm window, arbiter) and submits create_deal.
2.  App shows a link such as /deal/<id>. Seller sends it via WhatsApp.
3.  Buyer opens the link, connects wallet, reviews terms, submits fund_deal.
4.  Seller sees status Funded, ships the item, then submits mark_shipped.
5.  Buyer receives the item and submits confirm_delivery.
6.  Contract pays seller (amount minus fee) and fee recipient. Status Released.
Flow B — Seller never ships
Funded → ship window passes → buyer calls refund_unshipped → full refund. Status Refunded.
Flow C — Buyer goes silent
Shipped → confirm window passes with no dispute → seller calls claim_after_timeout → paid. Status Released.
Flow D — Dispute
Shipped → buyer or seller calls open_dispute → arbiter calls resolve(winner) → funds go to the winner (fee applies only if the seller wins). Status Resolved.
Flow E — Cancellations
• Open (unfunded): seller calls cancel_open.
• Funded (unshipped): seller calls seller_cancel → full refund to buyer.
7. Smart contract specification
Language/tooling: Rust, soroban-sdk (use the current stable version; pin it), built with the Stellar CLI to WASM. Workspace layout in Section 11.
7.1 State machine
Open ──fund_deal──▶ Funded ──mark_shipped──▶ Shipped ──confirm_delivery──▶ Released
 │                    │                        │
 │                    │                        ├─claim_after_timeout──▶ Released
 │                    │                        │
 │                    │                        └─open_dispute──▶ Disputed ──resolve──▶ Resolved
 │                    │
 │                    ├─refund_unshipped (buyer, after ship window)──▶ Refunded
 │                    └─seller_cancel──▶ Refunded
 └─cancel_open──▶ Cancelled
Terminal states: Released, Refunded, Resolved, Cancelled. No transition may leave a terminal state.
7.2 Data types
#[contracttype]
pub enum Status { Open, Funded, Shipped, Disputed, Released, Refunded, Resolved, Cancelled }

#[contracttype]
pub struct Deal {
    pub id: u64,
    pub seller: Address,
    pub buyer: Option<Address>,   // None until funded, unless the seller pre-assigns a buyer
    pub arbiter: Address,
    pub token: Address,           // Stellar Asset Contract or any SEP-41 token
    pub amount: i128,             // in the token's smallest unit, must be > 0
    pub title_hash: BytesN<32>,   // optional integrity hash of off-chain description; see 7.6
    pub title: String,            // short on-chain title, length-limited
    pub ship_window_secs: u64,
    pub confirm_window_secs: u64,
    pub funded_at: u64,           // 0 until funded
    pub shipped_at: u64,          // 0 until shipped
    pub disputed_at: u64,         // 0 until disputed
    pub status: Status,
    pub fee_bps: u32,             // snapshot of fee at creation
}

#[contracttype]
pub struct Config {
    pub admin: Address,
    pub fee_bps: u32,             // max 500 (5%)
    pub fee_recipient: Address,
    pub next_id: u64,
}
The agent may adjust field names or types for ergonomics, but must keep the semantics. If title_hash adds complexity without value, drop it and keep only the short title.
7.3 Storage layout
• Instance storage: Config.
• Persistent storage: Deal(id) for each deal; UserDeals(Address) → Vec<u64> (cap the list length, for example 200, and document the cap).
• Extend TTLs on every read/write of persistent entries (use the SDK’s TTL extension APIs; check current names in docs).
7.4 Public functions
All state-changing functions call require_auth() on the acting address and validate the current status. All timing uses env.ledger().timestamp().
FunctionCallerPreconditionsEffects
init(admin, fee_bps, fee_recipient)adminnot initialized; fee_bps <= 500stores Config
create_deal(seller, buyer: Option<Address>, arbiter, token, amount, title, ship_window_secs, confirm_window_secs) -> u64selleramount > 0; windows within sane bounds (for example 1 hour to 30 days); arbiter ≠ seller and ≠ buyer (if given); title length ≤ 80creates Deal in Open; indexes it for seller; emits deal_created
fund_deal(deal_id, buyer)buyerstatus Open; if deal has a preassigned buyer it must match; buyer ≠ seller; buyer ≠ arbitertransfers amount from buyer to contract; sets buyer, funded_at; status Funded; indexes for buyer; emits deal_funded
mark_shipped(deal_id)sellerstatus Funded; now ≤ funded_at + ship_window_secs is NOT required (seller may ship late until the buyer refunds)sets shipped_at; status Shipped; emits deal_shipped
confirm_delivery(deal_id)buyerstatus Shippedpays out to seller (minus fee); status Released; emits deal_released
claim_after_timeout(deal_id)sellerstatus Shipped; now > shipped_at + confirm_window_secspays out to seller (minus fee); status Released; emits deal_released
refund_unshipped(deal_id)buyerstatus Funded; now > funded_at + ship_window_secsrefunds full amount to buyer; status Refunded; emits deal_refunded
seller_cancel(deal_id)sellerstatus Fundedrefunds full amount to buyer; status Refunded; emits deal_refunded
cancel_open(deal_id)sellerstatus Openstatus Cancelled; emits deal_cancelled
open_dispute(deal_id)buyer or sellerstatus Shipped; now ≤ shipped_at + confirm_window_secs (a dispute after the window is too late)sets disputed_at; status Disputed; emits deal_disputed
resolve(deal_id, seller_wins: bool)arbiterstatus Disputedif seller wins: pay seller minus fee; else refund buyer in full; status Resolved; emits deal_resolved
split_after_arbiter_timeout(deal_id) (stretch)buyer or sellerstatus Disputed; now > disputed_at + ARBITER_WINDOW50/50 split, no fee; status Resolved
get_deal(deal_id) -> Dealanyoneexistsread-only
get_user_deals(addr) -> Vec<u64>anyonenoneread-only
get_config() -> Configanyonenoneread-only
7.5 Payout rules
• fee = amount * fee_bps / 10_000 using integer division (floor). seller_receives = amount - fee.
• The fee is paid to fee_recipient in the same transaction as the seller payout. If fee == 0, skip the fee transfer.
• Refunds to the buyer carry no fee.
• The contract must never hold funds for a deal in a terminal state. Add a test asserting the contract’s token balance returns to zero (or to the sum of other open deals) after each flow.
• Use checked arithmetic. Reject any input that could overflow.
7.6 Off-chain description
Keep the on-chain title short. Detailed item descriptions, photos and chat evidence stay off-chain (the seller shares them in chat). title_hash is optional and exists only so a description can be proven later; treat as a Could.
7.7 Errors
Define a #[contracterror] enum with stable numeric codes, at minimum: NotInitialized, AlreadyInitialized, InvalidAmount, InvalidWindow, InvalidFee, TitleTooLong, DealNotFound, InvalidStatus, Unauthorized, BuyerMismatch, SameParty, TooEarly, TooLate, IndexFull, MathOverflow. The frontend must map every code to a human-readable message.
7.8 Events
Emit an event for every state transition with topics (symbol, deal_id) and a data payload that includes the actors and amounts. Required events: deal_created, deal_funded, deal_shipped, deal_released, deal_refunded, deal_cancelled, deal_disputed, deal_resolved.
7.9 Security requirements
• Every mutating function authenticates the correct role; no function may be callable by an arbitrary address on someone else’s behalf.
• Check-effects-interactions: update status before external token transfers.
• Prevent double-release and double-refund (status guard plus tests).
• Reject deals where buyer, seller and arbiter collide.
• Cap fee at 5%; fee snapshot per deal so later config changes cannot change existing deals.
• No admin function may move user funds. The admin can only change fee settings for future deals (if you implement set_fee, document it).
• Document known limitations honestly in the README (trusted arbiter, token risk, testnet only).
8. Frontend specification
8.1 Stack (recommended; agent may substitute with justification)
• TypeScript, React with Next.js or Vite, Tailwind CSS.
• @stellar/stellar-sdk for RPC and transaction building.
• Generated TypeScript bindings from the compiled contract (stellar contract bindings typescript), checked into the repo or generated by a script.
• Wallets: Freighter via its API or a wallets kit that supports Freighter (and, if easy, xBull/Albedo). Verify current package names.
• Network: testnet RPC and Horizon/explorer links, configured through environment variables.
• Hosting: static or Next.js deployment on Vercel (or equivalent) with a public URL.
8.2 Pages and routes
RoutePurpose
/Landing: one-sentence pitch, how it works in 3 steps, “Create a deal” CTA, testnet notice.
/createSeller form. Fields: title, amount, token (dropdown, default testnet USDC or a test token), ship window, confirm window, arbiter (default to platform arbiter, editable under “Advanced”), optional buyer address.
/deal/[id]Deal page. Shows title, amount, parties (shortened addresses with copy), status badge, timeline, countdowns, and the actions available to the connected wallet.
/dashboardTabs: “Selling”, “Buying”, “Arbitrating” (if applicable).
/helpTestnet setup: install Freighter, switch to testnet, fund via friendbot, get test tokens.
8.3 Deal page behavior
• Derive the viewer’s role (seller, buyer, arbiter, or visitor) from the connected address and deal data.
• Show only the actions valid for that role and status, each with a one-line explanation. Disabled actions show why (for example, “Available after <time>”).
• Live countdowns for ship and confirm windows.
• After each transaction: pending state, success toast with explorer link, refetch deal state.
• A visitor who is not the seller and views an Open deal sees a prominent “Fund this deal” action after connecting a wallet.
• Status timeline component: Created → Funded → Shipped → Released (or Refunded / Disputed → Resolved).
8.4 UX principles
• Plain language: say “payment held safely” rather than jargon. Avoid the words “smart contract” in primary UI copy; put technical details in an expandable “Details” section with contract ID, deal ID and transaction hashes.
• Mobile-first: large tap targets, single-column layout, copy/share buttons that work on phones.
• Every error is human-readable (map contract error codes; handle wallet rejection, insufficient balance, missing trustline, and network failure).
• Accessibility: labels on inputs, sufficient contrast, keyboard navigable.
8.5 Trustlines and tokens
• Classic Stellar assets such as USDC need the recipient to have a trustline. The UI must check and guide users through adding one before funding or receiving. Verify the exact behavior for Stellar Asset Contracts in current docs.
• For testnet demos, provide either the testnet USDC issuer used by the app or a custom test token. Document the exact token contract ID in the README and .env.example.
9. Non-functional requirements
• Correctness: all contract state transitions covered by tests; no known fund-locking or double-spend paths.
• Performance: deal page loads and shows state in under 3 seconds on a normal connection.
• Reliability: frontend handles RPC failures gracefully with retry and clear messaging.
• Code quality: formatted (cargo fmt, Prettier), linted (clippy with warnings as errors, ESLint), typed, commented where non-obvious, no dead code, no committed secrets.
• Documentation: README as specified in Section 11.
• Licensing: include an open-source license file (MIT or Apache-2.0).
10. Testing requirements
10.1 Contract tests (Rust, soroban-sdk testutils)
Minimum test list:
1.  Initialization: succeeds once; second call fails; fee above cap fails.
2.  create_deal: valid creation; zero or negative amount fails; invalid windows fail; title too long fails; colliding parties fail.
3.  fund_deal: moves tokens into the contract; preassigned buyer enforced; seller cannot fund own deal; double funding fails.
4.  Happy path: fund → ship → confirm; seller and fee recipient balances correct; contract balance zero.
5.  Timeout claim: fails before window; succeeds after (advance ledger time); fee applied.
6.  Refund unshipped: fails before ship window; succeeds after; full amount returned; cannot refund after shipping.
7.  Seller cancel and open cancel: correct refunds/status.
8.  Dispute: only buyer or seller; only in Shipped; fails after the confirm window; arbiter-only resolve both ways; fee only when seller wins.
9.  Authorization: every function rejects the wrong caller (use auth mocking carefully so unauthorized cases are actually tested).
10.  Terminal-state immutability: every function fails on Released, Refunded, Resolved, Cancelled.
11.  Rounding: fee floor behavior with small amounts, such as amount 1 with 1% fee.
12.  Events: each transition emits the expected event.
13.  Index: per-user lists updated and capped.
10.2 Frontend tests
• Unit tests for role/status → available-actions logic (this is the most error-prone UI logic).
• Unit tests for error-code mapping and amount formatting (7-decimal handling).
• At least one end-to-end smoke test or a scripted manual test plan in docs/TEST_PLAN.md.
10.3 Integration check on testnet
A script (scripts/e2e-testnet.sh or a TypeScript script) that runs the full happy path and one dispute path against the deployed contract and prints transaction hashes. Paste sample output in the README.
11. Repository, deployment and documentation
11.1 Repository structure
escrowa/
├── contracts/
│   └── escrow/
│       ├── Cargo.toml
│       └── src/ { lib.rs, types.rs, errors.rs, events.rs, storage.rs, test.rs }
├── apps/
│   └── web/                  # frontend
├── packages/
│   └── bindings/             # generated TypeScript bindings (or generated by script)
├── scripts/                  # deploy.sh, e2e-testnet script, faucet helpers
├── docs/
│   ├── ARCHITECTURE.md
│   ├── TEST_PLAN.md
│   └── DEMO_SCRIPT.md
├── .github/workflows/        # CI: cargo fmt/clippy/test, web lint/test/build
├── .env.example
├── LICENSE
└── README.md
11.2 README must include
1.  One-paragraph pitch and a screenshot or GIF.
2.  Live demo URL, demo video URL, and testnet contract ID(s) with explorer links.
3.  Sample transaction hashes for each major flow (create, fund, ship, confirm, dispute, resolve).
4.  How it works (the flows in Section 6, condensed).
5.  Local setup: prerequisites, exact commands to build, test, deploy and run the web app.
6.  Test accounts / how to create them, how to get testnet funds and test tokens.
7.  Architecture overview and a diagram (Mermaid is fine).
8.  Security model, known limitations and trust assumptions (trusted arbiter, testnet only).
9.  Future work: reputation, arbiter marketplace, milestone payments, mobile wallet integrations, local on/off-ramps, mainnet.
10.  Hackathon statement: which parts were built during the Full Orbit window.
11.3 Deployment
• Deploy the contract to Stellar testnet; record the contract ID in .env.example, README and docs/ARCHITECTURE.md.
• Initialize with fee 100 bps (1%) and a fee recipient address controlled by the project lead.
• Create and fund a dedicated demo arbiter account; document its public address.
• Deploy the web app to a public URL.
• Seed two or three demo deals in different states so judges see variety immediately.
11.4 CI
GitHub Actions workflow: contract fmt, clippy -D warnings, test, WASM build; web lint, typecheck, test, build. Add a CI status badge to the README.
12. Milestones (today is December 20; submission deadline December 29, 20:00 UTC)
DatesMilestoneExit criteria
Dec 20–22M1 Contract coreAll Section 7 “Must” functions implemented; tests 1–10 passing; clippy clean.
Dec 23M2 Deploy + bindingsContract on testnet; generated bindings; e2e script runs happy path and prints tx hashes.
Dec 23–26M3 FrontendCreate, deal page and all role actions working against testnet; dashboard; error handling; mobile layout.
Dec 27M4 PolishRemaining tests, CI green, README, docs, seeded demo deals, help page.
Dec 28M5 Demo + submit2–3 minute demo video recorded; BUIDL submission completed on DoraHacks (aim to submit a day early).
Dec 29BufferFixes only. Hard stop before 20:00 UTC.
If behind schedule, cut in this order: dark theme, WhatsApp share, arbiter timeout fallback, arbiter dashboard tab, dashboard indexing. Never cut tests, README, or the happy path.
13. Demo and submission plan
Demo video (2–3 minutes), docs/DEMO_SCRIPT.md
1.  0:00–0:20 — The problem: scams and mistrust in social commerce; why escrow.
2.  0:20–1:30 — Live happy path: seller creates a link, buyer funds, seller ships, buyer confirms, funds released. Show the explorer.
3.  1:30–2:15 — Dispute path: dispute opened, arbiter resolves.
4.  2:15–2:45 — Code quality and tests: show test run and CI; mention the timeout paths.
5.  2:45–3:00 — Vision: where this goes next and why Stellar (fast, cheap, stablecoin-native).
DoraHacks BUIDL submission checklist
• Project name, one-liner, description, logo and screenshots.
• Public GitHub URL, live demo URL, demo video URL.
• Contract ID(s) and sample transaction hashes.
• Team information and links.
• Submit before the deadline; confirm the submission appears on the hackathon page.
One-liner: Escrowa: the safe way to pay online sellers. Funds stay locked on Stellar until the buyer receives the order.
14. Decisions already made (do not change)
1.  Seller creates the deal; buyer funds it. This replaces the earlier idea of the buyer creating the deal, because it matches how social sellers share payment links in chat. A buyer can optionally be preassigned.
2.  Single arbiter per deal, defaulting in the UI to a platform-controlled demo arbiter.
3.  Platform fee of 1% (100 bps) configured at initialization, applied only to funds paid to the seller.
4.  No custom backend; read from Soroban RPC, write via wallet.
5.  Testnet only for the submission.
6.  Name: Escrowa.
15. Open items the agent may decide (document the choice)
• Exact numeric bounds for ship and confirm windows (suggested minimum 1 hour for production-like use; allow shorter windows behind a clearly marked demo setting so judges can test timeouts quickly, for example 1–5 minutes on testnet).
• Frontend framework (Next.js vs Vite) and wallet library.
• Test token choice (testnet USDC vs a custom test token), provided it is documented.
• Whether to implement the arbiter-timeout split (stretch).
• Indexing approach if the per-user list in storage proves problematic.
16. Risks and mitigations
RiskImpactMitigation
Soroban SDK/CLI API changes versus the agent’s knowledgeBuild failuresPin versions; read current docs first; keep contract small.
Trustline or token-handling frictionDemo breaksPre-fund demo accounts; add trustline checks and help page; test with fresh wallets.
Time-based flows are hard to demoJudges cannot verify timeoutsAllow short demo windows on testnet; include test coverage and e2e script output in README.
Wallet integration issues on mobilePoor UXTest desktop Freighter first; document mobile caveats honestly.
Scope creepMissed deadlineFollow milestone cut order in Section 12.
Trusted arbiter is a centralization pointWeak trust storyState clearly as a known limitation; present arbiter marketplace and multi-sig arbitration as future work.
17. Definition of done
The project is done when all of the following are true:
[ ] Contract deployed on testnet with all “Must” functions; test suite passes locally and in CI.
[ ] Full happy path and dispute path demonstrated against the deployed contract with recorded transaction hashes.
[ ] Web app is live at a public URL and works on a phone-sized screen.
[ ] README meets Section 11.2; .env.example is complete; a stranger can run everything from the README.
[ ] Demo video published and linked.
[ ] BUIDL submitted on DoraHacks before the deadline.
