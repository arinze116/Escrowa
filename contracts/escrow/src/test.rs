use soroban_sdk::testutils::storage::{Instance as _, Persistent as _};
use soroban_sdk::testutils::{Address as _, Events as _, Ledger as _, MockAuth, MockAuthInvoke};
use soroban_sdk::token::{StellarAssetClient, TokenClient};
use soroban_sdk::{Address, Env, Event, IntoVal, InvokeError, String};

use crate::errors::EscrowError;
use crate::events::{
    DealCancelled, DealCreated, DealDisputed, DealFunded, DealRefunded, DealReleased, DealResolved,
    DealShipped,
};
use crate::storage::{INSTANCE_TTL_EXTEND_TO, PERSISTENT_TTL_EXTEND_TO, USER_DEALS_CAP};
use crate::types::{DataKey, Status};
use crate::{EscrowContract, EscrowContractClient};

const ONE_HOUR: u64 = 3_600;
const TEN_DAYS: u64 = 10 * 24 * 60 * 60;
const INITIAL_TIMESTAMP: u64 = 1_700_000_000;

struct TestContext<'a> {
    env: Env,
    contract_id: Address,
    client: EscrowContractClient<'a>,
    token: Address,
    token_client: TokenClient<'a>,
    fee_recipient: Address,
    seller: Address,
    buyer: Address,
    arbiter: Address,
}

fn setup<'a>() -> TestContext<'a> {
    let env = Env::default();
    env.mock_all_auths();
    env.ledger().set_timestamp(INITIAL_TIMESTAMP);

    let contract_id = env.register(EscrowContract, ());
    let client = EscrowContractClient::new(&env, &contract_id);

    let token_admin = Address::generate(&env);
    let sac = env.register_stellar_asset_contract_v2(token_admin.clone());
    let token = sac.address();
    let token_client = TokenClient::new(&env, &token);
    let token_admin_client = StellarAssetClient::new(&env, &token);

    let admin = Address::generate(&env);
    let fee_recipient = Address::generate(&env);
    let seller = Address::generate(&env);
    let buyer = Address::generate(&env);
    let arbiter = Address::generate(&env);

    token_admin_client.mint(&buyer, &10_000_000);

    client.init(&admin, &100, &fee_recipient);

    TestContext {
        env,
        contract_id,
        client,
        token,
        token_client,
        fee_recipient,
        seller,
        buyer,
        arbiter,
    }
}

impl<'a> TestContext<'a> {
    fn create_default_deal(&self) -> u64 {
        self.client.create_deal(
            &self.seller,
            &None,
            &self.arbiter,
            &self.token,
            &100_000,
            &String::from_str(&self.env, "Vintage denim jacket"),
            &ONE_HOUR,
            &TEN_DAYS,
        )
    }

    fn create_preassigned_deal(&self) -> u64 {
        self.client.create_deal(
            &self.seller,
            &Some(self.buyer.clone()),
            &self.arbiter,
            &self.token,
            &100_000,
            &String::from_str(&self.env, "Preassigned order"),
            &ONE_HOUR,
            &TEN_DAYS,
        )
    }

    fn fund_default(&self, deal_id: u64) {
        self.client.fund_deal(&deal_id, &self.buyer);
    }

    fn ship_default(&self, deal_id: u64) {
        self.client.mark_shipped(&deal_id);
    }
}

#[test]
fn test_init_succeeds_once_and_rejects_second_and_high_fee() {
    let env = Env::default();
    env.mock_all_auths();
    let contract_id = env.register(EscrowContract, ());
    let client = EscrowContractClient::new(&env, &contract_id);

    let admin = Address::generate(&env);
    let fee_recipient = Address::generate(&env);

    assert_eq!(
        client.try_init(&admin, &501, &fee_recipient),
        Err(Ok(EscrowError::InvalidFee))
    );
    assert_eq!(client.try_init(&admin, &100, &fee_recipient), Ok(Ok(())));
    assert_eq!(
        client.try_init(&admin, &100, &fee_recipient),
        Err(Ok(EscrowError::AlreadyInitialized))
    );

    let config = client.get_config();
    assert_eq!(config.admin, admin);
    assert_eq!(config.fee_bps, 100);
    assert_eq!(config.fee_recipient, fee_recipient);
    assert_eq!(config.next_id, 1);
}

#[test]
fn test_create_deal_valid_and_rejects_invalid_inputs() {
    let ctx = setup();

    let deal_id = ctx.create_default_deal();
    assert_eq!(deal_id, 1);

    let deal = ctx.client.get_deal(&deal_id);
    assert_eq!(deal.id, 1);
    assert_eq!(deal.seller, ctx.seller);
    assert_eq!(deal.buyer, None);
    assert_eq!(deal.arbiter, ctx.arbiter);
    assert_eq!(deal.token, ctx.token);
    assert_eq!(deal.amount, 100_000);
    assert_eq!(deal.status, Status::Open);
    assert_eq!(deal.fee_bps, 100);
    assert_eq!(deal.funded_at, 0);
    assert_eq!(deal.shipped_at, 0);
    assert_eq!(deal.disputed_at, 0);

    let title = String::from_str(&ctx.env, "Phone");
    let make = |amount: i128, ship: u64, confirm: u64, t: String| {
        ctx.client.try_create_deal(
            &ctx.seller,
            &None,
            &ctx.arbiter,
            &ctx.token,
            &amount,
            &t,
            &ship,
            &confirm,
        )
    };

    assert_eq!(
        make(0, ONE_HOUR, ONE_HOUR, title.clone()),
        Err(Ok(EscrowError::InvalidAmount))
    );
    assert_eq!(
        make(-1, ONE_HOUR, ONE_HOUR, title.clone()),
        Err(Ok(EscrowError::InvalidAmount))
    );
    assert_eq!(
        make(100, 59, ONE_HOUR, title.clone()),
        Err(Ok(EscrowError::InvalidWindow))
    );
    assert_eq!(
        make(100, ONE_HOUR, 30 * 24 * 60 * 60 + 1, title.clone()),
        Err(Ok(EscrowError::InvalidWindow))
    );
    assert_eq!(
        make(i128::MAX, ONE_HOUR, ONE_HOUR, title.clone()),
        Err(Ok(EscrowError::MathOverflow))
    );

    let long_title = String::from_str(&ctx.env, &"a".repeat(81));
    assert_eq!(
        make(100, ONE_HOUR, ONE_HOUR, long_title),
        Err(Ok(EscrowError::TitleTooLong))
    );

    assert_eq!(
        ctx.client.try_create_deal(
            &ctx.seller,
            &None,
            &ctx.seller,
            &ctx.token,
            &100,
            &title,
            &ONE_HOUR,
            &ONE_HOUR,
        ),
        Err(Ok(EscrowError::SameParty))
    );

    assert_eq!(
        ctx.client.try_create_deal(
            &ctx.seller,
            &Some(ctx.seller.clone()),
            &ctx.arbiter,
            &ctx.token,
            &100,
            &title,
            &ONE_HOUR,
            &ONE_HOUR,
        ),
        Err(Ok(EscrowError::SameParty))
    );

    assert_eq!(
        ctx.client.try_create_deal(
            &ctx.seller,
            &Some(ctx.arbiter.clone()),
            &ctx.arbiter,
            &ctx.token,
            &100,
            &title,
            &ONE_HOUR,
            &ONE_HOUR,
        ),
        Err(Ok(EscrowError::SameParty))
    );

    assert_eq!(ctx.client.get_config().next_id, 2);
    assert_eq!(
        ctx.client.get_user_deals(&ctx.seller),
        soroban_sdk::vec![&ctx.env, 1]
    );
    assert_eq!(
        ctx.client.try_get_deal(&2),
        Err(Ok(EscrowError::DealNotFound))
    );
}

#[test]
fn test_fund_deal_moves_tokens_and_enforces_preassigned_buyer() {
    let ctx = setup();
    let deal_id = ctx.create_default_deal();

    assert_eq!(ctx.token_client.balance(&ctx.buyer), 10_000_000);
    ctx.fund_default(deal_id);

    assert_eq!(ctx.token_client.balance(&ctx.buyer), 9_900_000);
    assert_eq!(ctx.token_client.balance(&ctx.contract_id), 100_000);

    let deal = ctx.client.get_deal(&deal_id);
    assert_eq!(deal.status, Status::Funded);
    assert_eq!(deal.buyer, Some(ctx.buyer.clone()));
    assert_eq!(deal.funded_at, INITIAL_TIMESTAMP);

    assert_eq!(
        ctx.client.try_fund_deal(&deal_id, &ctx.buyer),
        Err(Ok(EscrowError::InvalidStatus))
    );
    assert_eq!(ctx.token_client.balance(&ctx.buyer), 9_900_000);
    assert_eq!(ctx.token_client.balance(&ctx.contract_id), 100_000);

    let other = Address::generate(&ctx.env);
    let preassigned_id = ctx.create_preassigned_deal();
    assert_eq!(
        ctx.client.try_fund_deal(&preassigned_id, &other),
        Err(Ok(EscrowError::BuyerMismatch))
    );
    ctx.client.fund_deal(&preassigned_id, &ctx.buyer);
    assert_eq!(ctx.client.get_deal(&preassigned_id).status, Status::Funded);

    let seller_self = ctx.client.create_deal(
        &ctx.seller,
        &None,
        &ctx.arbiter,
        &ctx.token,
        &1_000,
        &String::from_str(&ctx.env, "Self fund attempt"),
        &ONE_HOUR,
        &ONE_HOUR,
    );
    assert_eq!(
        ctx.client.try_fund_deal(&seller_self, &ctx.seller),
        Err(Ok(EscrowError::SameParty))
    );

    let arbiter_self = ctx.client.create_deal(
        &ctx.seller,
        &None,
        &ctx.arbiter,
        &ctx.token,
        &1_000,
        &String::from_str(&ctx.env, "Arbiter fund attempt"),
        &ONE_HOUR,
        &ONE_HOUR,
    );
    assert_eq!(
        ctx.client.try_fund_deal(&arbiter_self, &ctx.arbiter),
        Err(Ok(EscrowError::SameParty))
    );
}

#[test]
fn test_happy_path_pays_seller_and_fee_and_clears_contract_balance() {
    let ctx = setup();
    let deal_id = ctx.create_default_deal();

    ctx.fund_default(deal_id);
    ctx.ship_default(deal_id);
    ctx.client.confirm_delivery(&deal_id);

    let deal = ctx.client.get_deal(&deal_id);
    assert_eq!(deal.status, Status::Released);

    assert_eq!(ctx.token_client.balance(&ctx.seller), 99_000);
    assert_eq!(ctx.token_client.balance(&ctx.fee_recipient), 1_000);
    assert_eq!(ctx.token_client.balance(&ctx.contract_id), 0);
    assert_eq!(ctx.token_client.balance(&ctx.buyer), 9_900_000);
}

#[test]
fn test_timeout_claim_fails_before_window_and_succeeds_after() {
    let ctx = setup();
    let deal_id = ctx.create_default_deal();
    ctx.fund_default(deal_id);
    ctx.ship_default(deal_id);

    let shipped_at = ctx.client.get_deal(&deal_id).shipped_at;
    ctx.env.ledger().set_timestamp(shipped_at + TEN_DAYS);
    assert_eq!(
        ctx.client.try_claim_after_timeout(&deal_id),
        Err(Ok(EscrowError::TooEarly))
    );

    ctx.env.ledger().set_timestamp(shipped_at + TEN_DAYS + 1);
    ctx.client.claim_after_timeout(&deal_id);

    assert_eq!(ctx.client.get_deal(&deal_id).status, Status::Released);
    assert_eq!(ctx.token_client.balance(&ctx.seller), 99_000);
    assert_eq!(ctx.token_client.balance(&ctx.fee_recipient), 1_000);
    assert_eq!(ctx.token_client.balance(&ctx.contract_id), 0);
}

#[test]
fn test_refund_unshipped_fails_before_window_succeeds_after_and_blocked_after_shipping() {
    let ctx = setup();
    let deal_id = ctx.create_default_deal();
    ctx.fund_default(deal_id);

    let funded_at = ctx.client.get_deal(&deal_id).funded_at;
    ctx.env.ledger().set_timestamp(funded_at + ONE_HOUR);
    assert_eq!(
        ctx.client.try_refund_unshipped(&deal_id),
        Err(Ok(EscrowError::TooEarly))
    );

    ctx.env.ledger().set_timestamp(funded_at + ONE_HOUR + 1);
    ctx.client.refund_unshipped(&deal_id);

    assert_eq!(ctx.client.get_deal(&deal_id).status, Status::Refunded);
    assert_eq!(ctx.token_client.balance(&ctx.buyer), 10_000_000);
    assert_eq!(ctx.token_client.balance(&ctx.seller), 0);
    assert_eq!(ctx.token_client.balance(&ctx.fee_recipient), 0);
    assert_eq!(ctx.token_client.balance(&ctx.contract_id), 0);

    let shipped_id = ctx.create_default_deal();
    ctx.fund_default(shipped_id);
    ctx.ship_default(shipped_id);
    ctx.env
        .ledger()
        .set_timestamp(ctx.client.get_deal(&shipped_id).funded_at + ONE_HOUR + 1);
    assert_eq!(
        ctx.client.try_refund_unshipped(&shipped_id),
        Err(Ok(EscrowError::InvalidStatus))
    );
}

#[test]
fn test_seller_cancel_and_open_cancel() {
    let ctx = setup();

    let open_id = ctx.create_default_deal();
    ctx.client.cancel_open(&open_id);
    assert_eq!(ctx.client.get_deal(&open_id).status, Status::Cancelled);

    let funded_id = ctx.create_default_deal();
    ctx.fund_default(funded_id);
    ctx.client.seller_cancel(&funded_id);

    assert_eq!(ctx.client.get_deal(&funded_id).status, Status::Refunded);
    assert_eq!(ctx.token_client.balance(&ctx.buyer), 10_000_000);
    assert_eq!(ctx.token_client.balance(&ctx.contract_id), 0);
}

#[test]
fn test_dispute_rules_and_resolution_fee_rules() {
    let ctx = setup();

    let open_id = ctx.create_default_deal();
    assert_eq!(
        ctx.client.try_open_dispute(&open_id, &ctx.buyer),
        Err(Ok(EscrowError::InvalidStatus))
    );

    let seller_win_id = ctx.create_default_deal();
    ctx.fund_default(seller_win_id);
    ctx.ship_default(seller_win_id);
    ctx.client.open_dispute(&seller_win_id, &ctx.buyer);
    assert_eq!(ctx.client.get_deal(&seller_win_id).status, Status::Disputed);

    assert_eq!(ctx.client.try_resolve(&seller_win_id, &true), Ok(Ok(())));
    assert_eq!(ctx.client.get_deal(&seller_win_id).status, Status::Resolved);
    assert_eq!(ctx.token_client.balance(&ctx.seller), 99_000);
    assert_eq!(ctx.token_client.balance(&ctx.fee_recipient), 1_000);
    assert_eq!(ctx.token_client.balance(&ctx.contract_id), 0);

    let buyer_win_id = ctx.create_default_deal();
    ctx.fund_default(buyer_win_id);
    ctx.ship_default(buyer_win_id);
    ctx.client.open_dispute(&buyer_win_id, &ctx.seller);
    ctx.client.resolve(&buyer_win_id, &false);

    assert_eq!(ctx.client.get_deal(&buyer_win_id).status, Status::Resolved);
    assert_eq!(ctx.token_client.balance(&ctx.buyer), 9_900_000);
    assert_eq!(ctx.token_client.balance(&ctx.contract_id), 0);

    let late_id = ctx.create_default_deal();
    ctx.fund_default(late_id);
    ctx.ship_default(late_id);
    let shipped_at = ctx.client.get_deal(&late_id).shipped_at;
    ctx.env.ledger().set_timestamp(shipped_at + TEN_DAYS + 1);
    assert_eq!(
        ctx.client.try_open_dispute(&late_id, &ctx.buyer),
        Err(Ok(EscrowError::TooLate))
    );

    let unauthorized_id = ctx.create_default_deal();
    ctx.fund_default(unauthorized_id);
    ctx.ship_default(unauthorized_id);
    let outsider = Address::generate(&ctx.env);
    assert_eq!(
        ctx.client.try_open_dispute(&unauthorized_id, &outsider),
        Err(Ok(EscrowError::Unauthorized))
    );
}

#[test]
fn test_authorization_every_mutating_function_rejects_missing_auth() {
    let env = Env::default();
    env.mock_all_auths();
    let contract_id = env.register(EscrowContract, ());
    let client = EscrowContractClient::new(&env, &contract_id);

    let admin = Address::generate(&env);
    let fee_recipient = Address::generate(&env);
    let seller = Address::generate(&env);
    let buyer = Address::generate(&env);
    let arbiter = Address::generate(&env);
    let token_admin = Address::generate(&env);
    let sac = env.register_stellar_asset_contract_v2(token_admin.clone());
    let token = sac.address();
    let token_admin_client = StellarAssetClient::new(&env, &token);
    token_admin_client.mint(&buyer, &10_000_000);

    client.init(&admin, &100, &fee_recipient);

    let title = String::from_str(&env, "Auth check");
    let make = || {
        client.create_deal(
            &seller, &None, &arbiter, &token, &100_000, &title, &ONE_HOUR, &TEN_DAYS,
        )
    };

    let open_id = make();
    let funded_id = make();
    client.fund_deal(&funded_id, &buyer);
    let shipped_id = make();
    client.fund_deal(&shipped_id, &buyer);
    client.mark_shipped(&shipped_id);
    let disputed_id = make();
    client.fund_deal(&disputed_id, &buyer);
    client.mark_shipped(&disputed_id);
    client.open_dispute(&disputed_id, &buyer);
    let timeout_id = make();
    client.fund_deal(&timeout_id, &buyer);
    client.mark_shipped(&timeout_id);

    env.set_auths(&[]);

    assert_eq!(
        client.try_create_deal(
            &seller, &None, &arbiter, &token, &100_000, &title, &ONE_HOUR, &TEN_DAYS,
        ),
        Err(Err(InvokeError::Abort))
    );
    assert_eq!(
        client.try_fund_deal(&open_id, &buyer),
        Err(Err(InvokeError::Abort))
    );
    assert_eq!(
        client.try_mark_shipped(&funded_id),
        Err(Err(InvokeError::Abort))
    );
    assert_eq!(
        client.try_confirm_delivery(&shipped_id),
        Err(Err(InvokeError::Abort))
    );
    assert_eq!(
        client.try_refund_unshipped(&funded_id),
        Err(Err(InvokeError::Abort))
    );
    assert_eq!(
        client.try_seller_cancel(&funded_id),
        Err(Err(InvokeError::Abort))
    );
    assert_eq!(
        client.try_cancel_open(&open_id),
        Err(Err(InvokeError::Abort))
    );
    assert_eq!(
        client.try_open_dispute(&shipped_id, &buyer),
        Err(Err(InvokeError::Abort))
    );
    assert_eq!(
        client.try_resolve(&disputed_id, &true),
        Err(Err(InvokeError::Abort))
    );

    env.ledger().set_timestamp(INITIAL_TIMESTAMP + TEN_DAYS + 1);
    assert_eq!(
        client.try_refund_unshipped(&funded_id),
        Err(Err(InvokeError::Abort))
    );
    assert_eq!(
        client.try_claim_after_timeout(&timeout_id),
        Err(Err(InvokeError::Abort))
    );

    let fresh_env = Env::default();
    let fresh_admin = Address::generate(&fresh_env);
    let fresh_fee_recipient = Address::generate(&fresh_env);
    fresh_env.set_auths(&[]);
    let fresh_id = fresh_env.register(EscrowContract, ());
    let fresh_client = EscrowContractClient::new(&fresh_env, &fresh_id);
    assert_eq!(
        fresh_client.try_init(&fresh_admin, &100, &fresh_fee_recipient),
        Err(Err(InvokeError::Abort))
    );
}

#[test]
fn test_wrong_caller_cannot_satisfy_role_auth() {
    let ctx = setup();
    let outsider = Address::generate(&ctx.env);

    let funded_id = ctx.create_default_deal();
    ctx.fund_default(funded_id);
    let args = (funded_id,).into_val(&ctx.env);
    let auth = MockAuth {
        address: &outsider,
        invoke: &MockAuthInvoke {
            contract: &ctx.contract_id,
            fn_name: "mark_shipped",
            args,
            sub_invokes: &[],
        },
    };
    assert_eq!(
        ctx.client.mock_auths(&[auth]).try_mark_shipped(&funded_id),
        Err(Err(InvokeError::Abort))
    );

    let shipped_id = ctx.create_default_deal();
    ctx.fund_default(shipped_id);
    ctx.ship_default(shipped_id);
    let args = (shipped_id,).into_val(&ctx.env);
    let auth = MockAuth {
        address: &outsider,
        invoke: &MockAuthInvoke {
            contract: &ctx.contract_id,
            fn_name: "confirm_delivery",
            args,
            sub_invokes: &[],
        },
    };
    assert_eq!(
        ctx.client
            .mock_auths(&[auth])
            .try_confirm_delivery(&shipped_id),
        Err(Err(InvokeError::Abort))
    );

    let disputed_id = ctx.create_default_deal();
    ctx.fund_default(disputed_id);
    ctx.ship_default(disputed_id);
    ctx.client.open_dispute(&disputed_id, &ctx.buyer);
    let args = (disputed_id, true).into_val(&ctx.env);
    let auth = MockAuth {
        address: &outsider,
        invoke: &MockAuthInvoke {
            contract: &ctx.contract_id,
            fn_name: "resolve",
            args,
            sub_invokes: &[],
        },
    };
    assert_eq!(
        ctx.client
            .mock_auths(&[auth])
            .try_resolve(&disputed_id, &true),
        Err(Err(InvokeError::Abort))
    );

    let open_dispute_id = ctx.create_default_deal();
    ctx.fund_default(open_dispute_id);
    ctx.ship_default(open_dispute_id);
    ctx.env.mock_all_auths();
    assert_eq!(
        ctx.client.try_open_dispute(&open_dispute_id, &outsider),
        Err(Ok(EscrowError::Unauthorized))
    );
}

#[test]
fn test_terminal_states_are_immutable() {
    let ctx = setup();
    let outsider = Address::generate(&ctx.env);

    let released_id = ctx.create_default_deal();
    ctx.fund_default(released_id);
    ctx.ship_default(released_id);
    ctx.client.confirm_delivery(&released_id);

    let refunded_id = ctx.create_default_deal();
    ctx.fund_default(refunded_id);
    ctx.client.seller_cancel(&refunded_id);

    let cancelled_id = ctx.create_default_deal();
    ctx.client.cancel_open(&cancelled_id);

    let resolved_id = ctx.create_default_deal();
    ctx.fund_default(resolved_id);
    ctx.ship_default(resolved_id);
    ctx.client.open_dispute(&resolved_id, &ctx.buyer);
    ctx.client.resolve(&resolved_id, &true);

    for id in [released_id, refunded_id, cancelled_id, resolved_id] {
        assert_eq!(
            ctx.client.try_fund_deal(&id, &ctx.buyer),
            Err(Ok(EscrowError::InvalidStatus))
        );
        assert_eq!(
            ctx.client.try_mark_shipped(&id),
            Err(Ok(EscrowError::InvalidStatus))
        );
        assert_eq!(
            ctx.client.try_confirm_delivery(&id),
            Err(Ok(EscrowError::InvalidStatus))
        );
        assert_eq!(
            ctx.client.try_claim_after_timeout(&id),
            Err(Ok(EscrowError::InvalidStatus))
        );
        assert_eq!(
            ctx.client.try_refund_unshipped(&id),
            Err(Ok(EscrowError::InvalidStatus))
        );
        assert_eq!(
            ctx.client.try_seller_cancel(&id),
            Err(Ok(EscrowError::InvalidStatus))
        );
        assert_eq!(
            ctx.client.try_cancel_open(&id),
            Err(Ok(EscrowError::InvalidStatus))
        );
        assert_eq!(
            ctx.client.try_open_dispute(&id, &outsider),
            Err(Ok(EscrowError::InvalidStatus))
        );
        assert_eq!(
            ctx.client.try_resolve(&id, &true),
            Err(Ok(EscrowError::InvalidStatus))
        );
    }
}

#[test]
fn test_rounding_fee_floor_for_small_amounts() {
    let ctx = setup();
    let deal_id = ctx.client.create_deal(
        &ctx.seller,
        &None,
        &ctx.arbiter,
        &ctx.token,
        &1,
        &String::from_str(&ctx.env, "One unit"),
        &ONE_HOUR,
        &ONE_HOUR,
    );
    ctx.fund_default(deal_id);
    ctx.ship_default(deal_id);
    ctx.client.confirm_delivery(&deal_id);

    assert_eq!(ctx.token_client.balance(&ctx.seller), 1);
    assert_eq!(ctx.token_client.balance(&ctx.fee_recipient), 0);
    assert_eq!(ctx.token_client.balance(&ctx.contract_id), 0);
}

#[test]
fn test_events_emitted_for_each_transition() {
    let ctx = setup();
    let deal_id = ctx.create_default_deal();
    assert_eq!(
        ctx.env.events().all().filter_by_contract(&ctx.contract_id),
        [DealCreated {
            deal_id,
            seller: ctx.seller.clone(),
            arbiter: ctx.arbiter.clone(),
            token: ctx.token.clone(),
            amount: 100_000,
        }
        .to_xdr(&ctx.env, &ctx.contract_id)]
    );

    ctx.fund_default(deal_id);
    assert_eq!(
        ctx.env.events().all().filter_by_contract(&ctx.contract_id),
        [DealFunded {
            deal_id,
            seller: ctx.seller.clone(),
            buyer: ctx.buyer.clone(),
            amount: 100_000,
        }
        .to_xdr(&ctx.env, &ctx.contract_id)]
    );

    ctx.ship_default(deal_id);
    assert_eq!(
        ctx.env.events().all().filter_by_contract(&ctx.contract_id),
        [DealShipped {
            deal_id,
            seller: ctx.seller.clone(),
            buyer: ctx.buyer.clone(),
        }
        .to_xdr(&ctx.env, &ctx.contract_id)]
    );

    ctx.client.open_dispute(&deal_id, &ctx.buyer);
    assert_eq!(
        ctx.env.events().all().filter_by_contract(&ctx.contract_id),
        [DealDisputed {
            deal_id,
            caller: ctx.buyer.clone(),
        }
        .to_xdr(&ctx.env, &ctx.contract_id)]
    );

    ctx.client.resolve(&deal_id, &true);
    assert_eq!(
        ctx.env.events().all().filter_by_contract(&ctx.contract_id),
        [DealResolved {
            deal_id,
            arbiter: ctx.arbiter.clone(),
            seller_wins: true,
            seller_amount: 99_000,
            fee_amount: 1_000,
            buyer_refund: 0,
        }
        .to_xdr(&ctx.env, &ctx.contract_id)]
    );

    let released_id = ctx.create_default_deal();
    ctx.fund_default(released_id);
    ctx.ship_default(released_id);
    ctx.client.confirm_delivery(&released_id);
    assert_eq!(
        ctx.env.events().all().filter_by_contract(&ctx.contract_id),
        [DealReleased {
            deal_id: released_id,
            seller: ctx.seller.clone(),
            buyer: ctx.buyer.clone(),
            seller_amount: 99_000,
            fee_amount: 1_000,
        }
        .to_xdr(&ctx.env, &ctx.contract_id)]
    );

    let refunded_id = ctx.create_default_deal();
    ctx.fund_default(refunded_id);
    ctx.client.seller_cancel(&refunded_id);
    assert_eq!(
        ctx.env.events().all().filter_by_contract(&ctx.contract_id),
        [DealRefunded {
            deal_id: refunded_id,
            buyer: ctx.buyer.clone(),
            amount: 100_000,
        }
        .to_xdr(&ctx.env, &ctx.contract_id)]
    );

    let cancelled_id = ctx.create_default_deal();
    ctx.client.cancel_open(&cancelled_id);
    assert_eq!(
        ctx.env.events().all().filter_by_contract(&ctx.contract_id),
        [DealCancelled {
            deal_id: cancelled_id,
            seller: ctx.seller.clone(),
        }
        .to_xdr(&ctx.env, &ctx.contract_id)]
    );
}

#[test]
fn test_user_deal_index_updates_and_caps() {
    let ctx = setup();
    let first = ctx.create_default_deal();
    let second = ctx.create_default_deal();

    assert_eq!(
        ctx.client.get_user_deals(&ctx.seller),
        soroban_sdk::vec![&ctx.env, first, second]
    );

    ctx.fund_default(first);
    assert_eq!(
        ctx.client.get_user_deals(&ctx.buyer),
        soroban_sdk::vec![&ctx.env, first]
    );

    for _ in 0..(USER_DEALS_CAP - 2) {
        ctx.create_default_deal();
    }
    assert_eq!(ctx.client.get_user_deals(&ctx.seller).len(), USER_DEALS_CAP);

    assert_eq!(
        ctx.client.try_create_deal(
            &ctx.seller,
            &None,
            &ctx.arbiter,
            &ctx.token,
            &100,
            &String::from_str(&ctx.env, "Over cap"),
            &ONE_HOUR,
            &ONE_HOUR,
        ),
        Err(Ok(EscrowError::IndexFull))
    );
    assert_eq!(
        ctx.client.get_config().next_id,
        u64::from(USER_DEALS_CAP) + 1
    );
    assert_eq!(
        ctx.client.try_get_deal(&(u64::from(USER_DEALS_CAP) + 1)),
        Err(Ok(EscrowError::DealNotFound))
    );
}

#[test]
fn test_math_overflow_checked_for_fee_multiplication() {
    assert_eq!(
        crate::fee_split(i128::MAX, 500),
        Err(EscrowError::MathOverflow)
    );
    let safe_amount = i128::MAX / 500;
    assert_eq!(
        crate::fee_split(safe_amount, 500),
        Ok((
            safe_amount - (safe_amount * 500 / 10_000),
            safe_amount * 500 / 10_000
        ))
    );
}

#[test]
fn test_get_errors_for_missing_deal_and_config() {
    let env = Env::default();
    env.mock_all_auths();
    let contract_id = env.register(EscrowContract, ());
    let client = EscrowContractClient::new(&env, &contract_id);

    assert_eq!(client.try_get_deal(&99), Err(Ok(EscrowError::DealNotFound)));
    assert_eq!(
        client.try_get_config(),
        Err(Ok(EscrowError::NotInitialized))
    );
}

#[test]
fn test_ttl_extended_on_storage_reads_and_writes() {
    let env = Env::default();
    env.mock_all_auths();
    env.ledger().set_sequence_number(1);
    env.ledger().set_max_entry_ttl(5_000_000);

    let contract_id = env.register(EscrowContract, ());
    let client = EscrowContractClient::new(&env, &contract_id);
    let admin = Address::generate(&env);
    let fee_recipient = Address::generate(&env);
    let seller = Address::generate(&env);
    let arbiter = Address::generate(&env);
    let buyer = Address::generate(&env);
    let token_admin = Address::generate(&env);
    let sac = env.register_stellar_asset_contract_v2(token_admin.clone());
    let token = sac.address();
    StellarAssetClient::new(&env, &token).mint(&buyer, &10_000_000);

    client.init(&admin, &100, &fee_recipient);
    let deal_id = client.create_deal(
        &seller,
        &None,
        &arbiter,
        &token,
        &100_000,
        &String::from_str(&env, "TTL check"),
        &ONE_HOUR,
        &TEN_DAYS,
    );
    client.fund_deal(&deal_id, &buyer);

    let deal_key = DataKey::Deal(deal_id);
    let seller_key = DataKey::UserDeals(seller.clone());
    let buyer_key = DataKey::UserDeals(buyer.clone());
    let fresh_persistent_ttl = PERSISTENT_TTL_EXTEND_TO - 10;

    assert_eq!(
        env.as_contract(&contract_id, || { env.storage().instance().get_ttl() }),
        INSTANCE_TTL_EXTEND_TO
    );
    assert_eq!(
        env.as_contract(&contract_id, || {
            env.storage().persistent().get_ttl(&deal_key)
        }),
        PERSISTENT_TTL_EXTEND_TO
    );
    assert_eq!(
        env.as_contract(&contract_id, || {
            env.storage().persistent().get_ttl(&seller_key)
        }),
        PERSISTENT_TTL_EXTEND_TO
    );

    env.ledger().set_sequence_number(fresh_persistent_ttl);
    let _ = client.get_deal(&deal_id);
    assert_eq!(
        env.as_contract(&contract_id, || {
            env.storage().persistent().get_ttl(&deal_key)
        }),
        PERSISTENT_TTL_EXTEND_TO
    );

    env.ledger()
        .set_sequence_number(PERSISTENT_TTL_EXTEND_TO - 10);
    let _ = client.get_user_deals(&buyer);
    assert_eq!(
        env.as_contract(&contract_id, || {
            env.storage().persistent().get_ttl(&buyer_key)
        }),
        PERSISTENT_TTL_EXTEND_TO
    );
}
