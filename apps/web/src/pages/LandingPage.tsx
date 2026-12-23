import {
  ArrowRight,
  ArrowUpRight,
  Clock,
  FlaskConical,
  Link2,
  PackageCheck,
  Scale,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import { Link } from "react-router-dom";

import { DealTimeline } from "@/components/DealTimeline";
import { StatusBadge } from "@/components/StatusBadge";
import { useConfig } from "@/context/ConfigContext";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import type { DealStatus } from "@/lib/actions";
import { explorerContractUrl } from "@/lib/config";
import { buttonPrimary, buttonSecondary } from "@/lib/styles";
import { shortenAddress } from "@/lib/wallet";

const EXAMPLE_STEPS = [
  { label: "Created", state: "complete" as const },
  { label: "Funded", state: "current" as const },
  { label: "Shipped", state: "upcoming" as const },
  { label: "Released", state: "upcoming" as const },
];

const STEPS = [
  {
    step: "01",
    icon: Link2,
    title: "Create the deal",
    body: "Set the item, price, and delivery windows. Share one link in WhatsApp, Instagram, or a DM.",
  },
  {
    step: "02",
    icon: Wallet,
    title: "Buyer pays safely",
    body: "The buyer connects a testnet wallet and pays. The payment is held safely, not sent to the seller yet.",
  },
  {
    step: "03",
    icon: PackageCheck,
    title: "Confirm and release",
    body: "When the item arrives, the buyer confirms delivery and the seller gets paid. Timeouts and disputes have clear paths too.",
  },
] as const;

const PROTECTIONS = [
  {
    icon: ShieldCheck,
    tag: "Refund",
    title: "Refund if it never ships",
    body: "The buyer's payment is held safely. If the seller never ships, the buyer can reclaim it once the ship window closes.",
    tone: "neutral" as const,
  },
  {
    icon: Clock,
    tag: "Timeout",
    title: "Claim if the buyer goes quiet",
    body: "After shipping, the seller can claim the payment once the confirmation window ends without a delivery confirmation or dispute.",
    tone: "neutral" as const,
  },
  {
    icon: Scale,
    tag: "Arbiter",
    title: "Ask the arbiter to decide",
    body: "If something looks wrong, either side can open a dispute before the confirmation window closes. The assigned arbiter chooses to pay the seller or refund the buyer.",
    tone: "danger" as const,
  },
] as const;

const SEEDED_DEALS: { id: number; title: string; status: DealStatus }[] = [
  { id: 6, title: "Demo Open - Handmade leather bag", status: "Open" },
  { id: 7, title: "Demo Funded - Limited sneaker drop", status: "Funded" },
  { id: 8, title: "Demo Shipped - Custom denim jacket", status: "Shipped" },
  { id: 9, title: "Demo Disputed - Vintage watch", status: "Disputed" },
  { id: 10, title: "Demo Open - anyone can fund", status: "Open" },
];

export function LandingPage() {
  useDocumentTitle("Payment held safely for social commerce");
  const config = useConfig();

  return (
    <div className="space-y-20 sm:space-y-28 lg:space-y-32">
      <section className="hero-atmosphere relative isolate -mx-4 -mt-6 overflow-hidden border-b border-line/70 px-4 pb-20 pt-12 sm:-mx-6 sm:-mt-8 sm:px-6 sm:pb-24 sm:pt-16 lg:-mx-8 lg:px-8 lg:pb-28 lg:pt-24">
        <div className="hero-grid pointer-events-none absolute inset-0 -z-10" aria-hidden="true" />
        <div className="relative mx-auto grid max-w-[1136px] items-center gap-12 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-14">
          <div>
            <p className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.8px] text-muted">
              <span className="h-1.5 w-1.5 rounded-full bg-brand" aria-hidden="true" />
              Escrow for social-commerce sellers
            </p>
            <h1 className="text-balance mt-5 text-[clamp(2.25rem,7.5vw,3.5rem)] font-normal leading-[1.04] tracking-[-0.045em] text-white">
              Payment held safely until delivery is confirmed.
            </h1>
            <p className="text-pretty mt-6 max-w-[54ch] text-base leading-7 text-muted">
              For sellers closing sales in WhatsApp, Instagram, and DMs. Share one link, hold the buyer&apos;s
              payment safely, and release it when the parcel arrives.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link to="/create" className={`${buttonPrimary} w-full sm:w-auto`}>
                Create a deal
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link to="/demo" className={`${buttonSecondary} w-full sm:w-auto`}>
                See live demo deals
              </Link>
            </div>

            <p className="mt-7 flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[11px] text-muted">
              <span className="inline-flex items-center gap-1.5 text-mist">
                <ShieldCheck className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
                Payment held safely
              </span>
              <span className="text-smoke" aria-hidden="true">
                |
              </span>
              <span>Native XLM</span>
              <span className="text-smoke" aria-hidden="true">
                |
              </span>
              <span>1% fee</span>
              <span className="text-smoke" aria-hidden="true">
                |
              </span>
              <span>Stellar testnet</span>
            </p>
          </div>

          <aside aria-label="Example deal receipt" className="relative mx-auto w-full max-w-[520px] lg:max-w-none">
            <div
              className="pointer-events-none absolute -inset-8 -z-10 rounded-full bg-[radial-gradient(circle,rgba(255,99,99,0.13),transparent_66%)] blur-2xl"
              aria-hidden="true"
            />
            <div className="card-raised relative overflow-hidden p-5 sm:p-6">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="flex h-6 w-6 items-center justify-center rounded-md bg-brand text-[11px] font-semibold text-on-brand">
                    E
                  </span>
                  <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted">
                    Example receipt
                  </span>
                </div>
                <span className="font-mono text-[11px] text-muted">Deal #example</span>
              </div>

              <div className="mt-6 flex items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.06em] text-muted">Handmade leather bag</p>
                  <p className="mt-2 font-mono text-[2.5rem] font-medium leading-none tracking-[-0.04em] text-white">
                    5 XLM
                  </p>
                </div>
                <StatusBadge status="Funded" />
              </div>

              <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-info/20 bg-info-soft px-3.5 py-3 text-[12px] leading-5 text-info">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Payment held safely until delivery is confirmed.</span>
              </div>

              <div className="mt-5 rounded-xl border border-line bg-surface-2 p-4">
                <DealTimeline steps={EXAMPLE_STEPS} />
              </div>

              <div className="mt-4 grid gap-2 sm:grid-cols-2">
                <div className="rounded-xl border border-line bg-surface-2 px-3.5 py-2.5">
                  <p className="text-[10px] uppercase tracking-[0.08em] text-muted">Seller</p>
                  <p className="mt-1 font-mono text-[11px] text-mist">GBQK…TFIX</p>
                </div>
                <div className="rounded-xl border border-line bg-surface-2 px-3.5 py-2.5">
                  <p className="text-[10px] uppercase tracking-[0.08em] text-muted">Buyer</p>
                  <p className="mt-1 font-mono text-[11px] text-mist">GAMM…XDJW</p>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-line bg-surface-2 px-3.5 py-3">
                <span className="inline-flex items-center gap-2 text-[12px] text-muted">
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  Ship window
                </span>
                <span className="font-mono text-[12px] text-mist">1 day left</span>
              </div>
            </div>
          </aside>
        </div>
      </section>

      <section aria-labelledby="how-it-works">
        <div className="max-w-[640px]">
          <div className="flex items-center gap-3">
            <span className="font-mono text-[11px] text-muted">01</span>
            <span className="h-px w-8 bg-line" aria-hidden="true" />
            <p className="text-[11px] font-medium uppercase tracking-[0.8px] text-muted">How it works</p>
          </div>
          <h2
            id="how-it-works"
            className="mt-4 text-[2rem] font-normal leading-[1.15] tracking-[-0.03em] text-white"
          >
            Three steps, one shared link.
          </h2>
          <p className="mt-3 max-w-[54ch] text-[15px] leading-7 text-muted">
            Both sides see the same price, timing, and next step. No account, no backend, no chasing transfers in
            chat.
          </p>
        </div>

        <ol className="card-raised mt-8 grid divide-y divide-line overflow-hidden md:grid-cols-3 md:divide-x md:divide-y-0">
          {STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <li key={item.step} className="p-6 sm:p-7">
                <div className="flex items-center justify-between">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full border border-line bg-surface-2 text-muted">
                    <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                  </span>
                  <span className="font-mono text-[11px] text-muted">{item.step}</span>
                </div>
                <h3 className="mt-6 text-[18px] font-medium tracking-[-0.01em] text-white">{item.title}</h3>
                <p className="mt-2 text-[14px] leading-6 text-muted">{item.body}</p>
              </li>
            );
          })}
        </ol>
      </section>

      <section aria-labelledby="protections" className="grid gap-10 lg:grid-cols-[minmax(0,0.82fr)_minmax(0,1.18fr)] lg:items-start lg:gap-14">
        <div>
          <div className="flex items-center gap-3">
            <span className="font-mono text-[11px] text-muted">02</span>
            <span className="h-px w-8 bg-line" aria-hidden="true" />
            <p className="text-[11px] font-medium uppercase tracking-[0.8px] text-muted">Built for the messy middle</p>
          </div>
          <h2
            id="protections"
            className="mt-4 text-[2rem] font-normal leading-[1.15] tracking-[-0.03em] text-white"
          >
            Clear rules before money moves.
          </h2>
          <p className="mt-4 max-w-[48ch] text-[15px] leading-7 text-muted">
            Every deal records its price, ship window, confirm window, and arbiter up front. Both sides see the
            same terms and the same next step.
          </p>
          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <Link to="/create" className={`${buttonPrimary} w-full sm:w-auto`}>
              Start a deal
            </Link>
            <Link to="/help" className={`${buttonSecondary} w-full sm:w-auto`}>
              How to try each role
            </Link>
          </div>
        </div>

        <ul className="card-raised divide-y divide-line overflow-hidden">
          {PROTECTIONS.map((item) => {
            const Icon = item.icon;
            const iconClass =
              item.tone === "danger"
                ? "border-brand/25 bg-ember text-[#ffc2c2]"
                : "border-line bg-surface-2 text-mist";
            return (
              <li key={item.tag} className="flex items-start gap-4 p-5 sm:p-6">
                <span
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border ${iconClass}`}
                >
                  <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-[16px] font-medium text-white">{item.title}</h3>
                    <span className="rounded-md border border-line bg-surface-2 px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.04em] text-muted">
                      {item.tag}
                    </span>
                  </div>
                  <p className="mt-2 text-[13px] leading-6 text-muted">{item.body}</p>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="live-demo">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-[620px]">
            <div className="flex items-center gap-3">
              <span className="font-mono text-[11px] text-muted">03</span>
              <span className="h-px w-8 bg-line" aria-hidden="true" />
              <p className="text-[11px] font-medium uppercase tracking-[0.8px] text-muted">Live on testnet</p>
            </div>
            <h2
              id="live-demo"
              className="mt-4 text-[2rem] font-normal leading-[1.15] tracking-[-0.03em] text-white"
            >
              Five seeded deals to try.
            </h2>
            <p className="mt-3 text-[15px] leading-7 text-muted">
              Real testnet records showing every state: open, payment held, shipped, and disputed. Open one to see
              its terms and available actions.
            </p>
          </div>
          <Link
            to="/demo"
            className="inline-flex min-h-11 shrink-0 items-center gap-1.5 text-[13px] font-medium text-mist transition-colors hover:text-brand"
          >
            Open judge view
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {SEEDED_DEALS.map((deal) => (
            <Link
              key={deal.id}
              to={`/deal/${deal.id}`}
              className="card-surface group block p-4 transition-colors hover:border-[#545557] hover:bg-white/[0.015]"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] text-muted">#{deal.id}</span>
                <StatusBadge status={deal.status} />
              </div>
              <h3 className="mt-3 line-clamp-2 min-h-10 text-[14px] font-medium leading-5 text-white">
                {deal.title}
              </h3>
              <div className="mt-4 flex items-center justify-between border-t border-line/70 pt-3">
                <span className="font-mono text-[12px] text-mist">5 XLM</span>
                <ArrowUpRight
                  className="h-4 w-4 text-muted transition-colors group-hover:text-white"
                  aria-hidden="true"
                />
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="card-raised overflow-hidden p-6 sm:p-8">
        <div className="flex flex-col gap-7 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex max-w-[700px] items-start gap-4">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-warning/25 bg-warning-soft text-warning">
              <FlaskConical className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-[11px] font-medium uppercase tracking-[0.8px] text-muted">
                Testnet / hackathon build
              </p>
              <h2 className="mt-2 text-[1.75rem] font-normal leading-tight tracking-[-0.03em] text-white">
                Try the full flow without real money.
              </h2>
              <p className="mt-2 text-[14px] leading-6 text-muted">
                Escrowa is a hackathon demo on Stellar Testnet. Create a short demo deal, fund it, ship it, and
                confirm delivery. All balances are demo XLM.
              </p>
            </div>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row lg:shrink-0">
            <Link to="/create" className={`${buttonPrimary} w-full sm:w-auto`}>
              Create a deal
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link to="/demo" className={`${buttonSecondary} w-full sm:w-auto`}>
              See live demo deals
            </Link>
          </div>
        </div>
        <p className="mt-6 flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-line pt-4 font-mono text-[11px] text-muted">
          <span>Contract {shortenAddress(config.contractId, 8, 8)}</span>
          <span className="text-smoke" aria-hidden="true">
            |
          </span>
          <a
            href={explorerContractUrl(config)}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-11 items-center gap-1 text-mist transition-colors hover:text-brand sm:min-h-8"
          >
            Inspect on Stellar Expert
            <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
          </a>
        </p>
      </section>
    </div>
  );
}
