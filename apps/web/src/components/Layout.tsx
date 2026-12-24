import { CircleHelp, ExternalLink, Gift, House, LayoutList, PlusCircle } from "lucide-react";
import { useEffect, type ReactNode } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";

import { Logo } from "@/components/Logo";
import { NetworkWarning } from "@/components/NetworkWarning";
import { WalletButton } from "@/components/WalletButton";
import { useConfig } from "@/context/ConfigContext";
import { explorerContractUrl } from "@/lib/config";
import { shortenAddress } from "@/lib/wallet";

const NAV_ITEMS = [
  { to: "/", label: "Home", icon: House, end: true },
  { to: "/dashboard", label: "Dashboard", shortLabel: "Deals", icon: LayoutList },
  { to: "/create", label: "Create deal", shortLabel: "Create", icon: PlusCircle },
  { to: "/demo", label: "Demo", icon: Gift },
  { to: "/help", label: "Help", icon: CircleHelp },
] as const;

const DESKTOP_NAV_ITEMS = [
  { to: "/", label: "Home", end: true },
  { to: "/dashboard", label: "Dashboard", end: false },
  { to: "/create", label: "Create deal", end: false },
  { to: "/demo", label: "Demo", end: false },
  { to: "/help", label: "Help", end: false },
] as const;

const FOOTER_LINKS = [
  { to: "/", label: "Home" },
  { to: "/dashboard", label: "Dashboard" },
  { to: "/create", label: "Create a deal" },
  { to: "/demo", label: "Demo deals" },
  { to: "/help", label: "Help" },
] as const;

function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [pathname]);

  return null;
}

export function Layout({ children }: { children: ReactNode }) {
  const config = useConfig();
  const firstDemoId = config.demoDealIds[0];
  const lastDemoId = config.demoDealIds[config.demoDealIds.length - 1];
  const demoMeta =
    firstDemoId === undefined || lastDemoId === undefined
      ? "Demo deals"
      : firstDemoId === lastDemoId
        ? `Demo deal ${firstDemoId.toString()}`
        : `Demo deals ${firstDemoId.toString()} to ${lastDemoId.toString()}`;

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <ScrollToTop />
      <a
        href="#main-content"
        className="sr-only z-50 rounded-lg bg-mist px-4 py-2 text-sm font-medium text-iron focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Skip to content
      </a>

      <div className="sticky top-0 z-30 bg-canvas">
        <header className="border-b border-line-soft">
          <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-2 px-4 sm:px-6 lg:px-8">
            <Link
              to="/"
              className="flex min-h-11 shrink-0 items-center gap-2 rounded-md pr-1"
              aria-label="Escrowa home"
            >
              <Logo className="h-6 w-6 shrink-0" />
              <span className="text-[17px] font-semibold leading-none tracking-[-0.02em] text-white">Escrowa</span>
            </Link>

            <nav aria-label="Primary" className="hidden items-center gap-5 md:flex lg:gap-7">
              {DESKTOP_NAV_ITEMS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `inline-flex min-h-11 items-center text-[13px] font-medium transition-colors duration-150 ${
                      isActive ? "text-white" : "text-muted hover:text-ink"
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>

            <div className="flex shrink-0 items-center gap-2 sm:gap-3">
              <span className="hidden items-center gap-1.5 text-[11px] font-medium text-warning min-[480px]:inline-flex">
                <span className="h-1.5 w-1.5 rounded-full bg-warning" aria-hidden="true" />
                Testnet
              </span>
              <WalletButton />
            </div>
          </div>
        </header>
        <NetworkWarning />
      </div>

      <main id="main-content" className="mx-auto w-full max-w-[1200px] flex-1 px-4 pb-16 pt-8 sm:px-6 sm:pt-12 lg:px-8">
        {children}
      </main>

      <footer className="border-t border-line-soft">
        <div className="footer-clearance mx-auto max-w-[1200px] px-4 pt-10 sm:px-6 lg:px-8">
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-[1.3fr_0.7fr_1fr] lg:gap-12">
            <div>
              <Link to="/" className="inline-flex min-h-11 items-center gap-2.5 rounded-md sm:min-h-9">
                <Logo className="h-5 w-5" />
                <span className="text-[15px] font-semibold tracking-[-0.02em] text-white">Escrowa</span>
              </Link>
              <p className="mt-2 max-w-[32ch] text-[13px] leading-5 text-muted">
                Payment held safely until delivery is confirmed.
              </p>
              <p className="mt-2 text-xs text-muted">Stellar testnet only. Demo XLM, not real money.</p>
            </div>

            <nav aria-label="Footer" className="flex flex-col text-[13px]">
              <p className="mb-1 text-xs text-muted">Product</p>
              {FOOTER_LINKS.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  className="inline-flex min-h-11 items-center text-mist transition-colors duration-150 hover:text-white sm:min-h-9"
                >
                  {item.label}
                </Link>
              ))}
            </nav>

            <div className="text-[13px]">
              <p className="mb-1 text-xs text-muted">Contract</p>
              <a
                href={explorerContractUrl(config)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-11 items-center gap-1.5 font-mono text-xs text-mist transition-colors duration-150 hover:text-white sm:min-h-9"
              >
                {shortenAddress(config.contractId, 6, 6)}
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
              <p className="mt-1.5 text-xs text-muted">1% fee when the seller is paid</p>
              <p className="mt-1 text-xs text-muted">{demoMeta}</p>
            </div>
          </div>
        </div>
      </footer>

      <nav
        aria-label="Mobile navigation"
        className="dock-safe fixed inset-x-0 bottom-0 z-40 border-t border-line-soft bg-surface md:hidden"
      >
        <div className="grid grid-cols-5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const label = "shortLabel" in item ? item.shortLabel : item.label;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={"end" in item ? item.end : false}
                className={({ isActive }) =>
                  `relative flex min-h-[56px] flex-col items-center justify-center gap-1 px-1 text-[11px] font-medium transition-colors duration-150 ${
                    isActive ? "text-white" : "text-muted hover:text-ink"
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <span
                      aria-hidden="true"
                      className={`absolute inset-x-5 top-0 h-0.5 rounded-full ${isActive ? "bg-mist" : "bg-transparent"}`}
                    />
                    <Icon className="h-5 w-5" aria-hidden="true" />
                    {label}
                  </>
                )}
              </NavLink>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
