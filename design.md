# Escrowa design system — midnight command center

## Product context and direction

Escrowa is a testnet-only escrow product for social-commerce sellers and buyers
who already close sales in WhatsApp, Instagram, and DMs. The web app makes one
unfamiliar idea feel ordinary: the buyer's payment is held safely until
delivery is confirmed, a timeout expires, or an arbiter decides.

The **Escrowa midnight command center** is a dark-only product system built from
the owner-supplied Raycast-style reference and the M5 research basis. It uses a
void-black canvas, hairline-bordered ink panels, keyboard-key elevation, a
floating glass navigation bar, local Inter typography, and one rationed coral
pulse. It is a design language, not a Raycast clone. Everything on screen is
Escrowa copy, Escrowa data, and Escrowa tasks — no Raycast wording, logo,
download buttons, or invented metrics.

Milestone 5 is a visual polish pass 2. It tightens typography, the 8px spacing
rhythm, the custom Escrowa mark, and the receipt pattern across 1280/1440
desktop and 360px mobile. It changes no contract, wallet, transaction, routing,
environment, or deal-state logic.

The product UI is the hero. The landing preview is an Escrowa deal receipt
(title, 5 XLM, status timeline, shortened parties, countdown), not a stock
photo or fictional marketing screenshot. Primary copy keeps plain language
("payment held safely", "release payment"); contract IDs, token IDs, and
transaction hashes live in the expandable Details disclosure.

Reference inputs:

- Owner-supplied Raycast-style reference (2026-12-23), adapted as above.
- Owner-supplied M5 research basis (2026-12-23): Linear, Mercury, Stripe,
  Vercel, Raycast, and high-trust escrow UX. Applied patterns: typography as
  structure, editorial display weight around 400–500, 1.05 display leading,
  prose measures capped near 52ch, an 8px spacing grid, hairline dividers
  instead of nested boxes, one disciplined accent, pill marketing buttons, and
  status copy that answers where the money is, who acts next, and what happens
  automatically.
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
- **Brand mark.** One custom inline SVG geometric seal: two open shield brackets
  holding a centre dot, meaning payment is held between buyer and seller. The
  same component renders in the nav, receipt headers, footer, dashboard empty
  states, share receipt, 404, and configuration error screens. The favicon uses
  the identical geometry as coral on a `#040506` rounded tile. Coral-on-dark is
  the single system; there is no alternate mark, and no Lucide package glyph is
  used as a logo.
- **Hero-only atmosphere.** Coral plus blue gradient light (`#63a1ff`,
  `#143ca3`, `#02193b`) sits behind the landing hero only. Body sections stay
  approximately 98% achromatic.
- **Semantic washes.** Info blue marks funded/shipped, success green marks
  released/resolved, amber marks testnet/timing warnings, and coral/ember marks
  disputes and errors. Every status also has a label and an icon.
- **Iconography.** Lucide line icons only at a consistent 1.75 stroke, 16px
  inline, and 20px in navigation or icon containers. Circular containers are
  used only where they group an icon. Decorative icons that add noise are
  removed. No emoji UI icons and no stock photos.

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
- **Scale tokens (exact values in `apps/web/src/index.css`):**
  - display `clamp(2.25rem, 6vw, 3.5rem)` / 400 / 1.05 / -0.02em (56px
    desktop, 36px at 360px)
  - h2 `clamp(1.75rem, 4vw, 2.25rem)` / 400 / 1.12 / -0.025em
  - h3 `1.125rem` / 500 / 1.35
  - body `1rem` / 1.6; body-lg `1.0625rem` / 1.6; small `0.875rem` / 1.55
  - eyebrow `0.6875rem` / 500 / 1 / 0.08em uppercase
  - mono `0.75rem` / 1.5 / tabular numerals
- **Weights:** 400, 500, and 600 only. Hierarchy comes from size and spacing,
  not from stacking extra weights or colours.
- **Display arrangement:** the landing headline is "Payment held safely until
  you confirm delivery." It uses `text-wrap: balance`, a 19ch maximum measure,
  and `clamp()` sizing. It lands on two measured lines at 1280/1440 (about 634px
  and 533px) and three even lines at 360 (223px, 245px, 273px), without
  overflow.
- **Prose arrangement:** body copy is capped at 36–38ch on mobile and 52ch on
  laptop and uses `text-wrap: pretty`. Headings use `text-wrap: balance`.
  Small supporting copy and inner-page status/helper text use `text-wrap:
  pretty` so a single word does not sit alone on a last line.
- Long addresses and hashes wrap with `break-all`; they are never set below
  11px or hidden behind truncation when shown as the full value.

### Spacing, grid, radii, and elevation

- **Grid:** 8px base rhythm. Page max-width 1200px; gutters 16px mobile, 24px
  tablet, 32px desktop.
- **Section rhythm:** 64px mobile and 96px desktop between major sections. The
  measured hero-to-next-section distance is 64px at 360px, 80px at 768px, and
  96px at 1280px, including the hairline divider, rather than a second full
  section gap. Card padding is 20px mobile and 24px desktop.
- **Radii:** cards 16px; large cards and receipt panels 20px; inputs 8px; badges
  6px; primary/secondary buttons, nav wallet trigger, and mobile dock items are
  full pills; icon containers are circular.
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
- **Buttons:** primary is a mist-filled pill with iron text; secondary is a dark
  ghost pill with a slate hairline border and ash text that turns white on
  hover. Marketing and operational buttons are 48px on mobile and 44–48px on
  laptop with auto width, 500-weight labels, and aligned arrow icons. The nav
  wallet trigger uses the same pill language. Destructive or dispute actions
  use an ember-tinted surface with a clear label. No chromatic CTA buttons.
- **Receipt pattern:** one raised card, hairline dividers, no bordered wells
  inside wells. The header row contains the Escrowa mark, "Example receipt" or
  "Deal receipt", and the deal number. The body contains item title plus status
  pill, one bold tabular amount with a normal gap before `XLM`, one status
  sentence, a horizontal four-step progress track with labels under the dots,
  two-column parties even at 360px, and the ship window as the final divider
  row. The same receipt language is used on the landing preview and `/deal/:id`.

## Layout and navigation

- Every route has the persistent amber testnet banner:
  "Stellar testnet · demo money only". It is never hidden.
- **Desktop header:** floating glass bar, the custom coral Escrowa seal plus a
  600-weight wordmark on the left, links Create deal / Demo / Dashboard / Help
  centered, quiet Testnet pill and pill wallet button on the right. At desktop
  widths the bar's inner padding aligns the mark and wallet edge with the
  1200px page content grid.
- **Mobile header:** coral mark and wordmark plus the wallet button, with the
  address shortened. The header does not overflow at 360px.
- **Mobile dock:** a fixed five-item glass dock (Home, Create, Deals, Demo,
  Help) sits above the safe-area inset. Labels are 11px, icons are 20px, the
  active item has a white/graphite wash, and every item is at least 44px tall.
  The footer reserves 112px of bottom padding, leaving a measured 44px clearance
  between the last footer link and the dock on every route.
- **Footer:** mono meta strip aligned to the page content grid:
  `Stellar testnet | Soroban <short contract> | 1% fee | deals 6–10 demo`, plus
  Help and Explorer links. Pipe separators are hidden on mobile so wrapped
  items use spacing instead of dangling separators.
- **Wrong network:** a persistent warning appears directly below the testnet
  banner with a "Check again" action; transaction controls remain disabled with
  an explanation until the wallet is on Testnet.
- **Skip link:** "Skip to content" is the first focusable element.

## Page-by-page adaptation

- **Landing `/`:** full-bleed dark hero with restrained coral/blue atmosphere,
  eyebrow "ESCROW FOR SOCIAL SELLERS", the 56px/400 headline "Payment held
  safely until you confirm delivery.", plain-language subcopy, pill CTAs
  "Create a deal" and "See live demo deals", and a tidy three-item trust row
  (Payment held safely, 1% fee, Stellar testnet) that replaces the old pipe mono
  sentence. The right column (below on mobile) is a real-shaped deal receipt
  preview with the brand mark, one bold tabular amount, horizontal timeline,
  shortened parties in two columns, and countdown. On tablet widths the receipt
  aligns to the same left grid edge as the copy. Below: three content-sized
  steps, three protections (refund, timeout, arbiter), the seeded demo states
  strip (deal 10 spans two columns at tablet), and an honest testnet/limits
  panel. All section headers are left aligned on one 640px measure and follow
  the same rhythm.
- **Create `/create`:** command-center form inside one raised panel with
  numbered sections (deal basics, timing, buyer and arbiter, review). The
  Demo timing switch and 1/2-minute presets are clearly marked; turning it off
  reveals realistic 1-day/7-day presets. Amount stays XLM with exact stroop
  conversion. Optional buyer, Advanced arbiter (defaults to the demo arbiter),
  inline validation, and a receipt-style success state with copy, WhatsApp
  share, and explorer link.
- **Deal `/deal/:id`:** the receipt is the hero object. Status icon and label,
  title, one bold amount, hairline-separated parties with copy controls,
  horizontal four-step progress with labels under the dots on every breakpoint,
  live mono countdowns, and a role-aware action panel with one primary mist
  button and a one-line explanation per action. Parties stay in two columns on
  mobile, with shortened addresses on one line; the mobile copy control is
  icon-only with an accessible label and a 44px target. Timing-disabled actions
  stay visible with the exact reason. Disputed uses an ember tint,
  released/resolved use a subtle green wash, and funded/shipped use a subtle
  blue wash. Expandable Details holds the contract ID, deal ID, token ID,
  wallets, and transaction hashes.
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
  at 360px, 768px, 1280px, or 1440px.
- The mobile footer reserves 112px for the dock; at 360px the last footer link
  sits 44px above the dock on every route. The dock never covers final content.
- No single-word orphan lines remain at 360px or 1280px on the audited landing,
  create, deal, dashboard, demo, and help routes.
- Screenshots are checked at 360, 768, 1280, and 1440px for the landing page and
  at 360 and 1280px for create, deal 10, deal 9, dashboard, demo, and help:
  `docs/design-references/screenshots/m5/`. Full-page mobile captures pin the
  fixed dock to the bottom of the page so the screenshots do not show a false
  mid-page overlay; a separate bottom-scrolled viewport check verifies the real
  dock clearance.

## Performance constraints

- No backend and no new runtime UI kit. Reads go directly to Soroban RPC
  through the generated bindings; writes go through the wallet.
- Fonts are local `@fontsource-variable/inter` and
  `@fontsource/ibm-plex-mono`; no external font request.
- Lucide icons are tree-shaken. The design uses CSS gradients, borders, and
  inset shadows rather than image assets or animation libraries.
- Final M5 production build (2026-12-23):
  - main JS `index-BfF0ajh2.js`: 1,062.67 kB minified, 257.33 kB gzip
  - SAC helper `sac-spec-B3J1ifeu.js`: 9.79 kB minified, 3.02 kB gzip
  - CSS `index-CGdamGi2.css`: 49.98 kB minified, 9.60 kB gzip
  - vs M4: JS is 2.41 kB smaller minified (+0.11 kB gzip), CSS is +1.36 kB
    minified (+0.14 kB gzip). The pass did not materially grow the bundle; Vite's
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
