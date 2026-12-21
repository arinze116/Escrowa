import {
  ArrowRight,
  Clock,
  Package,
  Scale,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import { Link } from "react-router-dom";

import { DealTimeline } from "@/components/DealTimeline";
import { StatusBadge } from "@/components/StatusBadge";
import { useConfig } from "@/context/ConfigContext";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { explorerContractUrl } from "@/lib/config";
import { buttonPrimary, buttonSecondary, cardClass } from "@/lib/styles";

const EXAMPLE_STEPS = [
  { label: "Created", state: "complete" as const },
  { label: "Funded", state: "current" as const },
  { label: "Shipped", state: "upcoming" as const },
  { label: "Released", state: "upcoming" as const },
];

const PROTECTIONS = [
  {
    icon: ShieldCheck,
    title: "For buyers",
    body: "Your payment is held safely. It only goes to the seller after you confirm delivery — or if you don't act before a timeout.",
  },
  {
    icon: Wallet,
    title: "For sellers",
    body: "Share one link instead of chasing transfers. Once the buyer pays, the money is already reserved for the deal.",
  },
  {
    icon: Scale,
    title: "When something goes wrong",
    body: "If the item never ships or doesn't match, the buyer can reclaim the payment or ask the assigned arbiter to decide.",
  },
];

export function LandingPage() {
  useDocumentTitle("Payment held safely for social commerce");
  const config = useConfig();

  return (
    <div className="space-y-14 sm:space-y-20">
      <section className="grid items-center gap-8 lg:grid-cols-[7fr_5fr] lg:gap-12">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand">
            Escrow for social commerce
          </p>
          <h1 className="text-balance mt-3 text-4xl font-bold leading-[1.05] tracking-tight text-ink sm:text-5xl lg:text-[3.5rem]">
            Get paid without trusting a stranger.
          </h1>
          <p className="text-pretty mt-4 max-w-[56ch] text-lg text-muted">
            Escrowa holds a buyer&apos;s payment safely until delivery is confirmed. If something goes
            wrong, a timeout or a fair arbiter decision settles it.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link to="/create" className={buttonPrimary}>
              Create a deal
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link to="/demo" className={buttonSecondary}>
              See demo deals
            </Link>
          </div>
          <p className="mt-4 flex items-start gap-2 text-sm text-muted">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
            Works with Varial (formerly Freighter) on Stellar Testnet. Demo money only.
          </p>
        </div>

        <aside aria-label="Example deal preview" className={`${cardClass} p-4 sm:p-6`}>
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-muted">Example deal</span>
            <StatusBadge status="Funded" />
          </div>
          <h2 className="mt-3 text-lg font-semibold text-ink">Handmade leather bag</h2>
          <p className="mt-1 font-mono text-3xl font-semibold tabular tracking-tight text-ink">5 XLM</p>
          <p className="mt-2 text-sm text-muted">
            The buyer&apos;s payment is held safely until delivery is confirmed.
          </p>
          <div className="mt-5 border-t border-line pt-4">
            <DealTimeline steps={EXAMPLE_STEPS} />
          </div>
          <div className="mt-5 flex items-center justify-between gap-2 rounded-lg bg-surface-2 px-3 py-2 text-xs text-muted">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              Ship within 1 day
            </span>
            <span className="font-mono">Deal #example</span>
          </div>
        </aside>
      </section>

      <section aria-labelledby="how-it-works">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand">How it works</p>
        <h2 id="how-it-works" className="mt-2 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
          Three steps, one shared link.
        </h2>
        <ol className="mt-6 grid gap-6 md:grid-cols-3">
          {[
            {
              step: "01",
              title: "Create the deal",
              body: "Set the item, price, and delivery windows. Share the link in WhatsApp, Instagram, or a DM.",
            },
            {
              step: "02",
              title: "Buyer pays safely",
              body: "The buyer connects a testnet wallet and pays. The payment is held safely — not sent to the seller yet.",
            },
            {
              step: "03",
              title: "Confirm and release",
              body: "When the item arrives, the buyer confirms delivery and the seller gets paid. Timeouts and disputes have clear paths too.",
            },
          ].map((item) => (
            <li key={item.step} className="border-t-2 border-brand/30 pt-4">
              <span className="font-mono text-sm font-semibold text-brand">{item.step}</span>
              <h3 className="mt-2 text-lg font-semibold text-ink">{item.title}</h3>
              <p className="mt-1.5 text-sm text-muted">{item.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="protections" className="grid gap-8 lg:grid-cols-[5fr_7fr] lg:items-start">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand">Built for the messy middle</p>
          <h2 id="protections" className="mt-2 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            Clear rules before money moves.
          </h2>
          <p className="mt-3 max-w-[52ch] text-muted">
            Every deal records its price, ship window, confirm window, and arbiter up front. Both sides see
            the same terms and the same next step.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link to="/create" className={buttonPrimary}>
              Start a deal
            </Link>
            <Link to="/help" className={buttonSecondary}>
              How to try each role
            </Link>
          </div>
        </div>

        <ul className={`${cardClass} divide-y divide-line`}>
          {PROTECTIONS.map((item) => {
            const Icon = item.icon;
            return (
              <li key={item.title} className="flex items-start gap-4 p-4 sm:p-5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="text-base font-semibold text-ink">{item.title}</h3>
                  <p className="mt-1 text-sm text-muted">{item.body}</p>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <section className={`${cardClass} flex flex-col items-start justify-between gap-4 p-6 sm:flex-row sm:items-center sm:p-8`}>
        <div className="flex items-start gap-3">
          <Package className="mt-0.5 h-6 w-6 shrink-0 text-brand" aria-hidden="true" />
          <div>
            <h2 className="text-xl font-semibold text-ink">Try the full flow on testnet</h2>
            <p className="mt-1 text-sm text-muted">
              Create a deal with a short demo window, fund it, ship it, and confirm delivery.
            </p>
          </div>
        </div>
        <Link to="/create" className={`${buttonPrimary} shrink-0`}>
          Create a deal
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </section>

      <p className="text-center text-xs text-muted">
        Escrowa is a hackathon demo on Stellar testnet.{" "}
        <a
          href={explorerContractUrl(config)}
          target="_blank"
          rel="noreferrer"
          className="font-medium text-brand underline underline-offset-2"
        >
          View the contract on Stellar Expert
        </a>
        .
      </p>
    </div>
  );
}
