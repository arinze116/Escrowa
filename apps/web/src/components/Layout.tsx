import { CircleHelp, Gift, House, LayoutList, PlusCircle } from "lucide-react";
import { useEffect, type ReactNode } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";

import { Logo } from "@/components/Logo";
import { NetworkWarning } from "@/components/NetworkWarning";
import { TestnetBanner } from "@/components/TestnetBanner";
import { ThemeToggle } from "@/components/ThemeToggle";
import { WalletButton } from "@/components/WalletButton";
import { useConfig } from "@/context/ConfigContext";
import { explorerContractUrl } from "@/lib/config";

const NAV_ITEMS = [
  { to: "/", label: "Home", icon: House, end: true },
  { to: "/create", label: "Create deal", shortLabel: "Create", icon: PlusCircle },
  { to: "/dashboard", label: "Dashboard", shortLabel: "Deals", icon: LayoutList },
  { to: "/demo", label: "Demo", icon: Gift },
  { to: "/help", label: "Help", icon: CircleHelp },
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

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <ScrollToTop />
      <a
        href="#main-content"
        className="sr-only z-50 rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-on-brand focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Skip to content
      </a>

      <div className="sticky top-0 z-30">
        <TestnetBanner />
        <NetworkWarning />
        <header className="border-b border-line bg-surface">
          <div className="mx-auto flex h-16 max-w-[1120px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
            <Link to="/" className="flex min-h-11 items-center gap-2.5 rounded-lg" aria-label="Escrowa home">
              <Logo className="h-8 w-8" />
              <span className="text-lg font-bold tracking-tight text-ink">Escrowa</span>
            </Link>

            <nav aria-label="Primary" className="hidden items-center gap-1 md:flex">
              {NAV_ITEMS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={"end" in item ? item.end : false}
                  className={({ isActive }) =>
                    `inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-medium transition-colors ${
                      isActive ? "bg-brand-soft text-brand" : "text-muted hover:bg-surface-2 hover:text-ink"
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>

            <div className="flex items-center gap-2">
              <ThemeToggle />
              <WalletButton />
            </div>
          </div>
        </header>
      </div>

      <main id="main-content" className="mx-auto w-full max-w-[1120px] flex-1 px-4 py-6 pb-28 sm:px-6 sm:py-8 md:pb-10 lg:px-8">
        {children}
      </main>

      <footer className="hidden border-t border-line bg-surface md:block">
        <div className="mx-auto flex max-w-[1120px] flex-wrap items-center justify-between gap-3 px-4 py-6 text-sm text-muted sm:px-6 lg:px-8">
          <p>Escrowa · payment held safely until delivery is confirmed · Stellar testnet only</p>
          <div className="flex items-center gap-4">
            <Link to="/help" className="font-medium text-brand hover:underline">
              Help
            </Link>
            <a
              href={explorerContractUrl(config)}
              target="_blank"
              rel="noreferrer"
              className="font-medium text-brand hover:underline"
            >
              Contract on explorer
            </a>
          </div>
        </div>
      </footer>

      <nav
        aria-label="Mobile navigation"
        className="safe-bottom fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-line bg-surface md:hidden"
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
                `flex min-h-14 flex-col items-center justify-center gap-0.5 px-1 text-[11px] font-medium transition-colors ${
                  isActive ? "text-brand" : "text-muted"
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
