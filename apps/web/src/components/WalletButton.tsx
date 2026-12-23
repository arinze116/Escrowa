import { Loader2, Wallet, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";

import { CopyButton } from "@/components/CopyButton";
import { ErrorAlert } from "@/components/ErrorAlert";
import { useWallet } from "@/context/WalletContext";
import { mapError } from "@/lib/errors";
import { buttonPrimary, buttonQuiet, buttonSecondary } from "@/lib/styles";
import { shortenAddress } from "@/lib/wallet";

export function WalletButton() {
  const {
    address,
    isChecking,
    isConnecting,
    isAvailable,
    isCorrectNetwork,
    networkName,
    networkError,
    connect,
    disconnect,
    refreshNetwork,
  } = useWallet();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;

    function onPointerDown(event: PointerEvent) {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    }

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  async function handleConnect() {
    setError(null);
    try {
      await connect();
      setOpen(false);
    } catch (err) {
      setError(mapError(err).message);
    }
  }

  async function handleDisconnect() {
    await disconnect();
    setError(null);
    setOpen(false);
  }

  const showInstallHint =
    isAvailable === false ||
    Boolean(error && /internal error|not installed|extension|unavailable/i.test(error));

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-controls="wallet-panel"
        className={`${address ? buttonSecondary : buttonPrimary} max-w-[9.5rem] px-3 sm:max-w-[11rem] sm:px-3.5`}
      >
        {isConnecting ? (
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        ) : address ? (
          <span
            className={`h-2 w-2 shrink-0 rounded-full ${
              isCorrectNetwork && !networkError ? "bg-success" : "bg-brand"
            }`}
            aria-hidden="true"
          />
        ) : (
          <Wallet className="h-4 w-4 shrink-0" aria-hidden="true" />
        )}
        <span className="truncate font-mono text-xs sm:text-[13px]">
          {isConnecting ? (
            "Connecting…"
          ) : address ? (
            shortenAddress(address)
          ) : (
            <>
              <span className="sm:hidden">Connect</span>
              <span className="hidden sm:inline">Connect wallet</span>
            </>
          )}
        </span>
      </button>

      {open ? (
        <div
          id="wallet-panel"
          role="dialog"
          aria-label="Wallet"
          className="popover-in absolute right-0 z-40 mt-2 w-[min(20rem,calc(100vw-2rem))] rounded-xl border border-line bg-surface p-4 shadow-[0_12px_32px_rgba(0,0,0,0.45)]"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-medium text-white">Wallet</h2>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                triggerRef.current?.focus();
              }}
              aria-label="Close wallet menu"
              className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border border-line text-muted transition-colors hover:bg-white/[0.05] hover:text-white"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {address ? (
            <div className="mt-3 space-y-3">
              <div className="border-t border-line-soft pt-3">
                <p className="text-xs text-muted">Address</p>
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
                  Check network again
                </button>
              </div>

              <button type="button" onClick={() => void handleDisconnect()} className={`${buttonSecondary} w-full`}>
                Disconnect
              </button>
            </div>
          ) : (
            <div className="mt-3 space-y-3">
              <p className="text-sm leading-6 text-muted">
                Connect Varial (formerly Freighter) on Stellar Testnet to create, fund, or manage a deal.
              </p>
              {isChecking ? (
                <p className="flex items-center gap-2 text-sm text-muted">
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Checking for a wallet extension…
                </p>
              ) : (
                <button
                  type="button"
                  onClick={() => void handleConnect()}
                  disabled={isConnecting}
                  className={`${buttonPrimary} w-full`}
                >
                  {isConnecting ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Wallet className="h-4 w-4" aria-hidden="true" />
                  )}
                  {isConnecting ? "Waiting for wallet approval…" : "Connect with Varial"}
                </button>
              )}

              {error ? <ErrorAlert>{error}</ErrorAlert> : null}

              {showInstallHint ? (
                <p className="text-[13px] leading-5 text-muted">
                  The Varial (Freighter) extension was not detected.{" "}
                  <a
                    href="https://varialwallet.com/"
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium text-mist underline decoration-line underline-offset-4 transition-colors duration-150 hover:text-white"
                  >
                    Install Varial
                  </a>{" "}
                  and refresh this page, or read{" "}
                  <Link
                    to="/help"
                    className="font-medium text-mist underline decoration-line underline-offset-4 transition-colors duration-150 hover:text-white"
                    onClick={() => setOpen(false)}
                  >
                    wallet setup help
                  </Link>
                  .
                </p>
              ) : (
                <Link
                  to="/help"
                  onClick={() => setOpen(false)}
                  className="inline-flex min-h-11 items-center text-[13px] font-medium text-mist underline decoration-line underline-offset-4 transition-colors duration-150 hover:text-white"
                >
                  Wallet setup help
                </Link>
              )}
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
