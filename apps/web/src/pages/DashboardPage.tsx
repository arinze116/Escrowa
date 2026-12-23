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
  const { address, isChecking, isConnecting, isVarialInApp, isCorrectNetwork, connect, refreshNetwork } =
    useWallet();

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
      <div className="mx-auto max-w-5xl">
        <h1 className="type-h2 text-white">Your deals</h1>
        <p className="type-body mt-3 max-w-[52ch] text-muted">
          Connect your wallet to see the deals you&apos;re selling, buying, or arbitrating.
        </p>
        <div className={`${cardClass} mt-7 flex items-center gap-3 p-5`} role="status" aria-live="polite">
          <Loader2 className="h-4 w-4 shrink-0 animate-spin text-mist" aria-hidden="true" />
          <div>
            <p className="text-sm font-medium text-white">Checking for your wallet…</p>
            <p className="type-small text-muted">Looking for your selected Stellar wallet.</p>
          </div>
        </div>
      </div>
    );
  }

  if (!address) {
    return (
      <div className="mx-auto max-w-5xl">
        <h1 className="type-h2 text-white">Your deals</h1>
        <p className="type-body mt-3 max-w-[52ch] text-muted">
          Connect your wallet to see the deals you&apos;re selling, buying, or arbitrating.
        </p>
        <div className={`${cardClass} mt-7 p-5`}>
          <div>
            <h2 className="type-h3 text-white">Connect your testnet wallet</h2>
            <p className="type-small mt-1 text-muted">
              {isVarialInApp
                ? "You're inside the Varial mobile app. Use WalletConnect if it is enabled on this deployment, or open Escrowa in a desktop browser with the Varial extension. You can also try Albedo or xBull and allow popups."
                : "Choose any supported Stellar wallet on Testnet, like Varial (formerly Freighter), xBull, Albedo, LOBSTR, or Hana. Use the same wallet you used to create or fund a deal."}
            </p>
          </div>
          {connectError ? <ErrorAlert className="mt-3">{connectError}</ErrorAlert> : null}
          <button
            type="button"
            onClick={() => void handleConnect()}
            disabled={isConnecting}
            className={`${buttonPrimary} mt-5 w-full sm:w-auto`}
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
    <div className="mx-auto max-w-5xl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="type-h2 text-white">Your deals</h1>
          <p className="mt-2 text-[13px] text-muted">
            Connected as <span className="font-mono text-mist">{shortenAddress(address, 6, 6)}</span>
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

      <div className="no-scrollbar mt-7 overflow-x-auto pb-1">
        <div
          role="tablist"
          aria-label="Deal roles"
          className="inline-flex min-w-max items-center gap-1 rounded-full border border-line-soft bg-surface p-1"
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
                className={`inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full px-4 text-[13px] font-medium transition-colors duration-150 ${
                  selected
                    ? "bg-graphite text-white"
                    : "text-muted hover:text-ink"
                }`}
              >
                {item.label}
                {typeof count === "number" ? (
                  <span
                    className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] ${
                      selected ? "bg-white/10 text-mist" : "bg-surface-2 text-muted"
                    }`}
                  >
                    {count}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </div>

      <div
        id={`dashboard-panel-${tab}`}
        role="tabpanel"
        aria-labelledby={`dashboard-tab-${tab}`}
        className="mt-6"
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
          <div className={`${cardClass} p-6 text-center sm:p-8`}>
            <h2 className="type-h3 text-white">{emptyCopy.title}</h2>
            <p className="type-small mx-auto mt-2 max-w-[46ch] text-muted">{emptyCopy.body}</p>
            <Link to={emptyCopy.to} className={`${buttonPrimary} mt-5 w-full sm:w-auto`}>
              {emptyCopy.cta}
            </Link>
          </div>
        )}

        {tab === "arbitrating" ? (
          <p className="type-small mt-5 text-muted">
            This tab checks every deal created by the contract and shows the ones assigned to your wallet as
            arbiter.
          </p>
        ) : null}
      </div>
    </div>
  );
}
