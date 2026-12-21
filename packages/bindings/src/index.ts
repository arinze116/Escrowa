import { Buffer } from "buffer";
import { Address } from "@stellar/stellar-sdk";
import {
  AssembledTransaction,
  Client as ContractClient,
  ClientOptions as ContractClientOptions,
  MethodOptions,
  Result,
  Spec as ContractSpec,
} from "@stellar/stellar-sdk/contract";
import type {
  u32,
  i32,
  u64,
  i64,
  u128,
  i128,
  u256,
  i256,
  Option,
  Timepoint,
  Duration,
} from "@stellar/stellar-sdk/contract";
export * from "@stellar/stellar-sdk";
export * as contract from "@stellar/stellar-sdk/contract";
export * as rpc from "@stellar/stellar-sdk/rpc";

if (typeof window !== "undefined") {
  //@ts-ignore Buffer exists
  window.Buffer = window.Buffer || Buffer;
}


export const networks = {
  testnet: {
    networkPassphrase: "Test SDF Network ; September 2015",
    contractId: "CCL5QMMGNFGUQMS3GJYS6GT6ERQITWONU7OZYP3DLLXLLYJSNB3G4QYV",
  }
} as const


export interface Deal {
  amount: i128;
  arbiter: string;
  buyer: Option<string>;
  confirm_window_secs: u64;
  disputed_at: u64;
  fee_bps: u32;
  funded_at: u64;
  id: u64;
  seller: string;
  ship_window_secs: u64;
  shipped_at: u64;
  status: Status;
  title: string;
  token: string;
}


export interface Config {
  admin: string;
  fee_bps: u32;
  fee_recipient: string;
  next_id: u64;
}

export type Status = {tag: "Open", values: void} | {tag: "Funded", values: void} | {tag: "Shipped", values: void} | {tag: "Disputed", values: void} | {tag: "Released", values: void} | {tag: "Refunded", values: void} | {tag: "Resolved", values: void} | {tag: "Cancelled", values: void};

export const EscrowError = {
  1: {message:"NotInitialized"},
  2: {message:"AlreadyInitialized"},
  3: {message:"InvalidAmount"},
  4: {message:"InvalidWindow"},
  5: {message:"InvalidFee"},
  6: {message:"TitleTooLong"},
  7: {message:"DealNotFound"},
  8: {message:"InvalidStatus"},
  9: {message:"Unauthorized"},
  10: {message:"BuyerMismatch"},
  11: {message:"SameParty"},
  12: {message:"TooEarly"},
  13: {message:"TooLate"},
  14: {message:"IndexFull"},
  15: {message:"MathOverflow"}
}









export interface Client {
  /**
   * Construct and simulate a init transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  init: ({admin, fee_bps, fee_recipient}: {admin: string, fee_bps: u32, fee_recipient: string}, options?: MethodOptions) => Promise<AssembledTransaction<Result<void>>>

  /**
   * Construct and simulate a resolve transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  resolve: ({deal_id, seller_wins}: {deal_id: u64, seller_wins: boolean}, options?: MethodOptions) => Promise<AssembledTransaction<Result<void>>>

  /**
   * Construct and simulate a get_deal transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  get_deal: ({deal_id}: {deal_id: u64}, options?: MethodOptions) => Promise<AssembledTransaction<Result<Deal>>>

  /**
   * Construct and simulate a fund_deal transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  fund_deal: ({deal_id, buyer}: {deal_id: u64, buyer: string}, options?: MethodOptions) => Promise<AssembledTransaction<Result<void>>>

  /**
   * Construct and simulate a get_config transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  get_config: (options?: MethodOptions) => Promise<AssembledTransaction<Result<Config>>>

  /**
   * Construct and simulate a cancel_open transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  cancel_open: ({deal_id}: {deal_id: u64}, options?: MethodOptions) => Promise<AssembledTransaction<Result<void>>>

  /**
   * Construct and simulate a create_deal transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  create_deal: ({seller, buyer, arbiter, token, amount, title, ship_window_secs, confirm_window_secs}: {seller: string, buyer: Option<string>, arbiter: string, token: string, amount: i128, title: string, ship_window_secs: u64, confirm_window_secs: u64}, options?: MethodOptions) => Promise<AssembledTransaction<Result<u64>>>

  /**
   * Construct and simulate a mark_shipped transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  mark_shipped: ({deal_id}: {deal_id: u64}, options?: MethodOptions) => Promise<AssembledTransaction<Result<void>>>

  /**
   * Construct and simulate a open_dispute transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  open_dispute: ({deal_id, caller}: {deal_id: u64, caller: string}, options?: MethodOptions) => Promise<AssembledTransaction<Result<void>>>

  /**
   * Construct and simulate a seller_cancel transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  seller_cancel: ({deal_id}: {deal_id: u64}, options?: MethodOptions) => Promise<AssembledTransaction<Result<void>>>

  /**
   * Construct and simulate a get_user_deals transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  get_user_deals: ({addr}: {addr: string}, options?: MethodOptions) => Promise<AssembledTransaction<Array<u64>>>

  /**
   * Construct and simulate a confirm_delivery transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  confirm_delivery: ({deal_id}: {deal_id: u64}, options?: MethodOptions) => Promise<AssembledTransaction<Result<void>>>

  /**
   * Construct and simulate a refund_unshipped transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  refund_unshipped: ({deal_id}: {deal_id: u64}, options?: MethodOptions) => Promise<AssembledTransaction<Result<void>>>

  /**
   * Construct and simulate a claim_after_timeout transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  claim_after_timeout: ({deal_id}: {deal_id: u64}, options?: MethodOptions) => Promise<AssembledTransaction<Result<void>>>

}
export class Client extends ContractClient {
  static async deploy<T = Client>(
    /** Options for initializing a Client as well as for calling a method, with extras specific to deploying. */
    options: MethodOptions &
      Omit<ContractClientOptions, "contractId"> & {
        /** The hash of the Wasm blob, which must already be installed on-chain. */
        wasmHash: Buffer | string;
        /** Salt used to generate the contract's ID. Passed through to {@link Operation.createCustomContract}. Default: random. */
        salt?: Buffer | Uint8Array;
        /** The format used to decode `wasmHash`, if it's provided as a string. */
        format?: "hex" | "base64";
      }
  ): Promise<AssembledTransaction<T>> {
    return ContractClient.deploy(null, options)
  }
  constructor(public readonly options: ContractClientOptions) {
    super(
      new ContractSpec([ "AAAAAAAAAAAAAAAEaW5pdAAAAAMAAAAAAAAABWFkbWluAAAAAAAAEwAAAAAAAAAHZmVlX2JwcwAAAAAEAAAAAAAAAA1mZWVfcmVjaXBpZW50AAAAAAAAEwAAAAEAAAPpAAAAAgAAB9AAAAALRXNjcm93RXJyb3IA",
        "AAAAAAAAAAAAAAAHcmVzb2x2ZQAAAAACAAAAAAAAAAdkZWFsX2lkAAAAAAYAAAAAAAAAC3NlbGxlcl93aW5zAAAAAAEAAAABAAAD6QAAAAIAAAfQAAAAC0VzY3Jvd0Vycm9yAA==",
        "AAAAAAAAAAAAAAAIZ2V0X2RlYWwAAAABAAAAAAAAAAdkZWFsX2lkAAAAAAYAAAABAAAD6QAAB9AAAAAERGVhbAAAB9AAAAALRXNjcm93RXJyb3IA",
        "AAAAAAAAAAAAAAAJZnVuZF9kZWFsAAAAAAAAAgAAAAAAAAAHZGVhbF9pZAAAAAAGAAAAAAAAAAVidXllcgAAAAAAABMAAAABAAAD6QAAAAIAAAfQAAAAC0VzY3Jvd0Vycm9yAA==",
        "AAAAAAAAAAAAAAAKZ2V0X2NvbmZpZwAAAAAAAAAAAAEAAAPpAAAH0AAAAAZDb25maWcAAAAAB9AAAAALRXNjcm93RXJyb3IA",
        "AAAAAAAAAAAAAAALY2FuY2VsX29wZW4AAAAAAQAAAAAAAAAHZGVhbF9pZAAAAAAGAAAAAQAAA+kAAAACAAAH0AAAAAtFc2Nyb3dFcnJvcgA=",
        "AAAAAAAAAAAAAAALY3JlYXRlX2RlYWwAAAAACAAAAAAAAAAGc2VsbGVyAAAAAAATAAAAAAAAAAVidXllcgAAAAAAA+gAAAATAAAAAAAAAAdhcmJpdGVyAAAAABMAAAAAAAAABXRva2VuAAAAAAAAEwAAAAAAAAAGYW1vdW50AAAAAAALAAAAAAAAAAV0aXRsZQAAAAAAABAAAAAAAAAAEHNoaXBfd2luZG93X3NlY3MAAAAGAAAAAAAAABNjb25maXJtX3dpbmRvd19zZWNzAAAAAAYAAAABAAAD6QAAAAYAAAfQAAAAC0VzY3Jvd0Vycm9yAA==",
        "AAAAAAAAAAAAAAAMbWFya19zaGlwcGVkAAAAAQAAAAAAAAAHZGVhbF9pZAAAAAAGAAAAAQAAA+kAAAACAAAH0AAAAAtFc2Nyb3dFcnJvcgA=",
        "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" ]),
      options
    )
  }
  public readonly fromJSON = {
    init: this.txFromJSON<Result<void>>,
        resolve: this.txFromJSON<Result<void>>,
        get_deal: this.txFromJSON<Result<Deal>>,
        fund_deal: this.txFromJSON<Result<void>>,
        get_config: this.txFromJSON<Result<Config>>,
        cancel_open: this.txFromJSON<Result<void>>,
        create_deal: this.txFromJSON<Result<u64>>,
        mark_shipped: this.txFromJSON<Result<void>>,
        open_dispute: this.txFromJSON<Result<void>>,
        seller_cancel: this.txFromJSON<Result<void>>,
        get_user_deals: this.txFromJSON<Array<u64>>,
        confirm_delivery: this.txFromJSON<Result<void>>,
        refund_unshipped: this.txFromJSON<Result<void>>,
        claim_after_timeout: this.txFromJSON<Result<void>>
  }
}