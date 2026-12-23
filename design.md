# Escrowa design system — midnight command center

## Product context and direction

Escrowa is a testnet-only escrow product for social-commerce sellers and buyers
who already close sales in WhatsApp, Instagram, and DMs. The web app makes one
unfamiliar idea feel ordinary: the buyer's payment is held safely until
delivery is confirmed, a timeout expires, or an arbiter decides.

Milestone 4 applies a **Raycast-inspired midnight command center** to Escrowa:
void-black canvas, hairline-bordered ink panels, keyboard-key elevation, a
floating glass navigation bar, local Inter typography, and one rationed coral
pulse. It is a design language, not a Raycast clone. Everything on screen is
Escrowa copy, Escrowa data, and Escrowa tasks — no Raycast wording, logo,
download buttons, or invented metrics.

The product UI is the hero. The landing preview is an Escrowa deal receipt
(title, 5 XLM, status timeline, shortened parties, countdown), not a stock
photo or fictional marketing screenshot. Primary copy keeps plain language
("payment held safely", "release payment"); contract IDs, token IDs, and
transaction hashes live in the expandable Details disclosure.

Reference inputs:

- Owner-supplied Raycast-style reference (2026-12-23), adapted as above.
- Earlier discovery and pattern notes in
  `docs/design-references/reference-notes.md` (used for M3; retained as
  research history, not as the current visual specification).
- The current live data shape from the deployed contract: deals 6–10, native
  XLM amounts, Open / Funded / Shipped / Disputed states.

## Visual identity

- **Dark only.** Canvas `#040506` on every route. There is no light theme, no
  light section, and no theme toggle. A legacy `escrowa-theme` localStorage
  value is removed at startup so an older preference cannot break the app.
- **Achromatic first.** Body surfaces are ink, obsidian, graphite, and hairline
  borders. Colour carries meaning; it is not decoration.
- **Rationed coral.** The coral pulse (`#ff6363`) appears in the Escrowa mark,
  the hero atmosphere, one small accent per screen, and disputed/destructive
  states. Primary buttons are mist, never chromatic.
- **Hero-only atmosphere.** Coral plus blue gradient light (`#63a1ff`,
  `#143ca3`, `#02193b`) sits behind the landing hero only. Body sections stay
  approximately 98% achromatic.
- **Semantic washes.** Info blue marks funded/shipped, success green marks
  released/resolved, amber marks testnet/timing warnings, and coral/ember marks
  disputes and errors. Every status also has a label and an icon.
- **Iconography.** Lucide line icons only. No emoji UI icons, no stock photos.

## Design tokens

Tokens are CSS custom properties in `apps/web/src/index.css` and are exposed to
Tailwind through `@theme inline`.

| Token | Value | Role |
|---|---|---|
| `--canvas` | `#040506` | App background and hero fallback |
| `--surface` | `#07080a` | Cards, panels, nav fill source |
| `--surface-2` | `#111214` | Recessed wells, grouped fields, inner cards |
| `--graphite` | `#1b1c1e` | Badges, selected tab surfaces, quiet chips |
| `--ink` | `#ffffff` | Headings and primary text |
| `--mist` | `#e6e6e6` | Primary buttons, active text, key values |
| `--iron` | `#454647` | Text on mist primary buttons |
| `--muted` | `#9c9c9d` | Secondary body copy and quiet controls |
| `--smoke` | `#6a6b6c` | Decorative separators only; never required body copy |
| `--line` | `#363739` | Hairline borders and dividers |
| `--line-soft` | `#242527` | Quiet dividers |
| `--brand` | `#ff6363` | Coral Escrowa mark, hero glow, dispute/danger emphasis |
| `--brand-strong` | `#ff7f7f` | Coral hover text |
| `--brand-soft` | `rgba(255, 99, 99, 0.12)` | Subtle coral wash |
| `--on-brand` | `#1a0c0c` | Text on solid coral |
| `--ember` | `#452324` | Warm disputed/error surface tint |
| `--warning` | `#f1b85a` | Testnet, timing, and caution text/icons |
| `--warning-soft` | `rgba(241, 184, 90, 0.10)` | Caution wash |
| `--danger` | `#ff8585` | Form errors and error text |
| `--danger-soft` | `#452324` | Error/dispute surface |
| `--info` | `#56c2ff` | Funded/shipped status and informational washes |
| `--info-soft` | `rgba(86, 194, 255, 0.10)` | Info wash |
| `--success` | `#59d499` | Released/resolved status and success washes |
| `--success-soft` | `rgba(89, 212, 153, 0.10)` | Success wash |

### Measured contrast

Calculated with WCAG 2.1 relative luminance on 2026-12-23. All body-copy pairs
exceed 4.5:1; the darker reference grey is not used for required text.

| Pair | Ratio | Use |
|---|---:|---|
| White `#ffffff` on canvas `#040506` | 20.40:1 | Headings and primary copy |
| White `#ffffff` on surface `#07080a` | 20.04:1 | Card headings |
| Muted `#9c9c9d` on canvas `#040506` | 7.44:1 | Secondary body copy |
| Muted `#9c9c9d` on surface `#07080a` | 7.30:1 | Card secondary copy |
| Muted `#9c9c9d` on surface-2 `#111214` | 6.83:1 | Helper text in wells |
| Muted `#9c9c9d` on graphite `#1b1c1e` | 6.22:1 | Quiet chips |
| Smoke `#6a6b6c` on canvas `#040506` | 3.82:1 | Decorative separators only |
| Iron `#454647` on mist `#e6e6e6` | 7.58:1 | Primary button labels |
| Canvas `#040506` on coral `#ff6363` | 7.01:1 | Coral-facing labels |
| Warning `#f1b85a` on canvas `#040506` | 11.41:1 | Testnet/timing notices |
| Warning `#f1b85a` on `#14110c` banner | 10.53:1 | Persistent testnet banner |
| Danger `#ff8585` on surface `#07080a` | 8.53:1 | Inline errors |
| `#ffc2c2` on ember `#452324` | 9.05:1 | Disputed/error content |
| Info `#56c2ff` on surface `#07080a` | 10.07:1 | Funded/shipped labels |
| Success `#59d499` on surface `#07080a` | 10.78:1 | Released/resolved labels |

`--smoke` is restricted to `aria-hidden` pipe separators in mono meta strips.
It is never used for a label, helper sentence, control, or status.

### Typography

- **UI and body:** local `@fontsource-variable/inter` 5.3.2 ("Inter Variable",
  then Inter, system-ui, sans-serif). No external Google Fonts request.
- **Amounts, addresses, countdowns, hashes, meta:** local IBM Plex Mono
  `@fontsource/ibm-plex-mono` 5.3.2, with GeistMono and system monospace
  fallbacks in the stack.
- **Scale:** hero `clamp(2.25rem, 7.5vw, 3.5rem)` / weight 400 / tight tracking
  (56px desktop, 36–40px mobile); section headings `2rem` (32px); page titles
  `clamp(2.25rem, 6vw, 3rem)`; subheadings 20px; body 16px / 1.6–1.75;
  navigation and labels 13–14px weight 500; eyebrow 11px uppercase with 0.8px
  tracking; mono meta 11–12px. Numeric values use tabular numerals.
- Long addresses and hashes wrap with `break-all`; they are never set below
  11px or hidden behind truncation when shown as the full value.

### Spacing, grid, radii, and elevation

- **Grid:** 8px base rhythm. Page max-width 1200px; gutters 16px mobile, 24px
  tablet, 32px desktop.
- **Section rhythm:** 80–120px desktop and 48–64px mobile between major landing
  sections. Card padding is 24px desktop and 16–20px mobile.
- **Radii:** cards 16px; large cards and hero receipt 20px; buttons/inputs 8px;
  badges 6px; pills and icon containers full.
- **Elevation:** no drop-shadow cards. Cards and panels use a keyboard-key
  treatment: hairline border, inset top highlight `rgba(255,255,255,0.05)`,
  inset bottom shade `rgba(0,0,0,0.2)`, and an outer ring
  `rgba(255,255,255,0.08)` (softened from 0.25 so it reads as a key edge rather
  than a harsh outline). Raised 20px cards use 0.06/0.10 ring values.
- **Glass floating nav:** translucent `rgba(7, 8, 10, 0.78)` with 20px backdrop
  blur, 135% saturation, 1px border, inset top highlight, and inset bottom
  shade. Used for the desktop header, wallet popover, and mobile dock.
- **Inputs:** inset obsidian wells (`--surface-2`) with a dark inner shadow and
  1px line border; white text, ash placeholder, 8px radius, visible focus.
- **Buttons:** primary is mist fill with iron text; secondary is dark ghost
  with slate border and ash text that turns white on hover; destructive actions
  use an ember surface with a clear label. No chromatic CTA buttons.

## Layout and navigation

- Every route has the persistent amber testnet banner:
  "Stellar testnet · demo money only". It is never hidden.
- **Desktop header:** floating glass bar, coral diamond seal plus Escrowa
  wordmark on the left, links Create deal / Demo / Dashboard / Help centered,
  quiet Testnet pill and wallet button on the right.
- **Mobile header:** coral mark and wordmark plus the wallet button, with the
  address shortened. A fixed five-item glass dock (Home, Create, Deals, Demo,
  Help) sits above the safe-area inset and uses at least 44px tap targets. The
  footer reserves bottom space so the dock never covers the last content.
- **Footer:** mono meta strip: `Stellar testnet | Soroban <short contract> |
  1% fee | deals 6–10 demo`, plus Help and Explorer links.
- **Wrong network:** a persistent warning appears directly below the testnet
  banner with a "Check again" action; transaction controls remain disabled with
  an explanation until the wallet is on Testnet.
- **Skip link:** "Skip to content" is the first focusable element.

## Page-by-page adaptation

- **Landing `/`:** full-bleed dark hero with restrained coral/blue atmosphere,
  eyebrow "ESCROW FOR SOCIAL-COMMERCE SELLERS", 56px/400 headline about
  payment held safely until delivery, plain-language subcopy, primary CTA
  "Create a deal", secondary "See live demo deals", and a mono meta line. The
  right column (below on mobile) is a real-shaped deal receipt preview with a
  single bold amount, timeline, shortened parties, and countdown. Below: three
  steps, three protections (refund, timeout, arbiter), the seeded demo states
  strip, and an honest testnet/limits panel.
- **Create `/create`:** command-center form inside one raised panel with
  numbered sections (deal basics, timing, buyer and arbiter, review). The
  Demo timing switch and 1/2-minute presets are clearly marked; turning it off
  reveals realistic 1-day/7-day presets. Amount stays XLM with exact stroop
  conversion. Optional buyer, Advanced arbiter (defaults to the demo arbiter),
  inline validation, and a receipt-style success state with copy, WhatsApp
  share, and explorer link.
- **Deal `/deal/:id`:** the receipt is the hero object. Status icon and label,
  title, one bold amount, party cards with copy controls, timeline (vertical
  on mobile, horizontal on wide screens), live mono countdowns, and a role-aware
  action panel with one primary mist button and a one-line explanation per
  action. Timing-disabled actions stay visible with the exact reason. Disputed
  uses an ember tint, released/resolved use a subtle green wash, and
  funded/shipped use a subtle blue wash. Expandable Details holds the contract
  ID, deal ID, token ID, wallets, and transaction hashes.
- **Dashboard `/dashboard`:** ledger header and a pill segmented control for
  Selling / Buying / Arbitrating, with arrow-key, Home, and End navigation.
  Deal rows/cards use keyboard-key elevation, status badges, and helpful empty
  states. Arbitrating still scans `1..next_id` client-side for testnet scale.
- **Demo `/demo`:** judge command center. A "Start here" panel gives numbered
  instructions to fund deal 10, resolve deal 9 from the real demo arbiter, or
  create a short demo deal. The five seeded deals appear as scannable cards
  with state, title, amount, timing, and link; deal 10 is highlighted as the
  fundable Open deal.
- **Help `/help`:** numbered key cards for installing Varial (formerly
  Freighter), switching to Testnet, adding XLM with Friendbot, and trying each
  role. Timeout/dispute explanation and expandable FAQ/limits follow.
- **Not found `*`:** friendly 404 with links home and to the demo.

## Components and states

- **Status badge:** compact 6px-radius badge with an icon, text label, and
  semantic wash. Labels: Open, Payment held, Shipped, Disputed, Paid, Refunded,
  Resolved, Cancelled. Colour is never the only signal.
- **Deal timeline:** Created → Funded → Shipped → Released, with Refunded,
  Disputed → Resolved, and Cancelled branches. Complete/current/upcoming states
  have visible labels and screen-reader text.
- **Action panel:** only valid role/status actions appear. Each has a one-line
  explanation; disabled actions state the exact condition that unlocks them
  and offer Connect wallet or Check network again when applicable. Destructive
  confirmations use an ember warning surface with clear button labels.
- **Transaction status:** pending, wallet approval, submitting, success, and
  error states with explorer links and Friendbot help for insufficient balance.
- **Share receipt:** deal link, copy button with announced feedback, WhatsApp
  share link, and explorer link.
- **Details disclosure:** native `<details>` containing mono identifiers and
  transaction hashes, each with an explorer link where useful.
- **Loading, empty, and error states:** skeleton rows, helpful empty-state
  copy, and the shared alert family with retry where appropriate.
- **Dark-only cleanup:** `ThemeToggle` and `ThemeContext` were removed. The app
  forces `data-theme="dark"`, `color-scheme: dark`, and `theme-color #040506`,
  and clears only the old `escrowa-theme` key.

## Motion

Motion is quiet and informational. No looping animation, scroll-jacking, or
entrance animation on product screens. Ordinary transitions are 150–240ms
ease-out; press feedback is a small `scale(0.98)`. Under
`prefers-reduced-motion: reduce`, smooth scrolling is disabled and
animations/transitions collapse while colour feedback remains.

## Accessibility requirements

- WCAG 2.1 AA contrast for body text (4.5:1) and large/UI text (3:1). Secondary
  body text is `#9c9c9d` or lighter, never the darker reference grey.
- Visible 2px mist focus ring with 2px offset on every interactive element and
  a soft outer halo; keyboard path covers nav, wallet menu, tabs, disclosures,
  forms, and actions.
- Dashboard tabs use `role="tablist"`, `aria-selected`, `aria-controls`,
  roving `tabIndex`, and Left/Right/Home/End keys.
- Every input has a visible label and associated help/error text; errors use
  `aria-invalid` and `role="alert"`.
- Copy and transaction feedback use `aria-live` regions.
- Mobile touch targets are at least 44px for standalone controls, nav items,
  buttons, inputs, and disclosures. Inline sentence links follow the WCAG 2.5.8
  inline-link exception.
- Safe-area insets are respected by the mobile dock. No horizontal page scroll
  at 360px, 768px, or 1280px.
- Screenshots are checked at 360, 768, and 1280px for every route:
  `docs/design-references/screenshots/m4/`.

## Performance constraints

- No backend and no new runtime UI kit. Reads go directly to Soroban RPC
  through the generated bindings; writes go through the wallet.
- Fonts are local `@fontsource-variable/inter` and
  `@fontsource/ibm-plex-mono`; no external font request.
- Lucide icons are tree-shaken. The design uses CSS gradients, borders, and
  inset shadows rather than image assets or animation libraries.
- Final M4 production build (2026-12-23):
  - main JS `index-DR_g_4tm.js`: 1,065.08 kB minified, 257.22 kB gzip
  - SAC helper `sac-spec-B3J1ifeu.js`: 9.79 kB minified, 3.02 kB gzip
  - CSS `index-C176lZFH.css`: 48.62 kB minified, 9.46 kB gzip
  - vs M3 baseline: about +24.6 kB JS (+4.4 kB gzip) and +15.9 kB CSS; Vite's
    existing >500 kB chunk warning remains.

## Product-specific anti-patterns

- Do not use Raycast copy, logos, screenshots, download buttons, or product
  claims. This is Escrowa wearing a dark command-center visual language.
- Do not invent statistics, testimonials, user counts, or fake screenshots.
  Demo deal data must correspond to the real seeded testnet deals.
- Do not add light sections, a theme toggle, stock photography, emoji UI icons,
  external Google Fonts, purple gradient slop, or chromatic CTA buttons.
- Do not put "smart contract" or wallet jargon in primary copy. Use "payment
  held safely" and keep technical identifiers in Details.
- Do not imply real money or mainnet. The testnet banner stays visible on every
  route.
- Do not show an action the connected role cannot perform. Disabled actions
  must state the exact condition that unlocks them.
