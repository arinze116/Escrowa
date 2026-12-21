import { StrKey } from "@stellar/stellar-sdk";

import { parseXlmToStroops } from "./amounts";

export interface CreateDealInput {
  title: string;
  amountXlm: string;
  shipWindowSecs: number;
  confirmWindowSecs: number;
  buyerAddress: string;
  arbiterAddress: string;
  sellerAddress: string;
}

export interface CreateDealValidation {
  ok: boolean;
  errors: Record<string, string>;
  amountStroops?: bigint;
  buyer?: string | null;
  arbiter?: string;
}

const MIN_WINDOW_SECS = 60;
const MAX_WINDOW_SECS = 2_592_000;
const MAX_TITLE_BYTES = 80;

export function validateCreateDeal(input: CreateDealInput): CreateDealValidation {
  const errors: Record<string, string> = {};
  const title = input.title.trim();
  const buyerAddress = input.buyerAddress.trim();
  const arbiterAddress = input.arbiterAddress.trim();
  const sellerAddress = input.sellerAddress.trim();

  if (!title) {
    errors.title = "Enter a short title for the deal.";
  } else if (new TextEncoder().encode(title).length > MAX_TITLE_BYTES) {
    errors.title = "Keep the title to 80 characters or fewer.";
  }

  const amountResult = parseXlmToStroops(input.amountXlm);
  if (!amountResult.ok) {
    errors.amountXlm = amountResult.error;
  } else if (amountResult.stroops <= 0n) {
    errors.amountXlm = "Enter an amount greater than zero.";
  }

  if (
    !Number.isInteger(input.shipWindowSecs) ||
    input.shipWindowSecs < MIN_WINDOW_SECS ||
    input.shipWindowSecs > MAX_WINDOW_SECS
  ) {
    errors.shipWindowSecs = "Choose a ship window between 1 minute and 30 days.";
  }

  if (
    !Number.isInteger(input.confirmWindowSecs) ||
    input.confirmWindowSecs < MIN_WINDOW_SECS ||
    input.confirmWindowSecs > MAX_WINDOW_SECS
  ) {
    errors.confirmWindowSecs = "Choose a confirm window between 1 minute and 30 days.";
  }

  if (!StrKey.isValidEd25519PublicKey(sellerAddress)) {
    errors.sellerAddress = "Connect a valid Stellar wallet before creating a deal.";
  }
  if (!StrKey.isValidEd25519PublicKey(arbiterAddress)) {
    errors.arbiterAddress = "Enter a valid Stellar address for the arbiter.";
  }
  if (buyerAddress && !StrKey.isValidEd25519PublicKey(buyerAddress)) {
    errors.buyerAddress = "Enter a valid Stellar address, or leave this blank.";
  }

  if (buyerAddress && (buyerAddress === sellerAddress || buyerAddress === arbiterAddress)) {
    errors.buyerAddress = "The buyer must use a different wallet than the seller and arbiter (they cannot be the same wallet).";
  }
  if (arbiterAddress && (arbiterAddress === sellerAddress || (buyerAddress && arbiterAddress === buyerAddress))) {
    errors.arbiterAddress = "The arbiter must use a different wallet from the seller and buyer (they cannot be the same wallet).";
  }

  const ok = Object.keys(errors).length === 0;
  return {
    ok,
    errors,
    amountStroops: amountResult.ok ? amountResult.stroops : undefined,
    buyer: ok ? (buyerAddress || null) : undefined,
    arbiter: ok ? arbiterAddress : undefined,
  };
}
