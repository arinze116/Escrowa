import { Loader2, RefreshCw, Wallet, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";

import { CopyButton } from "@/components/CopyButton";
import { ErrorAlert } from "@/components/ErrorAlert";
import { useWallet } from "@/context/WalletContext";
import { mapError } from "@/lib/errors";
import { buttonPrimary, buttonQuiet, buttonSecondary } from "@/lib/styles";
import {
  getVarialMobileGuidance,
  listSupportedWallets,
  shortenAddress,
  type WalletOption,
} from "@/lib/wallet";

const IN_APP_WALLET_HINTS: Record<string, string> = {
  albedo: "opens a popup or tab",
  xbull: "opens a popup",
  ghostsig: "opens a popup",
  "hot-wallet": "opens the HOT Wallet app",
  ledger: "connects over USB",
  fordefi: "opens a popup",
};

function walletHint(wallet: WalletOption): string {
  return IN_APP_WALLET_HINTS[wallet.id.toLowerCase()] ?? "connects in this browser";
}

export function WalletButton() {
  const {
    address,
    walletName,
    isConnecting,
    isVarialInApp,
    isWalletConnectConfigured,
    isCorrectNetwork,
    networkUnsupported,
    networkName,
    networkError,
    connect,
    connectWallet,
    connectWithPicker,
    disconnect,
    refreshNetwork,
  } = useWallet();

  const [panelOpen, setPanelOpen] = useState(false);
  const [guidanceOpen, setGuidanceOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [otherWallets, setOtherWallets] = useState<WalletOption[] | null>(null);
  const loadingWallets = otherWallets === null;
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const guidanceRef = useRef<HTMLDivElement>(null);

  const guidance = getVarialMobileGuidance({
    isVarialInApp,
    walletConnectConfigured: isWalletConnectConfigured,
  });

  useEffect(() => {
    if (!panelOpen) return;

    function onPointerDown(event: PointerEvent) {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setPanelOpen(false);
      }
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setPanelOpen(false);
        triggerRef.current?.focus();
      }
    }

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [panelOpen]);

  useEffect(() => {
    if (!guidanceOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const dialog = guidanceRef.current;
    const focusTarget = dialog?.querySelector<HTMLElement>("[data-autofocus]");
    focusTarget?.focus();

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setGuidanceOpen(false);
        triggerRef.current?.focus();
        return;
      }
      if (event.key !== "Tab" || !dialog) return;
      const focusable = Array.from(
        dialog.querySelectorAll<HTMLElement>('button, [href], input, [tabindex]:not([tabindex="-1"])'),
      ).filter((element) => !element.hasAttribute("disabled"));
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [guidanceOpen]);

  useEffect(() => {
    if (!guidanceOpen || otherWallets !== null) return;
    let cancelled = false;

    void listSupportedWallets()
      .then((wallets) => {
        if (cancelled) return;
        const preferred = ["albedo", "xbull"];
        const available = wallets
          .filter((wallet) => wallet.isAvailable && wallet.id !== "varial" && wallet.id !== "wallet_connect")
          .sort((a, b) => {
            const aIndex = preferred.indexOf(a.id);
            const bIndex = preferred.indexOf(b.id);
            if (aIndex !== -1 || bIndex !== -1) {
              return (aIndex === -1 ? Number.MAX_SAFE_INTEGER : aIndex) - (bIndex === -1 ? Number.MAX_SAFE_INTEGER : bIndex);
            }
            return a.name.localeCompare(b.name);
          });
        setOtherWallets(available);
      })
      .catch(() => {
        if (!cancelled) setOtherWallets([]);
      });

    return () => {
      cancelled = true;
    };
  }, [guidanceOpen, otherWallets]);

  async function runConnection(choice: "picker" | "walletconnect" | string) {
    setError(null);
    try {
      if (choice === "picker") {
        await connectWithPicker();
      } else if (choice === "walletconnect") {
        await connectWallet("wallet_connect");
      } else {
        await connectWallet(choice);
      }
      setPanelOpen(false);
      setGuidanceOpen(false);
    } catch (err) {
      const message = mapError(err).message;
      setError(message);
      if (guidanceOpen) return;
      setPanelOpen(true);
    }
  }

  async function handleTriggerClick() {
    if (address) {
      setError(null);
      setPanelOpen((value) => !value);
      return;
    }

    if (isVarialInApp) {
      setError(null);
      setGuidanceOpen(true);
      return;
    }

    await runConnection("picker");
  }

  async function handleConnectFromPanel() {
    setError(null);
    try {
      await connect();
      setPanelOpen(false);
    } catch (err) {
      setError(mapError(err).message);
    }
  }

  async function handleDisconnect() {
    await disconnect();
    setError(null);
    setPanelOpen(false);
    setGuidanceOpen(false);
  }

  function openInAppGuidance() {
    setError(null);
    setPanelOpen(false);
    setGuidanceOpen(true);
  }

  return (
    <div ref={rootRef} className="relative shrink-0">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => void handleTriggerClick()}
        disabled={isConnecting}
        aria-expanded={address ? panelOpen : undefined}
        aria-haspopup={address ? "dialog" : undefined}
        aria-controls={address && panelOpen ? "wallet-panel" : undefined}
        aria-label={
          address
            ? `Wallet ${shortenAddress(address, 4, 4)}${walletName ? `, ${walletName}` : ""}`
            : isVarialInApp
              ? "Connect wallet inside Varial"
              : "Connect wallet"
        }
        className={`${address ? buttonSecondary : buttonPrimary} min-h-11 whitespace-nowrap px-3.5 text-[13px] sm:px-4`}
      >
        {isConnecting ? (
          <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />
        ) : address ? (
          <span
            className={`h-2 w-2 shrink-0 rounded-full ${
              isCorrectNetwork && !networkError ? "bg-success" : "bg-warning"
            }`}
            aria-hidden="true"
          />
        ) : (
          <Wallet className="h-4 w-4 shrink-0" aria-hidden="true" />
        )}
        <span className="whitespace-nowrap">
          {isConnecting ? (
            "Connecting…"
          ) : address ? (
            <span className="font-mono text-xs">{shortenAddress(address, 4, 4)}</span>
          ) : (
            <>
              <span className="sm:hidden">Connect</span>
              <span className="hidden sm:inline">Connect wallet</span>
            </>
          )}
        </span>
      </button>

      {panelOpen ? (
        <div
          id="wallet-panel"
          role="dialog"
          aria-label="Wallet"
          className="popover-in absolute right-0 z-40 mt-2 w-[min(21rem,calc(100vw-2rem))] rounded-2xl border border-line bg-surface p-4"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-medium text-white">Wallet</h2>
            <button
              type="button"
              onClick={() => {
                setPanelOpen(false);
                triggerRef.current?.focus();
              }}
              aria-label="Close wallet menu"
              className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border border-line text-muted transition-colors duration-150 hover:bg-white/[0.05] hover:text-white"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {address ? (
            <div className="mt-3 space-y-3">
              <div className="border-t border-line-soft pt-3">
                <p className="text-sm font-medium text-white">{walletName ?? "Connected wallet"}</p>
                <p className="mt-1 text-xs text-muted">Address</p>
                <p className="mt-1 break-all font-mono text-xs leading-5 text-mist">{address}</p>
                <CopyButton
                  value={address}
                  label="Copy address"
                  copiedLabel="Address copied"
                  className={`${buttonQuiet} mt-1 px-0`}
                />
              </div>

              <div className="border-t border-line-soft pt-3 text-sm">
                {networkError ? (
                  <p className="text-[#ffc2c2]">{networkError}</p>
                ) : networkUnsupported ? (
                  <p className="text-pretty text-[13px] leading-5 text-muted">
                    This wallet doesn&apos;t report its network. Escrowa only asks it to sign for Stellar Testnet. Make
                    sure the wallet itself is set to Testnet.
                  </p>
                ) : isCorrectNetwork ? (
                  <p className="flex items-center gap-2 font-medium text-success">
                    <span className="h-1.5 w-1.5 rounded-full bg-success" aria-hidden="true" />
                    Stellar Testnet
                  </p>
                ) : (
                  <p className="text-[#ffc2c2]">
                    Wrong network{networkName ? `: ${networkName}` : ""}. Switch to Stellar Testnet.
                  </p>
                )}
                <button
                  type="button"
                  onClick={() => void refreshNetwork()}
                  className={`${buttonQuiet} mt-1 px-0`}
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  Check network again
                </button>
              </div>

              {error ? <ErrorAlert>{error}</ErrorAlert> : null}

              <div className="flex flex-col gap-2 border-t border-line-soft pt-3">
                <button
                  type="button"
                  onClick={() => {
                    if (isVarialInApp) openInAppGuidance();
                    else void runConnection("picker");
                  }}
                  disabled={isConnecting}
                  className={`${buttonSecondary} w-full`}
                >
                  {isConnecting ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
                  Switch wallet
                </button>
                <button
                  type="button"
                  onClick={() => void handleDisconnect()}
                  className={`${buttonSecondary} w-full`}
                >
                  Disconnect
                </button>
                <Link
                  to="/help"
                  onClick={() => setPanelOpen(false)}
                  className="inline-flex min-h-11 items-center text-[13px] font-medium text-mist underline decoration-line underline-offset-4 transition-colors duration-150 hover:text-white"
                >
                  Wallet setup help
                </Link>
              </div>
            </div>
          ) : (
            <div className="mt-3 space-y-3">
              <p className="text-sm leading-6 text-muted">
                Connect a Stellar wallet on Stellar Testnet to create, fund, or manage a deal.
              </p>
              {error ? <ErrorAlert>{error}</ErrorAlert> : null}
              <button
                type="button"
                onClick={() => void handleConnectFromPanel()}
                disabled={isConnecting}
                className={`${buttonPrimary} w-full`}
              >
                {isConnecting ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
                {isConnecting ? "Waiting for wallet approval…" : "Try connecting again"}
              </button>
              <Link
                to="/help"
                onClick={() => setPanelOpen(false)}
                className="inline-flex min-h-11 items-center text-[13px] font-medium text-mist underline decoration-line underline-offset-4 transition-colors duration-150 hover:text-white"
              >
                Wallet setup help
              </Link>
            </div>
          )}
        </div>
      ) : null}

      {guidanceOpen && guidance.show ? (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-3 pb-[calc(4.75rem+env(safe-area-inset-bottom))] backdrop-blur-[2px] sm:items-center sm:p-6"
          onPointerDown={(event) => {
            if (event.target === event.currentTarget) {
              setGuidanceOpen(false);
              triggerRef.current?.focus();
            }
          }}
        >
          <div
            ref={guidanceRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="varial-guidance-title"
            className="max-h-full w-full max-w-[26rem] overflow-y-auto rounded-2xl border border-line bg-surface p-5 sm:max-h-[90dvh] sm:p-6"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs text-muted">Varial mobile</p>
                <h2 id="varial-guidance-title" className="mt-1 text-lg font-medium tracking-[-0.01em] text-white">
                  {guidance.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  setGuidanceOpen(false);
                  triggerRef.current?.focus();
                }}
                aria-label="Close Varial mobile connection guidance"
                className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-full border border-line text-muted transition-colors duration-150 hover:bg-white/[0.05] hover:text-white"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <p className="type-small mt-3 text-pretty text-muted">{guidance.body}</p>

            {error ? <ErrorAlert className="mt-4">{error}</ErrorAlert> : null}

            {guidance.canUseWalletConnect ? (
              <div className="mt-5 border-t border-line-soft pt-4">
                <button
                  type="button"
                  data-autofocus
                  onClick={() => void runConnection("walletconnect")}
                  disabled={isConnecting}
                  className={`${buttonPrimary} w-full`}
                >
                  {isConnecting ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
                  {isConnecting ? "Waiting for WalletConnect…" : guidance.actionLabel}
                </button>
                <p className="mt-2 text-[13px] leading-5 text-muted">
                  WalletConnect opens a QR or approval screen. Approve it in your Varial mobile wallet.
                </p>
              </div>
            ) : null}

            <div className="mt-5 border-t border-line-soft pt-4">
              <h3 className="text-sm font-medium text-white">Try another wallet in this browser</h3>
              <p className="mt-1 text-[13px] leading-5 text-muted">
                Albedo and xBull open a popup or new tab. If nothing opens, allow popups for this site and try again.
              </p>
              {loadingWallets ? (
                <p className="mt-3 flex items-center gap-2 text-sm text-muted">
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Checking available wallets…
                </p>
              ) : otherWallets && otherWallets.length > 0 ? (
                <div className="mt-3 grid gap-2">
                  {otherWallets.map((wallet, index) => (
                    <button
                      key={wallet.id}
                      type="button"
                      data-autofocus={!guidance.canUseWalletConnect && index === 0 ? "" : undefined}
                      onClick={() => void runConnection(wallet.id)}
                      disabled={isConnecting}
                      className={`${buttonSecondary} w-full justify-between text-left`}
                    >
                      <span>{wallet.name}</span>
                      <span className="text-[11px] font-normal text-muted">{walletHint(wallet)}</span>
                    </button>
                  ))}
                </div>
              ) : (
                <p className="mt-3 text-[13px] leading-5 text-muted">
                  No alternate wallet is available in this browser. Open Escrowa in a desktop browser with the Varial
                  extension for the most reliable connection.
                </p>
              )}
            </div>

            <div className="mt-5 flex flex-wrap gap-x-5 gap-y-1 border-t border-line-soft pt-4 text-[13px] font-medium">
              {guidance.showDesktopFallback ? (
                <Link
                  to="/help"
                  onClick={() => setGuidanceOpen(false)}
                  className="inline-flex min-h-11 items-center text-mist underline decoration-line underline-offset-4 transition-colors duration-150 hover:text-white"
                >
                  Wallet setup help
                </Link>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
