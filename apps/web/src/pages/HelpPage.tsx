import { CheckCircle2, ExternalLink, Loader2, Wallet } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";

import { CopyButton } from "@/components/CopyButton";
import { ErrorAlert } from "@/components/ErrorAlert";
import { useConfig } from "@/context/ConfigContext";
import { useWallet } from "@/context/WalletContext";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { explorerContractUrl } from "@/lib/config";
import { mapError } from "@/lib/errors";
import { buttonPrimary, buttonSecondary, cardClass } from "@/lib/styles";
import { shortenAddress } from "@/lib/wallet";

const STEP_CLASS = "flex gap-3";

function StepNumber({ children }: { children: ReactNode }) {
  return (
    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-soft font-mono text-xs font-bold text-brand">
      {children}
    </span>
  );
}

export function HelpPage() {
  useDocumentTitle("Help");
  const config = useConfig();
  const { address, isConnecting, isCorrectNetwork, connect } = useWallet();
  const [connectError, setConnectError] = useState<string | null>(null);

  const friendbotUrl = address
    ? `https://friendbot.stellar.org/?addr=${encodeURIComponent(address)}`
    : "https://friendbot.stellar.org/";

  async function handleConnect() {
    setConnectError(null);
    try {
      await connect();
    } catch (err) {
      setConnectError(mapError(err).message);
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand">Getting started</p>
        <h1 className="mt-1.5 text-3xl font-bold tracking-tight text-ink sm:text-4xl">Help &amp; wallet setup</h1>
        <p className="mt-2 max-w-[60ch] text-muted">
          Everything here runs on Stellar Testnet with demo money. You need a testnet wallet and a little free
          testnet XLM to try any role.
        </p>
      </header>

      <section className={`${cardClass} p-4 sm:p-6`} aria-labelledby="wallet-setup">
        <h2 id="wallet-setup" className="text-lg font-semibold text-ink">
          Set up your wallet
        </h2>
        <ol className="mt-4 space-y-5">
          <li className={STEP_CLASS}>
            <StepNumber>1</StepNumber>
            <div>
              <h3 className="font-semibold text-ink">Install Varial (formerly Freighter)</h3>
              <p className="mt-1 text-sm text-muted">
                Escrowa connects to the Varial browser extension, which uses the Freighter wallet API. Install it
                for Chrome, Brave, Firefox, or Edge, then refresh this page.
              </p>
              <div className="mt-2 flex flex-wrap gap-3 text-sm font-semibold">
                <a
                  href="https://varialwallet.com/"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-brand underline underline-offset-2"
                >
                  varialwallet.com
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
                <a
                  href="https://docs.varialwallet.com/extension-varial-sdk/installation"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-brand underline underline-offset-2"
                >
                  Extension docs
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>
            </div>
          </li>
          <li className={STEP_CLASS}>
            <StepNumber>2</StepNumber>
            <div>
              <h3 className="font-semibold text-ink">Switch the wallet to Stellar Testnet</h3>
              <p className="mt-1 text-sm text-muted">
                Open the extension, go to network settings, and choose <strong>Testnet</strong>. Escrowa will show a
                warning banner on every page if your wallet is on a different network. The testnet passphrase is:
              </p>
              <code className="mt-2 block break-words rounded bg-surface-2 px-2 py-1.5 font-mono text-xs text-ink">
                {config.networkPassphrase}
              </code>
            </div>
          </li>
          <li className={STEP_CLASS}>
            <StepNumber>3</StepNumber>
            <div>
              <h3 className="font-semibold text-ink">Add free testnet XLM with Friendbot</h3>
              <p className="mt-1 text-sm text-muted">
                Friendbot sends free testnet XLM to any testnet wallet. No trustline is needed: Escrowa uses the
                native XLM Stellar Asset Contract for demo payments.
              </p>
              {address ? (
                <div className="mt-3 rounded-lg border border-line bg-surface-2 p-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted">Your testnet address</p>
                  <p className="mt-1 break-all font-mono text-xs text-ink">{address}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <a href={friendbotUrl} target="_blank" rel="noreferrer" className={buttonPrimary}>
                      Fund with Friendbot
                      <ExternalLink className="h-4 w-4" aria-hidden="true" />
                    </a>
                    <CopyButton value={address} label="Copy address" copiedLabel="Address copied" className={buttonSecondary} />
                  </div>
                  {!isCorrectNetwork ? (
                    <p className="mt-2 text-xs text-danger">
                      Your wallet is currently on another network. Switch it to Testnet before using Escrowa.
                    </p>
                  ) : null}
                </div>
              ) : (
                <div className="mt-3">
                  <p className="text-sm text-muted">
                    Connect your wallet here to get a Friendbot link with your address filled in.
                  </p>
                  {connectError ? <ErrorAlert className="mt-3">{connectError}</ErrorAlert> : null}
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => void handleConnect()}
                      disabled={isConnecting}
                      className={buttonPrimary}
                    >
                      {isConnecting ? (
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      ) : (
                        <Wallet className="h-4 w-4" aria-hidden="true" />
                      )}
                      {isConnecting ? "Waiting for wallet approval…" : "Connect wallet"}
                    </button>
                    <a href={friendbotUrl} target="_blank" rel="noreferrer" className={buttonSecondary}>
                      Open Friendbot
                      <ExternalLink className="h-4 w-4" aria-hidden="true" />
                    </a>
                  </div>
                </div>
              )}
            </div>
          </li>
        </ol>
      </section>

      <section className={`${cardClass} p-4 sm:p-6`} aria-labelledby="try-roles">
        <h2 id="try-roles" className="text-lg font-semibold text-ink">
          How to try each role
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <div className="rounded-lg border border-line bg-surface-2 p-4">
            <h3 className="font-semibold text-ink">Buyer</h3>
            <ol className="mt-2 list-decimal space-y-1.5 pl-4 text-sm text-muted">
              <li>Open the Demo page and pick an Open deal with no reserved buyer.</li>
              <li>Connect your wallet and press “Fund this deal”.</li>
              <li>After the seller marks it shipped, press “Confirm delivery”.</li>
            </ol>
          </div>
          <div className="rounded-lg border border-line bg-surface-2 p-4">
            <h3 className="font-semibold text-ink">Seller</h3>
            <ol className="mt-2 list-decimal space-y-1.5 pl-4 text-sm text-muted">
              <li>Go to Create a deal and keep Demo timing on for 1–2 minute windows.</li>
              <li>Share the deal link with your buyer wallet.</li>
              <li>After payment is held, press “Mark as shipped”.</li>
            </ol>
          </div>
          <div className="rounded-lg border border-line bg-surface-2 p-4">
            <h3 className="font-semibold text-ink">Arbiter</h3>
            <ol className="mt-2 list-decimal space-y-1.5 pl-4 text-sm text-muted">
              <li>Only the wallet listed as arbiter on a deal can resolve its dispute.</li>
              <li>Open a Disputed deal to see “Pay seller” and “Refund buyer”.</li>
              <li>For your own test, set a second wallet as arbiter under Advanced.</li>
            </ol>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link to="/demo" className={buttonPrimary}>
            Open demo deals
          </Link>
          <Link to="/create" className={buttonSecondary}>
            Create a deal
          </Link>
        </div>
      </section>

      <section className={`${cardClass} p-4 sm:p-6`} aria-labelledby="timing-help">
        <h2 id="timing-help" className="text-lg font-semibold text-ink">
          What happens when time runs out?
        </h2>
        <ul className="mt-3 space-y-3 text-sm text-muted">
          <li className="flex gap-2">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
            <span>
              <strong className="text-ink">Seller never ships:</strong> once the ship window ends, the buyer can
              press “Refund unshipped payment” and get everything back.
            </span>
          </li>
          <li className="flex gap-2">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
            <span>
              <strong className="text-ink">Buyer goes quiet:</strong> once the confirm window ends with no dispute,
              the seller can press “Claim after timeout” and receive the payment minus the 1% fee.
            </span>
          </li>
          <li className="flex gap-2">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
            <span>
              <strong className="text-ink">Something is wrong:</strong> before the confirm window closes, the buyer
              or seller can open a dispute. The arbiter then chooses “Pay seller” or “Refund buyer”.
            </span>
          </li>
        </ul>
        <p className="mt-4 text-xs text-muted">
          Testnet only — these are demo funds, not real money.{" "}
          <a
            href={explorerContractUrl(config)}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 font-medium text-brand underline underline-offset-2"
          >
            Inspect the escrow contract
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </a>
          {address ? (
            <>
              {" "}· Connected as <span className="font-mono">{shortenAddress(address, 6, 6)}</span>
            </>
          ) : null}
        </p>
      </section>
    </div>
  );
}
