import { ChevronDown, ExternalLink, Loader2, Wallet } from "lucide-react";
import { useState } from "react";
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

const MAIN_WALLETS = [
  {
    name: "Varial (formerly Freighter)",
    url: "https://varialwallet.com/",
    detail:
      "Browser extension for desktop Chrome, Brave, Firefox, or Edge. Inside the Varial mobile app, use WalletConnect if enabled or open a desktop browser.",
  },
  {
    name: "xBull",
    url: "https://xbull.app/",
    detail: "Web wallet and extension. Opens a popup or browser tab to approve.",
  },
  {
    name: "Albedo",
    url: "https://albedo.link/",
    detail: "Web wallet, no install needed. Opens a popup to approve.",
  },
  {
    name: "LOBSTR",
    url: "https://lobstr.co/",
    detail: "Browser extension or mobile wallet.",
  },
  {
    name: "Hana",
    url: "https://hanawallet.io/",
    detail: "Browser extension.",
  },
] as const;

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
      "Yes. Choose any supported Stellar wallet on Testnet, add free testnet XLM with Friendbot, and open Demo deal #10 to fund an open deal.",
  },
  {
    question: "Which wallets does Escrowa support?",
    answer:
      "Escrowa uses Stellar Wallets Kit, so the picker includes Albedo, Varial, xBull, LOBSTR, Hana, Rabet, Fordefi, Klever, OneKey, Bitget, Scopuly, D'CENT, Cactus Link, MetaMask, GHOSTSIG, HOT Wallet, and Ledger over USB. WalletConnect is optional and appears only when the deployment has a Reown project ID.",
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
    <div className="mx-auto max-w-4xl space-y-14 sm:space-y-20">
      <header>
        <h1 className="type-h2 text-white">Help &amp; wallet setup</h1>
        <p className="type-body mt-3 max-w-[52ch] text-muted">
          Everything here runs on Stellar Testnet with demo money. You need a testnet wallet and a little free
          testnet XLM to try any role.
        </p>
      </header>

      <section aria-labelledby="wallet-setup">
        <h2 id="wallet-setup" className="type-h2 text-white">
          Choose any Stellar wallet
        </h2>
        <p className="type-body mt-3 max-w-[56ch] text-muted">
          Escrowa uses Stellar Wallets Kit. Pick whichever wallet you already use, or open the wallet picker and
          let it show what is available in this browser.
        </p>

        <div className="mt-6 divide-y divide-line-soft border-y border-line-soft">
          {MAIN_WALLETS.map((wallet) => (
            <div key={wallet.name} className="grid gap-1.5 py-4 sm:grid-cols-[minmax(0,13rem)_minmax(0,1fr)] sm:gap-6">
              <a
                href={wallet.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-11 items-center gap-1 self-start font-medium text-mist underline decoration-line underline-offset-4 transition-colors duration-150 hover:text-white"
              >
                {wallet.name}
                <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              </a>
              <p className="type-small text-muted">{wallet.detail}</p>
            </div>
          ))}
        </div>
        <p className="type-small mt-4 max-w-[68ch] text-muted">
          The wallet picker also includes Rabet, Fordefi, Klever, OneKey, Bitget, Scopuly, D&apos;CENT, Cactus Link, MetaMask,
          GHOSTSIG, HOT Wallet, and Ledger over USB. Albedo and xBull open a popup or new tab; if nothing appears,
          allow popups for this site and press Connect again.
        </p>

        <div className="mt-6 border-l-2 border-brand bg-ember/30 px-4 py-4 sm:px-5">
          <h3 className="type-h3 text-white">Inside the Varial mobile app</h3>
          {config.walletConnectProjectId ? (
            <p className="type-small mt-1.5 text-muted">
              WalletConnect is enabled on this deployment. Press Connect wallet and choose Connect with
              WalletConnect, then approve the request in your Varial mobile wallet.
            </p>
          ) : (
            <p className="type-small mt-1.5 text-muted">
              Varial&apos;s in-app browser cannot use the desktop extension directly. WalletConnect needs a Reown
              project ID, which this demo deployment does not include yet, so connecting inside the Varial mobile
              app is blocked right now. Open Escrowa in a desktop browser with the Varial extension, or try xBull or
              Albedo inside the mobile browser and allow popups.
            </p>
          )}
        </div>

        <h3 className="type-h3 mt-10 text-white">Set up in three steps</h3>
        <ol className="mt-4 divide-y divide-line-soft border-t border-line-soft">
          <li className="grid gap-3 py-6 sm:grid-cols-[2rem_minmax(0,1fr)] sm:gap-6">
            <span className="type-mono text-muted">1</span>
            <div className="min-w-0">
              <h3 className="type-h3 text-white">Switch the wallet to Stellar Testnet</h3>
              <p className="type-small mt-1.5 text-muted">
                Open your wallet&apos;s network settings and choose{" "}
                <strong className="font-medium text-mist">Testnet</strong>. In Albedo, choose Testnet in the
                connection window. Some wallets do not report their network to web apps; Escrowa still only asks
                them to sign for Testnet and never signs on mainnet. The testnet passphrase is:
              </p>
              <code className="mt-3 block break-words rounded-lg bg-surface-2 px-3.5 py-3 font-mono text-xs leading-5 text-mist">
                {config.networkPassphrase}
              </code>
            </div>
          </li>

          <li className="grid gap-3 py-6 sm:grid-cols-[2rem_minmax(0,1fr)] sm:gap-6">
            <span className="type-mono text-muted">2</span>
            <div className="min-w-0">
              <h3 className="type-h3 text-white">Add free testnet XLM with Friendbot</h3>
              <p className="type-small mt-1.5 text-muted">
                Friendbot sends free testnet XLM to any testnet wallet. No trustline is needed: Escrowa uses the
                native XLM Stellar Asset Contract for demo payments.
              </p>
              {address ? (
                <div className="mt-4 border-t border-line-soft pt-4">
                  <p className="type-label text-muted">Your testnet address</p>
                  <p className="mt-1.5 break-all font-mono text-xs leading-5 text-mist">{address}</p>
                  <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                    <a href={friendbotUrl} target="_blank" rel="noreferrer" className={`${buttonPrimary} w-full sm:w-auto`}>
                      Fund with Friendbot
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                    <CopyButton
                      value={address}
                      label="Copy address"
                      copiedLabel="Address copied"
                      className={`${buttonSecondary} w-full sm:w-auto`}
                    />
                  </div>
                  {!isCorrectNetwork ? (
                    <p className="mt-3 type-small text-danger">
                      Your wallet is currently on another network. Switch it to Testnet before using Escrowa.
                    </p>
                  ) : null}
                </div>
              ) : (
                <div className="mt-4">
                  <p className="type-small text-muted">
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
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  </div>
                </div>
              )}
            </div>
          </li>

          <li className="grid gap-3 py-6 sm:grid-cols-[2rem_minmax(0,1fr)] sm:gap-6">
            <span className="type-mono text-muted">3</span>
            <div className="min-w-0">
              <h3 className="type-h3 text-white">Connect and try a role</h3>
              <p className="type-small mt-1.5 text-muted">
                Press Connect wallet, choose your wallet, and approve access. If a wallet rejects the request or a
                popup is blocked, allow popups and try again.
              </p>
            </div>
          </li>
        </ol>
      </section>

      <section aria-labelledby="try-roles">
        <h2 id="try-roles" className="type-h2 text-white">
          How to try each role
        </h2>
        <div className="mt-8 grid gap-8 border-t border-line-soft pt-6 md:grid-cols-3 md:gap-0 md:divide-x md:divide-line-soft">
          <div className="md:pr-6">
            <h3 className="type-h3 text-white">Buyer</h3>
            <p className="mt-1 text-[13px] text-muted">Try the buyer flow</p>
            <ol className="type-small mt-3 list-decimal space-y-2 pl-4 text-muted">
              <li>Open the Demo page and pick an Open deal with no reserved buyer.</li>
              <li>Connect any supported testnet wallet and press “Fund this deal”.</li>
              <li>After the seller marks it shipped, press “Confirm delivery”.</li>
            </ol>
          </div>
          <div className="md:px-6">
            <h3 className="type-h3 text-white">Seller</h3>
            <p className="mt-1 text-[13px] text-muted">Try the seller flow</p>
            <ol className="type-small mt-3 list-decimal space-y-2 pl-4 text-muted">
              <li>Go to Create a deal and keep Demo timing on for 1–2 minute windows.</li>
              <li>Share the deal link with your buyer wallet.</li>
              <li>After payment is held, press “Mark as shipped”.</li>
            </ol>
          </div>
          <div className="md:pl-6">
            <h3 className="type-h3 text-white">Arbiter</h3>
            <p className="mt-1 text-[13px] text-muted">Try the arbiter flow</p>
            <ol className="type-small mt-3 list-decimal space-y-2 pl-4 text-muted">
              <li>Only the wallet listed as arbiter on a deal can resolve its dispute.</li>
              <li>Open a Disputed deal to see “Pay seller” and “Refund buyer”.</li>
              <li>For your own test, set a second wallet as arbiter under Advanced.</li>
            </ol>
          </div>
        </div>
        <div className="mt-6 flex flex-col gap-2 sm:flex-row">
          <Link to="/demo" className={`${buttonPrimary} w-full sm:w-auto`}>
            Open demo deals
          </Link>
          <Link to="/create" className={`${buttonSecondary} w-full sm:w-auto`}>
            Create a deal
          </Link>
        </div>
      </section>

      <section aria-labelledby="timing-help">
        <h2 id="timing-help" className="type-h2 text-white">
          What happens when time runs out?
        </h2>
        <dl className="mt-8 divide-y divide-line-soft border-y border-line-soft">
          <div className="py-4">
            <dt className="text-sm font-medium text-mist">Seller never ships</dt>
            <dd className="type-small mt-1 text-muted">
              Once the ship window ends, the buyer can press “Refund unshipped payment” and get everything back.
            </dd>
          </div>
          <div className="py-4">
            <dt className="text-sm font-medium text-mist">Buyer goes quiet</dt>
            <dd className="type-small mt-1 text-muted">
              Once the confirm window ends with no dispute, the seller can press “Claim after timeout” and
              receive the payment minus the 1% fee.
            </dd>
          </div>
          <div className="py-4">
            <dt className="text-sm font-medium text-mist">Something is wrong</dt>
            <dd className="type-small mt-1 text-muted">
              Before the confirm window closes, the buyer or seller can open a dispute. The arbiter then chooses
              “Pay seller” or “Refund buyer”.
            </dd>
          </div>
        </dl>
        <p className="type-small mt-5 text-muted">
          Testnet only. These are demo funds, not real money.{" "}
          <a
            href={explorerContractUrl(config)}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-11 items-center gap-1 font-medium text-mist underline decoration-line underline-offset-4 transition-colors duration-150 hover:text-white sm:min-h-8"
          >
            Inspect the escrow contract
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
          {address ? (
            <>
              . Connected as <span className="font-mono">{shortenAddress(address, 6, 6)}</span>.
            </>
          ) : null}
        </p>
      </section>

      <section aria-labelledby="limits-faq">
        <h2 id="limits-faq" className="type-h2 text-white">
          Limits and common questions
        </h2>
        <div className="mt-6 divide-y divide-line-soft border-y border-line-soft">
          {FAQ_ITEMS.map((item) => (
            <details key={item.question}>
              <summary className="flex min-h-12 items-center justify-between gap-3 py-4 text-pretty text-sm font-medium text-white">
                {item.question}
                <ChevronDown className="details-chevron h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
              </summary>
              <p className="type-small pb-4 text-muted">{item.answer}</p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
