import { CheckCircle2, ChevronDown, ExternalLink, Loader2, Wallet } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";

import { CopyButton } from "@/components/CopyButton";
import { ErrorAlert } from "@/components/ErrorAlert";
import { useConfig } from "@/context/ConfigContext";
import { useWallet } from "@/context/WalletContext";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { explorerContractUrl } from "@/lib/config";
import { mapError } from "@/lib/errors";
import { buttonPrimary, buttonSecondary } from "@/lib/styles";
import { shortenAddress } from "@/lib/wallet";

function StepNumber({ children }: { children: ReactNode }) {
  return (
    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-line bg-surface-2 font-mono text-[11px] text-mist">
      {children}
    </span>
  );
}

function SectionLabel({ number, title }: { number: string; title: string }) {
  return (
    <div className="flex items-center gap-3">
      <span className="font-mono text-[11px] text-muted">{number}</span>
      <span className="h-px w-6 bg-line" aria-hidden="true" />
      <p className="text-[11px] font-medium uppercase tracking-[0.8px] text-muted">{title}</p>
    </div>
  );
}

const FAQ_ITEMS = [
  {
    question: "Is this real money?",
    answer:
      "No. Escrowa runs on Stellar Testnet with demo XLM only. Never send real funds to this contract.",
  },
  {
    question: "What does Escrowa cost?",
    answer:
      "The contract fee is 1% of the deal amount, taken only when the seller is paid. Full refunds return the entire amount to the buyer.",
  },
  {
    question: "What happens if the buyer does not confirm?",
    answer:
      "After the confirmation window ends, the seller can claim the payment minus the 1% fee, unless a dispute was opened before the deadline.",
  },
  {
    question: "Who can resolve a dispute?",
    answer:
      "Only the arbiter wallet recorded on the deal. The arbiter chooses Pay seller or Refund buyer, and approves the transaction in their wallet.",
  },
  {
    question: "Can I try it with my own wallet?",
    answer:
      "Yes. Install Varial, switch to Testnet, add free XLM with Friendbot, and open Demo deal #10 to fund an open deal.",
  },
  {
    question: "What currency does it use?",
    answer:
      "Native XLM on Stellar Testnet through the Stellar Asset Contract. No trustline is needed.",
  },
] as const;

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
    <div className="mx-auto max-w-4xl space-y-10">
      <header>
        <p className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.8px] text-muted">
          <span className="h-1.5 w-1.5 rounded-full bg-brand" aria-hidden="true" />
          Getting started
        </p>
        <h1 className="mt-4 text-[clamp(2.25rem,6vw,3rem)] font-normal leading-[1.08] tracking-[-0.04em] text-white">
          Help &amp; wallet setup
        </h1>
        <p className="mt-3 max-w-[60ch] text-base leading-7 text-muted">
          Everything here runs on Stellar Testnet with demo money. You need a testnet wallet and a little free
          testnet XLM to try any role.
        </p>
      </header>

      <section aria-labelledby="wallet-setup">
        <SectionLabel number="01" title="Set up your wallet" />
        <h2 id="wallet-setup" className="sr-only">
          Set up your wallet
        </h2>
        <ol className="mt-5 space-y-4">
          <li className="card-surface flex gap-4 p-5 sm:p-6">
            <StepNumber>1</StepNumber>
            <div className="min-w-0">
              <h3 className="text-[16px] font-medium text-white">Install Varial (formerly Freighter)</h3>
              <p className="mt-1.5 text-[13px] leading-6 text-muted">
                Escrowa connects to the Varial browser extension, which uses the Freighter wallet API. Install it
                for Chrome, Brave, Firefox, or Edge, then refresh this page.
              </p>
              <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[13px] font-medium">
                <a
                  href="https://varialwallet.com/"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-11 items-center gap-1 text-mist underline decoration-line underline-offset-4 transition-colors hover:text-brand"
                >
                  varialwallet.com
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
                <a
                  href="https://docs.varialwallet.com/extension-varial-sdk/installation"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-11 items-center gap-1 text-mist underline decoration-line underline-offset-4 transition-colors hover:text-brand"
                >
                  Extension docs
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>
            </div>
          </li>

          <li className="card-surface flex gap-4 p-5 sm:p-6">
            <StepNumber>2</StepNumber>
            <div className="min-w-0">
              <h3 className="text-[16px] font-medium text-white">Switch the wallet to Stellar Testnet</h3>
              <p className="mt-1.5 text-[13px] leading-6 text-muted">
                Open the extension, go to network settings, and choose <strong className="font-medium text-mist">Testnet</strong>.
                Escrowa will show a warning banner on every page if your wallet is on a different network. The
                testnet passphrase is:
              </p>
              <code className="mt-3 block break-words rounded-xl border border-line bg-surface-2 px-3.5 py-3 font-mono text-[12px] leading-5 text-mist">
                {config.networkPassphrase}
              </code>
            </div>
          </li>

          <li className="card-surface flex gap-4 p-5 sm:p-6">
            <StepNumber>3</StepNumber>
            <div className="min-w-0 flex-1">
              <h3 className="text-[16px] font-medium text-white">Add free testnet XLM with Friendbot</h3>
              <p className="mt-1.5 text-[13px] leading-6 text-muted">
                Friendbot sends free testnet XLM to any testnet wallet. No trustline is needed: Escrowa uses the
                native XLM Stellar Asset Contract for demo payments.
              </p>
              {address ? (
                <div className="mt-4 rounded-xl border border-line bg-surface-2 p-4">
                  <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-muted">Your testnet address</p>
                  <p className="mt-1.5 break-all font-mono text-[12px] leading-5 text-mist">{address}</p>
                  <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                    <a href={friendbotUrl} target="_blank" rel="noreferrer" className={`${buttonPrimary} w-full sm:w-auto`}>
                      Fund with Friendbot
                      <ExternalLink className="h-4 w-4" aria-hidden="true" />
                    </a>
                    <CopyButton
                      value={address}
                      label="Copy address"
                      copiedLabel="Address copied"
                      className={`${buttonSecondary} w-full sm:w-auto`}
                    />
                  </div>
                  {!isCorrectNetwork ? (
                    <p className="mt-3 text-[12px] text-danger">
                      Your wallet is currently on another network. Switch it to Testnet before using Escrowa.
                    </p>
                  ) : null}
                </div>
              ) : (
                <div className="mt-4">
                  <p className="text-[13px] leading-6 text-muted">
                    Connect your wallet here to get a Friendbot link with your address filled in.
                  </p>
                  {connectError ? <ErrorAlert className="mt-3">{connectError}</ErrorAlert> : null}
                  <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                    <button
                      type="button"
                      onClick={() => void handleConnect()}
                      disabled={isConnecting}
                      className={`${buttonPrimary} w-full sm:w-auto`}
                    >
                      {isConnecting ? (
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      ) : (
                        <Wallet className="h-4 w-4" aria-hidden="true" />
                      )}
                      {isConnecting ? "Waiting for wallet approval…" : "Connect wallet"}
                    </button>
                    <a href={friendbotUrl} target="_blank" rel="noreferrer" className={`${buttonSecondary} w-full sm:w-auto`}>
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

      <section aria-labelledby="try-roles">
        <SectionLabel number="02" title="How to try each role" />
        <h2 id="try-roles" className="sr-only">
          How to try each role
        </h2>
        <div className="mt-5 grid gap-4 md:grid-cols-3">
          <div className="card-surface p-5">
            <span className="inline-flex rounded-md border border-line bg-surface-2 px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.06em] text-muted">
              Buyer
            </span>
            <h3 className="mt-3 text-[16px] font-medium text-white">Try the buyer flow</h3>
            <ol className="mt-3 list-decimal space-y-2 pl-4 text-[13px] leading-6 text-muted">
              <li>Open the Demo page and pick an Open deal with no reserved buyer.</li>
              <li>Connect your wallet and press “Fund this deal”.</li>
              <li>After the seller marks it shipped, press “Confirm delivery”.</li>
            </ol>
          </div>
          <div className="card-surface p-5">
            <span className="inline-flex rounded-md border border-line bg-surface-2 px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.06em] text-muted">
              Seller
            </span>
            <h3 className="mt-3 text-[16px] font-medium text-white">Try the seller flow</h3>
            <ol className="mt-3 list-decimal space-y-2 pl-4 text-[13px] leading-6 text-muted">
              <li>Go to Create a deal and keep Demo timing on for 1–2 minute windows.</li>
              <li>Share the deal link with your buyer wallet.</li>
              <li>After payment is held, press “Mark as shipped”.</li>
            </ol>
          </div>
          <div className="card-surface p-5">
            <span className="inline-flex rounded-md border border-line bg-surface-2 px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.06em] text-muted">
              Arbiter
            </span>
            <h3 className="mt-3 text-[16px] font-medium text-white">Try the arbiter flow</h3>
            <ol className="mt-3 list-decimal space-y-2 pl-4 text-[13px] leading-6 text-muted">
              <li>Only the wallet listed as arbiter on a deal can resolve its dispute.</li>
              <li>Open a Disputed deal to see “Pay seller” and “Refund buyer”.</li>
              <li>For your own test, set a second wallet as arbiter under Advanced.</li>
            </ol>
          </div>
        </div>
        <div className="mt-5 flex flex-col gap-2 sm:flex-row">
          <Link to="/demo" className={`${buttonPrimary} w-full sm:w-auto`}>
            Open demo deals
          </Link>
          <Link to="/create" className={`${buttonSecondary} w-full sm:w-auto`}>
            Create a deal
          </Link>
        </div>
      </section>

      <section className="card-raised p-5 sm:p-7" aria-labelledby="timing-help">
        <SectionLabel number="03" title="Timeouts and disputes" />
        <h2 id="timing-help" className="mt-4 text-xl font-medium tracking-[-0.02em] text-white">
          What happens when time runs out?
        </h2>
        <ul className="mt-5 space-y-3">
          <li className="flex gap-3 rounded-xl border border-line bg-surface-2 p-4">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-info" aria-hidden="true" />
            <span className="text-[13px] leading-6 text-muted">
              <strong className="font-medium text-mist">Seller never ships:</strong> once the ship window ends, the
              buyer can press “Refund unshipped payment” and get everything back.
            </span>
          </li>
          <li className="flex gap-3 rounded-xl border border-line bg-surface-2 p-4">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden="true" />
            <span className="text-[13px] leading-6 text-muted">
              <strong className="font-medium text-mist">Buyer goes quiet:</strong> once the confirm window ends with
              no dispute, the seller can press “Claim after timeout” and receive the payment minus the 1% fee.
            </span>
          </li>
          <li className="flex gap-3 rounded-xl border border-line bg-surface-2 p-4">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#ffc2c2]" aria-hidden="true" />
            <span className="text-[13px] leading-6 text-muted">
              <strong className="font-medium text-mist">Something is wrong:</strong> before the confirm window closes,
              the buyer or seller can open a dispute. The arbiter then chooses “Pay seller” or “Refund buyer”.
            </span>
          </li>
        </ul>
        <p className="mt-5 border-t border-line pt-4 text-[12px] leading-5 text-muted">
          Testnet only — these are demo funds, not real money.{" "}
          <a
            href={explorerContractUrl(config)}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-11 items-center gap-1 font-medium text-mist underline decoration-line underline-offset-4 transition-colors hover:text-brand sm:min-h-8"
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

      <section aria-labelledby="limits-faq">
        <SectionLabel number="04" title="Limits and common questions" />
        <h2 id="limits-faq" className="sr-only">
          Limits and common questions
        </h2>
        <div className="mt-5 space-y-3">
          {FAQ_ITEMS.map((item) => (
            <details key={item.question} className="card-surface overflow-hidden">
              <summary className="flex min-h-12 items-center justify-between gap-3 px-5 py-4 text-[14px] font-medium text-white">
                {item.question}
                <ChevronDown className="details-chevron h-4 w-4 shrink-0 text-muted transition-transform" aria-hidden="true" />
              </summary>
              <p className="border-t border-line px-5 py-4 text-[13px] leading-6 text-muted">{item.answer}</p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
