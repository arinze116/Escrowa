import { Loader2, RefreshCw, Wallet } from "lucide-react";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Link } from "react-router-dom";

import { DealCard } from "@/components/DealCard";
import { ErrorAlert } from "@/components/ErrorAlert";
import { LoadingSkeleton } from "@/components/LoadingSkeleton";
import { useConfig } from "@/context/ConfigContext";
import { useWallet } from "@/context/WalletContext";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import type { NormalizedDeal } from "@/lib/deal";
import { mapError, type MappedError } from "@/lib/errors";
import { buttonPrimary, buttonSecondary, cardClass } from "@/lib/styles";
import {
  createEscrowClient,
  fetchArbiterDeals,
  fetchDeals,
  fetchUserDeals,
  toAppError,
} from "@/lib/transactions";
import { shortenAddress } from "@/lib/wallet";

type TabId = "selling" | "buying" | "arbitrating";

const TABS: { id: TabId; label: string }[] = [
  { id: "selling", label: "Selling" },
  { id: "buying", label: "Buying" },
  { id: "arbitrating", label: "Arbitrating" },
];

interface TabResult {
  key: string;
  list?: NormalizedDeal[];
  error?: MappedError;
}

type ResultMap = Partial<Record<TabId, TabResult>>;

const EMPTY_COPY: Record<TabId, { title: string; body: string; to: string; cta: string }> = {
  selling: {
    title: "No deals as a seller yet",
    body: "Create a deal, share the link, and track payments here as they move from open to paid.",
    to: "/create",
    cta: "Create a deal",
  },
  buying: {
    title: "No deals as a buyer yet",
    body: "Open a deal link from a seller, or fund an open demo deal to try the buyer flow.",
    to: "/demo",
    cta: "See demo deals",
  },
  arbitrating: {
    title: "No disputes assigned to this wallet",
    body: "Only the wallet set as arbiter on a deal can resolve its disputes. Try the demo deals to see how arbitration works.",
    to: "/help",
    cta: "How arbitration works",
  },
};

export function DashboardPage() {
  useDocumentTitle("Dashboard");
  const config = useConfig();
  const { address, isChecking, isConnecting, isCorrectNetwork, connect, refreshNetwork } = useWallet();

  const [tab, setTab] = useState<TabId>("selling");
  const [results, setResults] = useState<ResultMap>({});
  const [connectError, setConnectError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);
  const tabRefs = useRef<Record<TabId, HTMLButtonElement | null>>({
    selling: null,
    buying: null,
    arbitrating: null,
  });

  const requestKey = address ? `${address}:${tab}:${reloadTick}` : "";
  const tabResult = results[tab];
  const current = tabResult && tabResult.key === requestKey ? tabResult : null;
  const activeList = current?.list ?? null;
  const error = current?.error ?? null;
  const loading = Boolean(address) && current === null;

  useEffect(() => {
    if (!address) return;
    let cancelled = false;
    const key = requestKey;
    const viewer = address;

    async function load() {
      try {
        const client = createEscrowClient(config);
        let list: NormalizedDeal[];
        if (tab === "arbitrating") {
          list = await fetchArbiterDeals(client, config, viewer);
        } else {
          const ids = await fetchUserDeals(client, config, viewer);
          const fetched = await fetchDeals(client, config, ids);
          list = fetched.filter((deal) =>
            tab === "selling" ? deal.seller === viewer : deal.buyer === viewer,
          );
        }
        if (cancelled) return;
        list.sort((a, b) => (a.id === b.id ? 0 : a.id > b.id ? -1 : 1));
        setResults((previous) => ({ ...previous, [tab]: { key, list } }));
      } catch (err) {
        if (cancelled) return;
        setResults((previous) => ({
          ...previous,
          [tab]: { key, error: toAppError(err, config).mapped },
        }));
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [address, tab, config, requestKey]);

  async function handleConnect() {
    setConnectError(null);
    try {
      await connect();
    } catch (err) {
      setConnectError(mapError(err).message);
    }
  }

  function handleTabKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let nextIndex: number | null = null;
    if (event.key === "ArrowRight") nextIndex = (index + 1) % TABS.length;
    else if (event.key === "ArrowLeft") nextIndex = (index - 1 + TABS.length) % TABS.length;
    else if (event.key === "Home") nextIndex = 0;
    else if (event.key === "End") nextIndex = TABS.length - 1;
    if (nextIndex === null) return;
    event.preventDefault();
    const nextTab = TABS[nextIndex];
    setTab(nextTab.id);
    tabRefs.current[nextTab.id]?.focus();
  }

  if (isChecking && !address) {
    return (
      <div className="mx-auto max-w-xl">
        <h1 className="text-3xl font-bold tracking-tight text-ink sm:text-4xl">Your deals</h1>
        <p className="mt-2 text-muted">
          Connect your wallet to see the deals you&apos;re selling, buying, or arbitrating.
        </p>
        <div className={`${cardClass} mt-5 flex items-center gap-3 p-5`} role="status" aria-live="polite">
          <Loader2 className="h-5 w-5 shrink-0 animate-spin text-brand" aria-hidden="true" />
          <div>
            <p className="font-semibold text-ink">Checking for your wallet…</p>
            <p className="text-sm text-muted">Looking for the Varial (formerly Freighter) extension.</p>
          </div>
        </div>
      </div>
    );
  }

  if (!address) {
    return (
      <div className="mx-auto max-w-xl">
        <h1 className="text-3xl font-bold tracking-tight text-ink sm:text-4xl">Your deals</h1>
        <p className="mt-2 text-muted">
          Connect your wallet to see the deals you&apos;re selling, buying, or arbitrating.
        </p>
        <div className={`${cardClass} mt-5 p-5`}>
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand">
              <Wallet className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-base font-semibold text-ink">Connect your testnet wallet</h2>
              <p className="mt-1 text-sm text-muted">
                Varial (formerly Freighter) works on desktop browsers. Use the same wallet you used to create or
                fund a deal.
              </p>
            </div>
          </div>
          {connectError ? <ErrorAlert className="mt-3">{connectError}</ErrorAlert> : null}
          <button
            type="button"
            onClick={() => void handleConnect()}
            disabled={isConnecting}
            className={`${buttonPrimary} mt-4 w-full sm:w-auto`}
          >
            {isConnecting ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Wallet className="h-4 w-4" aria-hidden="true" />
            )}
            {isConnecting ? "Waiting for wallet approval…" : "Connect wallet"}
          </button>
        </div>
      </div>
    );
  }

  const emptyCopy = EMPTY_COPY[tab];

  return (
    <div className="mx-auto max-w-4xl">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand">Your wallet</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-ink sm:text-4xl">Your deals</h1>
          <p className="mt-1 font-mono text-sm text-muted">{shortenAddress(address, 6, 6)}</p>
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

      {!isCorrectNetwork ? (
        <ErrorAlert
          kind="warning"
          className="mt-4"
          title="Your wallet isn't on Testnet"
          action={
            <button type="button" onClick={() => void refreshNetwork()} className={buttonSecondary}>
              Check network again
            </button>
          }
        >
          You can browse your deals here, but you&apos;ll need to switch your wallet to Stellar Testnet to take
          actions.
        </ErrorAlert>
      ) : null}

      <div
        role="tablist"
        aria-label="Deal roles"
        className="mt-6 flex gap-1 overflow-x-auto border-b border-line"
      >
        {TABS.map((item, index) => {
          const selected = tab === item.id;
          const candidate = results[item.id];
          const count =
            address && candidate?.key.startsWith(`${address}:${item.id}:`) ? candidate.list?.length : undefined;
          return (
            <button
              key={item.id}
              ref={(node) => {
                tabRefs.current[item.id] = node;
              }}
              id={`dashboard-tab-${item.id}`}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={`dashboard-panel-${item.id}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => setTab(item.id)}
              onKeyDown={(event) => handleTabKeyDown(event, index)}
              className={`inline-flex min-h-11 shrink-0 items-center gap-2 rounded-t-lg px-4 text-sm font-semibold transition-colors ${
                selected
                  ? "border-b-2 border-brand text-brand"
                  : "border-b-2 border-transparent text-muted hover:text-ink"
              }`}
            >
              {item.label}
              {typeof count === "number" ? (
                <span className={`rounded px-1.5 py-0.5 text-xs ${selected ? "bg-brand-soft text-brand" : "bg-surface-2 text-muted"}`}>
                  {count}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      <div
        id={`dashboard-panel-${tab}`}
        role="tabpanel"
        aria-labelledby={`dashboard-tab-${tab}`}
        className="mt-5"
      >
        {loading ? (
          <LoadingSkeleton rows={3} label={`Loading ${tab} deals`} />
        ) : error ? (
          <ErrorAlert
            title="We couldn't load your deals"
            action={
              <button type="button" onClick={() => setReloadTick((value) => value + 1)} className={buttonPrimary}>
                Try again
              </button>
            }
          >
            {error.message}
          </ErrorAlert>
        ) : activeList && activeList.length > 0 ? (
          <div className="grid gap-3 sm:grid-cols-2">
            {activeList.map((deal) => (
              <DealCard key={deal.id.toString()} deal={deal} viewerAddress={address} />
            ))}
          </div>
        ) : (
          <div className={`${cardClass} p-6 text-center`}>
            <h2 className="text-base font-semibold text-ink">{emptyCopy.title}</h2>
            <p className="mx-auto mt-1 max-w-[46ch] text-sm text-muted">{emptyCopy.body}</p>
            <Link to={emptyCopy.to} className={`${buttonPrimary} mt-4`}>
              {emptyCopy.cta}
            </Link>
          </div>
        )}

        {tab === "arbitrating" ? (
          <p className="mt-4 text-xs text-muted">
            This tab checks every deal created by the contract and shows the ones assigned to your wallet as
            arbiter.
          </p>
        ) : null}
      </div>
    </div>
  );
}
