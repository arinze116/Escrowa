import { StrKey } from "@stellar/stellar-sdk";

export const WALLET_NOT_INSTALLED_MESSAGE =
  "Varial (formerly Freighter) wasn't detected in this browser. Install the extension, refresh this page, and try again.";

export const WALLET_NO_RESPONSE_MESSAGE =
  "Your wallet didn't respond. Open the Varial (formerly Freighter) extension, unlock it, and try again.";

export const CONTRACT_ERROR_NAMES: Record<number, string> = {
  1: "NotInitialized",
  2: "AlreadyInitialized",
  3: "InvalidAmount",
  4: "InvalidWindow",
  5: "InvalidFee",
  6: "TitleTooLong",
  7: "DealNotFound",
  8: "InvalidStatus",
  9: "Unauthorized",
  10: "BuyerMismatch",
  11: "SameParty",
  12: "TooEarly",
  13: "TooLate",
  14: "IndexFull",
  15: "MathOverflow",
};

export const CONTRACT_ERROR_MESSAGES: Record<number, string> = {
  1: "This escrow service isn't ready yet. Try again shortly.",
  2: "This escrow service has already been set up.",
  3: "Enter an amount greater than zero.",
  4: "Choose a ship and confirm window between 1 minute and 30 days.",
  5: "The platform fee setting isn't valid.",
  6: "The deal title is too long. Keep it to 80 characters or fewer.",
  7: "We couldn't find this deal. Check the link or ask the seller for a new one.",
  8: "This deal has already moved on and can't take that action.",
  9: "This wallet isn't allowed to do that for this deal.",
  10: "This deal is reserved for a different buyer.",
  11: "The seller, buyer, and arbiter must each use a different wallet.",
  12: "It's too early for that action. Wait for the timer to finish.",
  13: "It's too late for that action. The time window has closed.",
  14: "This wallet has reached the limit of 200 deals.",
  15: "That amount is too large to calculate safely. Use a smaller amount.",
};

const NAME_TO_CODE = new Map(
  Object.entries(CONTRACT_ERROR_NAMES).map(([code, name]) => [name, Number(code)]),
);

export type MappedErrorKind =
  | "contract"
  | "insufficient_balance"
  | "missing_trustline"
  | "wallet"
  | "network"
  | "unknown";

export interface MappedError {
  kind: MappedErrorKind;
  code?: number;
  message: string;
}

export function getContractErrorMessage(code: number): string {
  return CONTRACT_ERROR_MESSAGES[code] ?? "The escrow service rejected that request. Please try again.";
}

function parseFromString(value: string): number | null {
  const contractMatch = value.match(/Error\(Contract,\s*#(\d+)\)/i);
  if (contractMatch) return Number(contractMatch[1]);

  const trimmed = value.trim().replace(/^.*EscrowError::/, "").replace(/["'.,;:]+$/, "");
  const code = NAME_TO_CODE.get(trimmed);
  if (code !== undefined) return code;

  const nameMatch = value.match(/\b(?:EscrowError::)?(NotInitialized|AlreadyInitialized|InvalidAmount|InvalidWindow|InvalidFee|TitleTooLong|DealNotFound|InvalidStatus|Unauthorized|BuyerMismatch|SameParty|TooEarly|TooLate|IndexFull|MathOverflow)\b/);
  if (nameMatch) return NAME_TO_CODE.get(nameMatch[1]) ?? null;
  return null;
}

export function parseContractErrorCode(value: unknown): number | null {
  if (typeof value === "string") return parseFromString(value);
  if (value instanceof Error) {
    return parseFromString(value.message) ?? parseContractErrorCode(value.cause);
  }
  if (typeof value === "object" && value !== null) {
    const record = value as { message?: unknown; cause?: unknown };
    if (typeof record.message === "string") {
      const fromMessage = parseFromString(record.message);
      if (fromMessage !== null) return fromMessage;
    }
    if (record.cause !== undefined) return parseContractErrorCode(record.cause);
  }
  return null;
}

export function mapContractError(
  code: number,
  source: "escrow" | "token",
): MappedError {
  if (source === "token") {
    const tokenError = TOKEN_ERROR_MESSAGES[code];
    if (tokenError) return { ...tokenError, code };
    return {
      kind: "contract",
      code,
      message: "The test token rejected that payment. Check your balance and try again.",
    };
  }

  return {
    kind: "contract",
    code,
    message: getContractErrorMessage(code),
  };
}

const TOKEN_ERROR_MESSAGES: Record<number, { kind: MappedErrorKind; message: string }> = {
  4: { kind: "contract", message: "This wallet isn't allowed to move that testnet XLM." },
  5: { kind: "contract", message: "The wallet signature for this payment wasn't accepted. Try again." },
  6: {
    kind: "insufficient_balance",
    message: "This wallet hasn't been funded on testnet yet. Add testnet XLM with Friendbot and try again.",
  },
  8: { kind: "contract", message: "The payment amount must be greater than zero." },
  10: {
    kind: "insufficient_balance",
    message: "Your wallet doesn't have enough testnet XLM to cover this payment. Add testnet XLM with Friendbot and try again.",
  },
  11: { kind: "contract", message: "This wallet's XLM balance is deauthorized for transfers." },
  12: { kind: "contract", message: "The payment amount is too large to transfer safely." },
  13: {
    kind: "missing_trustline",
    message: "This token needs a trustline before it can be used. Add one in your wallet and try again.",
  },
  14: {
    kind: "insufficient_balance",
    message: "Your wallet doesn't have enough testnet XLM to cover the account reserve.",
  },
  15: { kind: "contract", message: "This wallet has too many trustlines to add another one." },
};

type DiagnosticLike = {
  event?: {
    contractId?: { value?: Uint8Array | number[] } | string | null;
    contract_id?: string | null;
    body?: { v0?: { topics?: unknown[] } };
  };
};

function contractHex(address: string): string | null {
  try {
    return Array.from(StrKey.decodeContract(address))
      .map((byte) => byte.toString(16).padStart(2, "0"))
      .join("");
  } catch {
    return null;
  }
}

function eventContractId(event: NonNullable<DiagnosticLike["event"]>): string | null {
  const raw = event.contractId ?? event.contract_id;
  if (typeof raw === "string") return raw;
  if (raw && typeof raw === "object" && raw.value) {
    try {
      return StrKey.encodeContract(Uint8Array.from(raw.value));
    } catch {
      return null;
    }
  }
  return null;
}

function matchesContract(actual: string | null, expected: string): boolean {
  if (!actual) return false;
  if (actual === expected) return true;
  const expectedHex = contractHex(expected);
  return expectedHex !== null && actual.toLowerCase() === expectedHex;
}

export interface DiagnosticFailure {
  source: "escrow" | "token";
  code: number | null;
}

export function extractDiagnosticFailure(
  events: unknown,
  contractId: string,
  tokenId: string,
): DiagnosticFailure | null {
  if (!Array.isArray(events)) return null;

  for (const item of events as DiagnosticLike[]) {
    const event = item?.event;
    const topics = event?.body?.v0?.topics;
    if (!event || !Array.isArray(topics) || topics.length < 2) continue;

    const first = topics[0] as { sym?: unknown } | undefined;
    const rawSymbol = first?.sym;
    const symbol =
      typeof rawSymbol === "string"
        ? rawSymbol
        : rawSymbol && typeof (rawSymbol as { toString?: () => string }).toString === "function"
          ? String(rawSymbol)
          : "";
    if (symbol !== "error") continue;

    const second = topics[1] as
      | { error?: { contractCode?: unknown; contract?: unknown } }
      | undefined;
    const rawCode = second?.error?.contractCode ?? second?.error?.contract;
    const code =
      typeof rawCode === "number"
        ? rawCode
        : typeof rawCode === "string" && /^\d+$/.test(rawCode)
          ? Number(rawCode)
          : null;

    const address = eventContractId(event);
    const source: "escrow" | "token" = matchesContract(address, contractId)
      ? "escrow"
      : matchesContract(address, tokenId)
        ? "token"
        : "escrow";
    return { source, code };
  }

  return null;
}

export function mapSimulationFailure(
  simulation: { error?: string; events?: unknown },
  config: { contractId: string; tokenId: string },
): MappedError {
  const errorTextValue = simulation.error ?? "";
  const diagnostic = extractDiagnosticFailure(
    simulation.events,
    config.contractId,
    config.tokenId,
  );
  const code = diagnostic?.code ?? parseContractErrorCode(errorTextValue);
  const source =
    diagnostic?.source ?? (/token|asset contract|sac/i.test(errorTextValue) ? "token" : "escrow");

  if (code !== null) return mapContractError(code, source);
  return mapError(errorTextValue);
}

function errorText(error: unknown): string {
  if (typeof error === "string") return error;
  if (error instanceof Error) {
    return [error.message, error.cause ? errorText(error.cause) : ""].filter(Boolean).join(" ");
  }
  if (typeof error === "object" && error !== null) {
    const record = error as { message?: unknown; cause?: unknown };
    return [typeof record.message === "string" ? record.message : "", record.cause ? errorText(record.cause) : ""]
      .filter(Boolean)
      .join(" ");
  }
  return "";
}

export function mapError(
  error: unknown,
  options: { source?: "escrow" | "token" } = {},
): MappedError {
  const text = errorText(error);
  const code = parseContractErrorCode(error);

  if (
    /user rejected|rejected this request|request was rejected|declined the request/i.test(text) ||
    (typeof error === "object" && error !== null && "code" in error && (error as { code?: unknown }).code === -4)
  ) {
    return { kind: "wallet", message: "You cancelled the wallet request. Nothing was sent." };
  }

  if (/trustline/i.test(text)) {
    return {
      kind: "missing_trustline",
      message: "This token needs a trustline before it can be used. Add one in your wallet and try again.",
    };
  }

  if (
    /varial \(formerly freighter\).*(wasn't detected|was not detected|not installed)|freighter.*(not detected|not installed)|extension.*(not detected|not installed)/i.test(
      text,
    )
  ) {
    return { kind: "wallet", message: WALLET_NOT_INSTALLED_MESSAGE };
  }

  if (/wallet (didn't|did not) respond/i.test(text)) {
    return { kind: "wallet", message: WALLET_NO_RESPONSE_MESSAGE };
  }

  if (
    /insufficient|balance is not sufficient|not enough (xlm|balance)|enough balance|underfunded/i.test(text) ||
    (code === 10 && options.source === "token")
  ) {
    return {
      kind: "insufficient_balance",
      code: code ?? undefined,
      message: "Your wallet doesn't have enough testnet XLM. Add testnet XLM with Friendbot and try again.",
    };
  }

  if (code !== null) {
    const source = options.source ?? (/token|asset contract|sac/i.test(text) ? "token" : "escrow");
    return mapContractError(code, source);
  }

  if (/failed to fetch|fetch failed|networkerror|network error|econnrefused|timed out|timeout|rpc/i.test(text)) {
    return {
      kind: "network",
      message: "We couldn't reach the Stellar testnet. Check your connection and try again.",
    };
  }

  return {
    kind: "unknown",
    message: "Something went wrong. Please try again.",
  };
}
