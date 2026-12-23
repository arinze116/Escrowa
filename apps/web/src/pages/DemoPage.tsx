import { ArrowUpRight, ExternalLink, FlaskConical, RefreshCw } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { DealCard } from "@/components/DealCard";
import { ErrorAlert } from "@/components/ErrorAlert";
import { LoadingSkeleton } from "@/components/LoadingSkeleton";
import { useConfig } from "@/context/ConfigContext";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { explorerContractUrl } from "@/lib/config";
import type { NormalizedDeal } from "@/lib/deal";
import type { MappedError } from "@/lib/errors";
import { buttonPrimary, buttonSecondary } from "@/lib/styles";
import { createEscrowClient, fetchDeals, toAppError } from "@/lib/transactions";
import { shortenAddress } from "@/lib/wallet";

export function DemoPage() {
  useDocumentTitle("Demo deals");
  const config = useConfig();
  const hasDemoIds = config.demoDealIds.length > 0;
  const [deals, setDeals] = useState<NormalizedDeal[]>([]);
  const [loadedTick, setLoadedTick] = useState<number | null>(null);
  const [error, setError] = useState<MappedError | null>(null);
  const [reloadTick, setReloadTick] = useState(0);
  const loading = hasDemoIds && loadedTick !== reloadTick;

  useEffect(() => {
    if (!hasDemoIds) return;
    let cancelled = false;
    const tick = reloadTick;

    async function load() {
      try {
        const client = createEscrowClient(config);
        const list = await fetchDeals(client, config, config.demoDealIds);
        if (cancelled) return;
        list.sort((a, b) => (a.id === b.id ? 0 : a.id < b.id ? -1 : 1));
        setDeals(list);
        setError(null);
      } catch (err) {
        if (cancelled) return;
        setError(toAppError(err, config).mapped);
      } finally {
        if (!cancelled) setLoadedTick(tick);
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [config, hasDemoIds, reloadTick]);

  const openUnassigned = deals.find((deal) => deal.status === "Open" && !deal.buyer);
  const disputed = deals.find((deal) => deal.status === "Disputed");

  return (
    <div className="mx-auto max-w-5xl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="type-eyebrow flex items-center gap-2 text-muted">
            <span className="h-1.5 w-1.5 rounded-full bg-brand" aria-hidden="true" />
            Try it yourself
          </p>
          <h1 className="type-h2 mt-4 text-white">Demo deals</h1>
          <p className="type-body mt-3 max-w-[52ch] text-muted">
            These deals are live on Stellar Testnet. Open any one to see its terms, timeline, and available actions.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setReloadTick((value) => value + 1)}
          disabled={loading}
          className={buttonSecondary}
        >
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} aria-hidden="true" />
          {loading ? "Refreshing…" : "Refresh"}
        </button>
      </div>

      <section className="card-raised mt-8 overflow-hidden" aria-labelledby="judge-instructions">
        <div className="px-5 py-5 sm:px-6">
          <p className="type-eyebrow flex items-center gap-2 text-warning">
            <FlaskConical className="h-4 w-4" aria-hidden="true" />
            Start here
          </p>
          <h2 id="judge-instructions" className="type-h3 mt-2 text-white">
            For judges: use your own testnet wallet
          </h2>
          <p className="type-small mt-2 max-w-[64ch] text-muted">
            Connect Varial (formerly Freighter) at the top of the page, make sure it&apos;s on Stellar Testnet, and
            add free testnet XLM with Friendbot. No trustline is needed because deals use native XLM.
          </p>
        </div>

        <ul className="divide-y divide-line/80 border-t border-line/80">
          {openUnassigned ? (
            <li className="flex items-start gap-3 px-5 py-4 sm:px-6">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-graphite font-mono text-xs text-mist">
                1
              </span>
              <div className="min-w-0">
                <p className="text-sm font-medium text-white">Fund a deal yourself</p>
                <Link
                  to={`/deal/${openUnassigned.id.toString()}`}
                  className="mt-1 inline-flex min-h-11 items-center gap-1 text-sm font-medium text-mist underline decoration-line underline-offset-4 transition-colors hover:text-brand"
                >
                  Deal #{openUnassigned.id.toString()} — {openUnassigned.title}
                  <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                </Link>
                <p className="type-small text-muted">
                  This deal
                  has no reserved buyer, so your wallet can pay and try the buyer flow.
                </p>
              </div>
            </li>
          ) : null}

          {disputed ? (
            <li className="flex items-start gap-3 px-5 py-4 sm:px-6">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-graphite font-mono text-xs text-mist">
                2
              </span>
              <div className="min-w-0">
                <p className="text-sm font-medium text-white">Resolve a dispute</p>
                <p className="type-small mt-1 text-muted">
                  Deal #{disputed.id.toString()} is assigned to the demo arbiter wallet{" "}
                  <span className="font-mono text-[12px] text-mist">{shortenAddress(disputed.arbiter, 6, 6)}</span>.
                  Only that wallet can choose “Pay seller” or “Refund buyer”.
                </p>
              </div>
            </li>
          ) : null}

          <li className="flex items-start gap-3 px-5 py-4 sm:px-6">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-graphite font-mono text-xs text-mist">
              {openUnassigned && disputed ? 3 : openUnassigned || disputed ? 2 : 1}
            </span>
            <div className="min-w-0">
              <p className="text-sm font-medium text-white">Create your own</p>
              <p className="type-small mt-1 text-muted">
                Use{" "}
                <Link
                  to="/create"
                  className="font-medium text-mist underline decoration-line underline-offset-4 transition-colors hover:text-brand"
                >
                  Create a deal
                </Link>{" "}
                with Demo timing turned on to test countdowns and timeouts in about a minute.
              </p>
            </div>
          </li>
        </ul>

        <div className="flex flex-col gap-2 border-t border-line/80 px-5 py-5 sm:flex-row sm:px-6">
          <Link to="/help" className={`${buttonPrimary} w-full sm:w-auto`}>
            Step-by-step wallet help
          </Link>
          <a
            href={explorerContractUrl(config)}
            target="_blank"
            rel="noreferrer"
            className={`${buttonSecondary} w-full sm:w-auto`}
          >
            Contract on explorer
            <ExternalLink className="h-4 w-4" aria-hidden="true" />
          </a>
        </div>
      </section>

      <div className="mt-12">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="type-h3 text-white">Seeded deals</h2>
            <p className="type-mono mt-1 text-muted">
              {deals.length > 0 ? `${deals.length} live records` : "Live on Stellar Testnet"} · sorted by deal ID
            </p>
          </div>
        </div>

        {loading && deals.length === 0 ? (
          <LoadingSkeleton rows={4} label="Loading demo deals" />
        ) : error ? (
          <ErrorAlert
            title="We couldn't load the demo deals"
            action={
              <button
                type="button"
                onClick={() => setReloadTick((value) => value + 1)}
                className={buttonPrimary}
              >
                Try again
              </button>
            }
          >
            {error.message}
          </ErrorAlert>
        ) : !hasDemoIds ? (
          <ErrorAlert kind="info" title="No demo deals configured">
            Set <code className="font-mono">VITE_DEMO_DEAL_IDS</code> to a comma-separated list of deal IDs to show
            them here.
          </ErrorAlert>
        ) : deals.length === 0 ? (
          <div className="card-surface p-8 text-center text-[13px] leading-6 text-muted">
            None of the configured demo deals were found on testnet. They may have been removed after a testnet reset.
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {deals.map((deal) => (
              <div
                key={deal.id.toString()}
                className={openUnassigned?.id === deal.id ? "sm:col-span-2" : undefined}
              >
                <DealCard deal={deal} />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
