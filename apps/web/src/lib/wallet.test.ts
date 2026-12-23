import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type MockFn = ReturnType<typeof vi.fn>;

interface MockWalletModule {
  productId: string;
  productName: string;
  productUrl: string;
  productIcon: string;
  moduleType: number;
  isAvailable: MockFn;
  isPlatformWrapper: MockFn;
  getAddress: MockFn;
  getNetwork?: MockFn;
  signTransaction: MockFn;
  signAuthEntry: MockFn;
  disconnect: MockFn;
}

interface RuntimeState {
  modules: MockWalletModule[];
  selected: MockWalletModule | null;
  initCalls: Array<{ modules: MockWalletModule[]; network?: string; theme?: unknown; authModal?: unknown }>;
  walletConnectParams: unknown[];
  hotInstances: number;
  ledgerInstances: number;
}

const mocks = vi.hoisted(() => {
  const TESTNET_PASSPHRASE = "Test SDF Network ; September 2015";
  const PUBLIC_PASSPHRASE = "Public Global Stellar Network ; September 2015";
  const ADDRESS = "GBVJ7ALBTLTXRKDA5DKJCF2SN4YDIXRBYXA353MQIAOQHEKAMOLMJOXL";

  function createModule(id: string, name: string, supportsNetwork = true): MockWalletModule {
    const mod: MockWalletModule = {
      productId: id,
      productName: name,
      productUrl: `https://${id}.example`,
      productIcon: `https://${id}.example/icon.png`,
      moduleType: 0,
      isAvailable: vi.fn(async () => true),
      isPlatformWrapper: vi.fn(async () => false),
      getAddress: vi.fn(async () => ({ address: ADDRESS })),
      signTransaction: vi.fn(async () => ({ signedTxXdr: "signed-xdr" })),
      signAuthEntry: vi.fn(async () => ({ signedAuthEntry: "signed-auth" })),
      disconnect: vi.fn(async () => undefined),
    };
    if (supportsNetwork) {
      mod.getNetwork = vi.fn(async () => ({
        network: "TESTNET",
        networkPassphrase: TESTNET_PASSPHRASE,
      }));
    }
    return mod;
  }

  function createDefaultModules(opts?: { filterBy?: (module: MockWalletModule) => boolean }) {
    const modules = [
      createModule("albedo", "Albedo"),
      createModule("varial", "Varial"),
      createModule("xbull", "xBull", false),
      createModule("lobstr", "LOBSTR", false),
      createModule("hana", "Hana", false),
    ];
    return opts?.filterBy ? modules.filter(opts.filterBy) : modules;
  }

  const state: RuntimeState = {
    modules: [],
    selected: null,
    initCalls: [],
    walletConnectParams: [],
    hotInstances: 0,
    ledgerInstances: 0,
  };

  const kit = {
    init: vi.fn((params: { modules: MockWalletModule[]; network?: string; theme?: unknown; authModal?: unknown }) => {
      state.modules = params.modules;
      state.selected = params.modules[0] ?? null;
      state.initCalls.push(params);
    }),
    setWallet: vi.fn((id: string) => {
      const found = state.modules.find((mod) => mod.productId === id);
      if (!found) throw new Error(`Wallet id "${id}" is not and existing module`);
      state.selected = found;
    }),
    fetchAddress: vi.fn(async () => ({ address: ADDRESS })),
    authModal: vi.fn(async () => {
      state.selected = state.modules[0] ?? null;
      return { address: ADDRESS };
    }),
    getAddress: vi.fn(async () => ({ address: ADDRESS })),
    getNetwork: vi.fn(async () => {
      const selected = state.selected;
      if (!selected?.getNetwork) {
        throw { code: -3, message: "Wallet does not support the getNetwork function" };
      }
      return (selected.getNetwork as () => Promise<{ network: string; networkPassphrase: string }>)();
    }),
    signTransaction: vi.fn(async () => ({ signedTxXdr: "signed-xdr" })),
    signAuthEntry: vi.fn(async () => ({ signedAuthEntry: "signed-auth" })),
    disconnect: vi.fn(async () => undefined),
    refreshSupportedWallets: vi.fn(async () =>
      state.modules.map((mod) => ({
        id: mod.productId,
        name: mod.productName,
        type: mod.moduleType,
        icon: mod.productIcon,
        isAvailable: true,
        isPlatformWrapper: false,
        url: mod.productUrl,
      })),
    ),
  };

  Object.defineProperty(kit, "selectedModule", {
    get() {
      if (!state.selected) throw { code: -3, message: "Please set the wallet first" };
      return state.selected;
    },
  });

  return {
    TESTNET_PASSPHRASE,
    PUBLIC_PASSPHRASE,
    ADDRESS,
    createModule,
    createDefaultModules,
    state,
    kit,
  };
});

const TESTNET_PASSPHRASE = mocks.TESTNET_PASSPHRASE;
const PUBLIC_PASSPHRASE = mocks.PUBLIC_PASSPHRASE;
const ADDRESS = mocks.ADDRESS;
const OTHER_ADDRESS = "GDWZSBYWOE3SSKEDIBB2E37M6MKNTCDGCORD25VUA5ZFKPMZ3B6BQOOZ";

vi.mock("@creit.tech/stellar-wallets-kit/sdk", () => ({ StellarWalletsKit: mocks.kit }));
vi.mock("@creit.tech/stellar-wallets-kit/types", () => ({
  Networks: {
    TESTNET: "Test SDF Network ; September 2015",
    PUBLIC: "Public Global Stellar Network ; September 2015",
  },
}));
vi.mock("@creit.tech/stellar-wallets-kit/modules/utils", () => ({
  defaultModules: (opts?: { filterBy?: (module: MockWalletModule) => boolean }) =>
    mocks.createDefaultModules(opts),
}));
vi.mock("@creit.tech/stellar-wallets-kit/modules/hotwallet", () => ({
  HotWalletModule: class {
    constructor() {
      mocks.state.hotInstances += 1;
      const mod = mocks.createModule("hot-wallet", "HOT Wallet");
      mod.getNetwork = vi.fn(async () => ({
        network: "MAINNET",
        networkPassphrase: "Public Global Stellar Network ; September 2015",
      }));
      Object.assign(this, mod);
    }
  },
}));
vi.mock("@creit.tech/stellar-wallets-kit/modules/ledger", () => ({
  LedgerModule: class {
    constructor() {
      mocks.state.ledgerInstances += 1;
      Object.assign(this, mocks.createModule("LEDGER", "Ledger", false));
    }
  },
}));
vi.mock("@creit.tech/stellar-wallets-kit/modules/wallet-connect", () => ({
  WalletConnectTargetChain: { PUBLIC: "stellar:pubnet", TESTNET: "stellar:testnet" },
  WalletConnectModule: class {
    constructor(params: unknown) {
      mocks.state.walletConnectParams.push(params);
      Object.assign(this, mocks.createModule("wallet_connect", "WalletConnect", false));
    }
  },
}));

import {
  VARIAL_MOBILE_GUIDANCE_MESSAGE,
  WALLET_CONNECT_NOT_CONFIGURED_MESSAGE,
  WALLET_NETWORK_GUARD_MESSAGE,
  WALLET_NOT_INSTALLED_MESSAGE,
  WALLET_NO_RESPONSE_MESSAGE,
  WALLET_POPUP_BLOCKED_MESSAGE,
  WALLET_UNSUPPORTED_MESSAGE,
  mapError,
} from "./errors";
import {
  STELLAR_TESTNET_PASSPHRASE,
  WALLET_SELECTION_STORAGE_KEYS,
  configureWalletKit,
  connectWalletById,
  connectWithWalletPicker,
  getVarialMobileGuidance,
  isExpectedNetwork,
  isNetworkUnsupportedError,
  isVarialInAppContext,
  listSupportedWallets,
  restoreWalletConnection,
  shortenAddress,
  walletDisconnect,
  walletGetNetworkDetails,
  walletSignAuthEntry,
  walletSignTransaction,
} from "./wallet";

function createMemoryStorage() {
  const store = new Map<string, string>();
  const storage: Storage = {
    get length() {
      return store.size;
    },
    clear: () => store.clear(),
    getItem: (key: string) => store.get(key) ?? null,
    key: (index: number) => Array.from(store.keys())[index] ?? null,
    removeItem: (key: string) => {
      store.delete(key);
    },
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
  };
  return { store, storage };
}

function stubBrowser(options: { userAgent?: string; stellar?: Record<string, unknown> } = {}) {
  const { store, storage } = createMemoryStorage();
  vi.stubGlobal("window", {
    localStorage: storage,
    location: { origin: "https://escrowa-app.vercel.app" },
    stellar: options.stellar,
  });
  vi.stubGlobal("navigator", {
    userAgent: options.userAgent ?? "Mozilla/5.0 (X11; Linux x86_64) Chrome/131.0",
  });
  return store;
}

async function connectAlbedo(): Promise<void> {
  await connectWalletById("albedo");
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.unstubAllGlobals();
  configureWalletKit({ walletConnectProjectId: null, reset: true });
  mocks.state.modules = [];
  mocks.state.selected = null;
  mocks.state.initCalls.length = 0;
  mocks.state.walletConnectParams.length = 0;
  mocks.state.hotInstances = 0;
  mocks.state.ledgerInstances = 0;
  mocks.kit.fetchAddress.mockReset().mockResolvedValue({ address: ADDRESS });
  mocks.kit.authModal.mockReset().mockImplementation(async () => {
    mocks.state.selected = mocks.state.modules[0] ?? null;
    return { address: ADDRESS };
  });
  mocks.kit.getAddress.mockReset().mockResolvedValue({ address: ADDRESS });
  mocks.kit.getNetwork.mockReset().mockImplementation(async () => {
    const selected = mocks.state.selected;
    if (!selected?.getNetwork) {
      throw { code: -3, message: "Wallet does not support the getNetwork function" };
    }
    return (
      selected.getNetwork as () => Promise<{ network: string; networkPassphrase: string }>
    )();
  });
  mocks.kit.signTransaction.mockReset().mockResolvedValue({ signedTxXdr: "signed-xdr" });
  mocks.kit.signAuthEntry.mockReset().mockResolvedValue({ signedAuthEntry: "signed-auth" });
  mocks.kit.disconnect.mockReset().mockResolvedValue(undefined);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  configureWalletKit({ walletConnectProjectId: null, reset: true });
});

describe("wallet helpers", () => {
  it("shortens public addresses for display", () => {
    expect(shortenAddress(ADDRESS)).toBe("GBVJ…JOXL");
    expect(shortenAddress("GABC")).toBe("GABC");
    expect(shortenAddress("")).toBe("");
  });

  it("checks the wallet passphrase against the expected testnet passphrase", () => {
    expect(isExpectedNetwork(TESTNET_PASSPHRASE, TESTNET_PASSPHRASE)).toBe(true);
    expect(isExpectedNetwork(PUBLIC_PASSPHRASE, TESTNET_PASSPHRASE)).toBe(false);
    expect(isExpectedNetwork(null, TESTNET_PASSPHRASE)).toBe(false);
  });

  it("detects the Varial in-app browser from the beacon or mobile user agent", () => {
    expect(
      isVarialInAppContext({
        userAgent: "Mozilla/5.0",
        stellar: { provider: "freighter", platform: "mobile" },
      }),
    ).toBe(true);
    expect(
      isVarialInAppContext({
        userAgent: "Mozilla/5.0",
        stellar: { provider: "varial", platform: "mobile" },
      }),
    ).toBe(true);
    expect(
      isVarialInAppContext({
        userAgent: "Mozilla/5.0 (iPhone) AppleWebKit FreighterMobile/2.0",
        stellar: null,
      }),
    ).toBe(true);
    expect(
      isVarialInAppContext({ userAgent: "Mozilla/5.0 VarialMobile", stellar: null }),
    ).toBe(true);
    expect(
      isVarialInAppContext({
        userAgent: "Mozilla/5.0 Chrome/131.0",
        stellar: { provider: "varial", platform: "extension" },
      }),
    ).toBe(false);
    expect(isVarialInAppContext({ userAgent: "Mozilla/5.0 Chrome/131.0" })).toBe(false);
  });

  it("returns Varial-mobile guidance instead of a missing-wallet error", () => {
    const withoutWalletConnect = getVarialMobileGuidance({
      isVarialInApp: true,
      walletConnectConfigured: false,
    });
    expect(withoutWalletConnect.show).toBe(true);
    expect(withoutWalletConnect.canUseWalletConnect).toBe(false);
    expect(withoutWalletConnect.body).toMatch(/desktop browser/i);
    expect(withoutWalletConnect.body).toMatch(/Albedo or xBull/i);
    expect(withoutWalletConnect.body).not.toMatch(/not installed/i);

    const withWalletConnect = getVarialMobileGuidance({
      isVarialInApp: true,
      walletConnectConfigured: true,
    });
    expect(withWalletConnect.canUseWalletConnect).toBe(true);
    expect(withWalletConnect.actionLabel).toMatch(/WalletConnect/);

    expect(getVarialMobileGuidance({ isVarialInApp: false, walletConnectConfigured: true }).show).toBe(
      false,
    );
  });

  it("does not report wallet-not-installed inside the Varial mobile app", async () => {
    stubBrowser({
      userAgent: "Mozilla/5.0 FreighterMobile/2.0",
      stellar: { provider: "freighter", platform: "mobile", version: "2.0" },
    });
    configureWalletKit({ walletConnectProjectId: null, reset: true });

    await expect(connectWithWalletPicker()).rejects.toThrow(VARIAL_MOBILE_GUIDANCE_MESSAGE);
    await expect(connectWalletById("varial")).rejects.toThrow(VARIAL_MOBILE_GUIDANCE_MESSAGE);
    expect(mocks.kit.authModal).not.toHaveBeenCalled();
  });

  it("excludes the desktop Varial module from the picker inside Varial mobile", async () => {
    stubBrowser({
      userAgent: "Mozilla/5.0 FreighterMobile/2.0",
      stellar: { provider: "varial", platform: "mobile" },
    });
    configureWalletKit({ walletConnectProjectId: null, reset: true });

    await listSupportedWallets();
    const ids = mocks.state.modules.map((mod) => mod.productId);
    expect(ids).not.toContain("varial");
    expect(ids).toContain("albedo");
    expect(ids).toContain("xbull");
    expect(ids).toContain("hot-wallet");
    expect(ids).toContain("LEDGER");
  });
});

describe("Stellar Wallets Kit adapter", () => {
  it("initializes the kit for Testnet with default modules plus HOT and Ledger", async () => {
    const store = stubBrowser();
    await connectAlbedo();

    expect(mocks.state.initCalls).toHaveLength(1);
    expect(mocks.state.initCalls[0]?.network).toBe(TESTNET_PASSPHRASE);
    const ids = mocks.state.modules.map((mod) => mod.productId);
    expect(ids).toEqual(
      expect.arrayContaining(["albedo", "varial", "xbull", "lobstr", "hana", "hot-wallet", "LEDGER"]),
    );
    expect(ids).not.toContain("wallet_connect");
    expect(mocks.state.hotInstances).toBe(1);
    expect(mocks.state.ledgerInstances).toBe(1);
    expect(mocks.kit.setWallet).toHaveBeenCalledWith("albedo");
    expect(store.get(WALLET_SELECTION_STORAGE_KEYS.walletId)).toBe("albedo");
    expect(store.get(WALLET_SELECTION_STORAGE_KEYS.address)).toBe(ADDRESS);
  });

  it("returns the connected wallet id, name, and address", async () => {
    stubBrowser();
    const connection = await connectWalletById("albedo");

    expect(connection).toEqual({ address: ADDRESS, walletId: "albedo", walletName: "Albedo" });
  });

  it("opens the wallet picker and records the selected wallet", async () => {
    stubBrowser();
    mocks.kit.authModal.mockImplementation(async () => {
      mocks.state.selected = mocks.state.modules.find((mod) => mod.productId === "xbull") ?? null;
      return { address: ADDRESS };
    });

    const connection = await connectWithWalletPicker();
    expect(connection).toEqual({ address: ADDRESS, walletId: "xbull", walletName: "xBull" });
    expect(mocks.kit.authModal).toHaveBeenCalledTimes(1);
  });

  it("maps a wallet rejection to a cancelled message and persists nothing", async () => {
    const store = stubBrowser();
    mocks.kit.authModal.mockRejectedValue({ code: -4, message: "The user rejected this request." });

    const error = await connectWithWalletPicker().catch((reason: unknown) => reason);
    expect(error).toMatchObject({ code: -4 });
    expect(mapError(error)).toMatchObject({
      kind: "wallet",
      message: "You cancelled the wallet request. Nothing was sent.",
    });
    expect(store.size).toBe(0);
  });

  it("maps closing the picker as cancellation, not a missing wallet", async () => {
    stubBrowser();
    mocks.kit.authModal.mockRejectedValue({ code: -1, message: "The user closed the modal." });

    const error = await connectWithWalletPicker().catch((reason: unknown) => reason);
    const mapped = mapError(error);
    expect(mapped.kind).toBe("wallet");
    expect(mapped.message).toMatch(/cancelled/i);
    expect(mapped.message).not.toBe(WALLET_NOT_INSTALLED_MESSAGE);
  });

  it("disconnects and clears only the persisted wallet selection and address", async () => {
    const store = stubBrowser();
    await connectAlbedo();
    expect(Array.from(store.keys())).toEqual([
      WALLET_SELECTION_STORAGE_KEYS.walletId,
      WALLET_SELECTION_STORAGE_KEYS.address,
    ]);

    await walletDisconnect();
    expect(store.size).toBe(0);
    expect(mocks.kit.disconnect).toHaveBeenCalledTimes(1);
  });

  it("restores a persisted wallet only when the wallet still returns the same address", async () => {
    const store = stubBrowser();
    await connectAlbedo();
    configureWalletKit({ walletConnectProjectId: null, reset: true });
    mocks.kit.getAddress.mockResolvedValue({ address: ADDRESS });

    const restored = await restoreWalletConnection();
    expect(restored).toEqual({ address: ADDRESS, walletId: "albedo", walletName: "Albedo" });

    configureWalletKit({ walletConnectProjectId: null, reset: true });
    mocks.kit.getAddress.mockResolvedValue({ address: OTHER_ADDRESS });
    await expect(restoreWalletConnection()).resolves.toBeNull();
    expect(store.size).toBe(0);
  });

  it("times out when the wallet never answers", async () => {
    vi.useFakeTimers();
    stubBrowser();
    mocks.kit.fetchAddress.mockReturnValue(new Promise(() => undefined));

    const pending = connectWalletById("albedo");
    const assertion = expect(pending).rejects.toThrow(WALLET_NO_RESPONSE_MESSAGE);
    await vi.advanceTimersByTimeAsync(180_000);
    await assertion;
  });

  it("reports a missing module as a plain wallet-not-available error", async () => {
    stubBrowser();
    const error = await connectWalletById("does-not-exist").catch((reason: unknown) => reason);
    expect(mapError(error).message).toBe(WALLET_NOT_INSTALLED_MESSAGE);
  });
});

describe("network detection", () => {
  it("detects a wallet that is on the public network", async () => {
    stubBrowser();
    await connectAlbedo();
    const albedo = mocks.state.modules.find((mod) => mod.productId === "albedo");
    albedo?.getNetwork?.mockResolvedValue({
      network: "PUBLIC",
      networkPassphrase: PUBLIC_PASSPHRASE,
    });

    const details = await walletGetNetworkDetails();
    expect(details).toEqual({ network: "PUBLIC", networkPassphrase: PUBLIC_PASSPHRASE });
    expect(isExpectedNetwork(details.networkPassphrase, STELLAR_TESTNET_PASSPHRASE)).toBe(false);
  });

  it("accepts Testnet when the wallet reports the testnet passphrase", async () => {
    stubBrowser();
    await connectAlbedo();
    const details = await walletGetNetworkDetails();
    expect(details.networkPassphrase).toBe(STELLAR_TESTNET_PASSPHRASE);
    expect(isExpectedNetwork(details.networkPassphrase, STELLAR_TESTNET_PASSPHRASE)).toBe(true);
  });

  it("treats wallets without getNetwork as unsupported instead of assuming mainnet", async () => {
    stubBrowser();
    await connectWalletById("hana");

    const error = await walletGetNetworkDetails().catch((reason: unknown) => reason);
    expect(isNetworkUnsupportedError(error)).toBe(true);
  });

  it("does not trust HOT Wallet's hardcoded mainnet network response", async () => {
    stubBrowser();
    await connectWalletById("hot-wallet");

    const error = await walletGetNetworkDetails().catch((reason: unknown) => reason);
    expect(isNetworkUnsupportedError(error)).toBe(true);
  });
});

describe("signing guards and error mapping", () => {
  it("refuses to sign for any non-testnet passphrase before calling the wallet", async () => {
    stubBrowser();
    await connectAlbedo();

    await expect(
      walletSignTransaction("xdr", { networkPassphrase: PUBLIC_PASSPHRASE, address: ADDRESS }),
    ).rejects.toThrow(WALLET_NETWORK_GUARD_MESSAGE);
    await expect(
      walletSignAuthEntry("auth", { networkPassphrase: PUBLIC_PASSPHRASE, address: ADDRESS }),
    ).rejects.toThrow(WALLET_NETWORK_GUARD_MESSAGE);

    expect(mocks.kit.signTransaction).not.toHaveBeenCalled();
    expect(mocks.kit.signAuthEntry).not.toHaveBeenCalled();
  });

  it("passes the explicit Testnet passphrase to signTransaction and signAuthEntry", async () => {
    stubBrowser();
    await connectAlbedo();

    await expect(
      walletSignTransaction("xdr", { networkPassphrase: TESTNET_PASSPHRASE, address: ADDRESS }),
    ).resolves.toMatchObject({ signedTxXdr: "signed-xdr" });
    await expect(
      walletSignAuthEntry("auth", { networkPassphrase: TESTNET_PASSPHRASE, address: ADDRESS }),
    ).resolves.toMatchObject({ signedAuthEntry: "signed-auth" });

    expect(mocks.kit.signTransaction).toHaveBeenCalledWith("xdr", {
      networkPassphrase: STELLAR_TESTNET_PASSPHRASE,
      address: ADDRESS,
    });
    expect(mocks.kit.signAuthEntry).toHaveBeenCalledWith("auth", {
      networkPassphrase: STELLAR_TESTNET_PASSPHRASE,
      address: ADDRESS,
    });
  });

  it("maps wallet signing rejections, unsupported methods, and blocked popups", async () => {
    stubBrowser();
    await connectAlbedo();

    mocks.kit.signTransaction.mockRejectedValue({
      code: -4,
      message: "The user rejected this request.",
    });
    const rejected = await walletSignTransaction("xdr", {
      networkPassphrase: TESTNET_PASSPHRASE,
      address: ADDRESS,
    }).catch((reason: unknown) => reason);
    expect(mapError(rejected)).toMatchObject({
      kind: "wallet",
      message: "You cancelled the wallet request. Nothing was sent.",
    });

    mocks.kit.signTransaction.mockRejectedValue({
      message: 'xBull does not support the "signAuthEntry" function',
    });
    const unsupported = await walletSignTransaction("xdr", {
      networkPassphrase: TESTNET_PASSPHRASE,
      address: ADDRESS,
    }).catch((reason: unknown) => reason);
    expect(mapError(unsupported)).toMatchObject({
      kind: "wallet",
      message: WALLET_UNSUPPORTED_MESSAGE,
    });

    mocks.kit.signAuthEntry.mockRejectedValue({ message: "Popup window blocked" });
    const popup = await walletSignAuthEntry("auth", {
      networkPassphrase: TESTNET_PASSPHRASE,
      address: ADDRESS,
    }).catch((reason: unknown) => reason);
    expect(mapError(popup)).toMatchObject({
      kind: "wallet",
      message: WALLET_POPUP_BLOCKED_MESSAGE,
    });
  });
});

describe("WalletConnect gating", () => {
  it("leaves WalletConnect out when no Reown project ID is configured", async () => {
    stubBrowser();
    await listSupportedWallets();

    const ids = mocks.state.modules.map((mod) => mod.productId);
    expect(ids).not.toContain("wallet_connect");
    expect(mocks.state.walletConnectParams).toHaveLength(0);
  });

  it("adds WalletConnect for Testnet only when a Reown project ID is present", async () => {
    stubBrowser();
    configureWalletKit({ walletConnectProjectId: "public-reown-id", reset: true });
    await listSupportedWallets();

    const ids = mocks.state.modules.map((mod) => mod.productId);
    expect(ids).toContain("wallet_connect");
    expect(mocks.state.walletConnectParams).toHaveLength(1);
    expect(mocks.state.walletConnectParams[0]).toMatchObject({
      projectId: "public-reown-id",
      allowedChains: ["stellar:testnet"],
      metadata: expect.objectContaining({
        name: "Escrowa",
        url: "https://escrowa-app.vercel.app",
      }),
    });
  });

  it("treats a blank Reown project ID as not configured", async () => {
    stubBrowser();
    configureWalletKit({ walletConnectProjectId: "   ", reset: true });
    await listSupportedWallets();

    expect(mocks.state.modules.map((mod) => mod.productId)).not.toContain("wallet_connect");
  });

  it("connects inside Varial mobile through WalletConnect when configured", async () => {
    stubBrowser({
      userAgent: "Mozilla/5.0 FreighterMobile/2.0",
      stellar: { provider: "freighter", platform: "mobile" },
    });
    configureWalletKit({ walletConnectProjectId: "public-reown-id", reset: true });

    const connection = await connectWithWalletPicker();
    expect(connection).toEqual({
      address: ADDRESS,
      walletId: "wallet_connect",
      walletName: "WalletConnect",
    });
    expect(mocks.kit.setWallet).toHaveBeenCalledWith("wallet_connect");
    expect(mocks.kit.authModal).not.toHaveBeenCalled();
  });

  it("maps a wallet-connect request with no configured module clearly", async () => {
    stubBrowser();
    const error = await connectWalletById("wallet_connect").catch((reason: unknown) => reason);
    expect(mapError(error).message).toBe(WALLET_CONNECT_NOT_CONFIGURED_MESSAGE);
  });
});
