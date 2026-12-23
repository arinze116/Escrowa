import { ArrowUpRight, CircleHelp, Gift, House, LayoutList, PlusCircle } from "lucide-react";
import { useEffect, type ReactNode } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";

import { Logo } from "@/components/Logo";
import { NetworkWarning } from "@/components/NetworkWarning";
import { TestnetBanner } from "@/components/TestnetBanner";
import { WalletButton } from "@/components/WalletButton";
import { useConfig } from "@/context/ConfigContext";
import { explorerContractUrl } from "@/lib/config";
import { shortenAddress } from "@/lib/wallet";

const NAV_ITEMS = [
  { to: "/", label: "Home", icon: House, end: true },
  { to: "/create", label: "Create deal", shortLabel: "Create", icon: PlusCircle },
  { to: "/dashboard", label: "Dashboard", shortLabel: "Deals", icon: LayoutList },
  { to: "/demo", label: "Demo", icon: Gift },
  { to: "/help", label: "Help", icon: CircleHelp },
] as const;

const DESKTOP_NAV_ITEMS = [
  { to: "/create", label: "Create deal" },
  { to: "/demo", label: "Demo" },
  { to: "/dashboard", label: "Dashboard" },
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
      ? "demo deals"
      : firstDemoId === lastDemoId
        ? `deal ${firstDemoId.toString()} demo`
        : `deals ${firstDemoId.toString()}–${lastDemoId.toString()} demo`;

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <ScrollToTop />
      <a
        href="#main-content"
        className="sr-only z-50 rounded-lg bg-mist px-4 py-2 text-sm font-medium text-iron focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Skip to content
      </a>

      <div className="sticky top-0 z-30">
        <TestnetBanner />
        <NetworkWarning />
        <header className="px-3 pb-2 pt-3 sm:px-6 lg:px-8">
          <div className="glass-nav mx-auto flex h-14 max-w-[1200px] items-center justify-between gap-3 rounded-2xl px-3 sm:px-4 lg:px-8">
            <Link
              to="/"
              className="flex min-h-11 shrink-0 items-center gap-2 rounded-full pr-2"
              aria-label="Escrowa home"
            >
              <Logo className="h-6 w-6" />
              <span className="text-[17px] font-semibold tracking-[-0.03em] text-white">Escrowa</span>
            </Link>

            <nav aria-label="Primary" className="hidden items-center gap-1 md:flex">
              {DESKTOP_NAV_ITEMS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `inline-flex min-h-11 items-center rounded-full px-3.5 text-[13px] font-medium transition-colors ${
                      isActive
                        ? "bg-graphite text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.07),0_0_0_1px_rgba(255,255,255,0.06)]"
                        : "text-muted hover:bg-white/[0.04] hover:text-ink"
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>

            <div className="flex shrink-0 items-center gap-2">
              <span className="hidden items-center gap-1.5 rounded-full border border-warning/20 bg-warning-soft px-2.5 py-1 text-[11px] font-medium text-warning lg:inline-flex">
                <span className="h-1.5 w-1.5 rounded-full bg-warning" aria-hidden="true" />
                Testnet
              </span>
              <WalletButton />
            </div>
          </div>
        </header>
      </div>

      <main id="main-content" className="mx-auto w-full max-w-[1200px] flex-1 px-4 pb-12 pt-6 sm:px-6 sm:pt-8 lg:px-8">
        {children}
      </main>

      <footer className="border-t border-line/70 pb-28 pt-6 md:pb-8">
        <div className="mx-auto flex max-w-[1200px] flex-col gap-3 px-4 text-xs font-mono text-muted sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 sm:gap-x-2">
            <Logo className="h-4 w-4 shrink-0" />
            <span>Stellar testnet</span>
            <span className="hidden text-smoke sm:inline" aria-hidden="true">
              |
            </span>
            <a
              href={explorerContractUrl(config)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-11 items-center gap-1 text-muted transition-colors hover:text-ink sm:min-h-8"
            >
              Soroban {shortenAddress(config.contractId, 6, 6)}
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </a>
            <span className="hidden text-smoke sm:inline" aria-hidden="true">
              |
            </span>
            <span>1% fee</span>
            <span className="hidden text-smoke sm:inline" aria-hidden="true">
              |
            </span>
            <span>{demoMeta}</span>
          </p>
          <div className="flex items-center gap-4">
            <Link
              to="/help"
              className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full text-muted transition-colors hover:text-ink sm:min-h-8"
            >
              Help
            </Link>
            <a
              href={explorerContractUrl(config)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-11 items-center gap-1 rounded-full text-muted transition-colors hover:text-ink sm:min-h-8"
            >
              Explorer
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>
        </div>
      </footer>

      <nav
        aria-label="Mobile navigation"
        className="safe-bottom glass-nav fixed inset-x-3 bottom-3 z-40 mx-auto grid max-w-md grid-cols-5 gap-0.5 rounded-2xl p-1.5 md:hidden"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const label = "shortLabel" in item ? item.shortLabel : item.label;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={"end" in item ? item.end : false}
              className={({ isActive }) =>
                `flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl px-1 text-[11px] font-medium transition-colors ${
                  isActive
                    ? "bg-white/[0.09] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
                    : "text-muted hover:text-ink"
                }`
              }
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
              {label}
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
}
