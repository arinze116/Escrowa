#![no_std]

use soroban_sdk::{contract, contractimpl, token::TokenClient, Address, Env, String};

pub mod errors;
pub mod events;
pub mod storage;
pub mod types;

#[cfg(test)]
mod test;

use errors::EscrowError;
use events::{
    DealCancelled, DealCreated, DealDisputed, DealFunded, DealRefunded, DealReleased, DealResolved,
    DealShipped,
};
use storage::{
    add_user_deal, get_config as read_config, get_user_deals as read_user_deals, require_config,
    require_deal, set_config, set_deal,
};
use types::{Config, Deal, Status};

pub const FEE_DENOMINATOR: i128 = 10_000;
pub const MAX_FEE_BPS: u32 = 500;
pub const MAX_TITLE_LEN: u32 = 80;
pub const MIN_WINDOW_SECS: u64 = 60;
pub const MAX_WINDOW_SECS: u64 = 30 * 24 * 60 * 60;

#[contract]
pub struct EscrowContract;

#[contractimpl]
impl EscrowContract {
    pub fn init(
        env: Env,
        admin: Address,
        fee_bps: u32,
        fee_recipient: Address,
    ) -> Result<(), EscrowError> {
        admin.require_auth();

        if read_config(&env).is_some() {
            return Err(EscrowError::AlreadyInitialized);
        }
        if fee_bps > MAX_FEE_BPS {
            return Err(EscrowError::InvalidFee);
        }

        let config = Config {
            admin,
            fee_bps,
            fee_recipient,
            next_id: 1,
        };
        set_config(&env, &config);
        Ok(())
    }

    #[allow(clippy::too_many_arguments)]
    pub fn create_deal(
        env: Env,
        seller: Address,
        buyer: Option<Address>,
        arbiter: Address,
        token: Address,
        amount: i128,
        title: String,
        ship_window_secs: u64,
        confirm_window_secs: u64,
    ) -> Result<u64, EscrowError> {
        seller.require_auth();

        let mut config = require_config(&env)?;

        if amount <= 0 {
            return Err(EscrowError::InvalidAmount);
        }
        amount
            .checked_mul(i128::from(config.fee_bps))
            .ok_or(EscrowError::MathOverflow)?;
        if !valid_window(ship_window_secs) || !valid_window(confirm_window_secs) {
            return Err(EscrowError::InvalidWindow);
        }
        if title.len() > MAX_TITLE_LEN {
            return Err(EscrowError::TitleTooLong);
        }

        if arbiter == seller {
            return Err(EscrowError::SameParty);
        }
        if let Some(ref assigned_buyer) = buyer {
            if assigned_buyer == &seller || assigned_buyer == &arbiter {
                return Err(EscrowError::SameParty);
            }
        }

        let deal_id = config.next_id;
        config.next_id = config
            .next_id
            .checked_add(1)
            .ok_or(EscrowError::MathOverflow)?;

        let deal = Deal {
            id: deal_id,
            seller: seller.clone(),
            buyer,
            arbiter: arbiter.clone(),
            token: token.clone(),
            amount,
            title,
            ship_window_secs,
            confirm_window_secs,
            funded_at: 0,
            shipped_at: 0,
            disputed_at: 0,
            status: Status::Open,
            fee_bps: config.fee_bps,
        };

        set_config(&env, &config);
        set_deal(&env, &deal);
        add_user_deal(&env, &seller, deal_id)?;

        DealCreated {
            deal_id,
            seller,
            arbiter,
            token,
            amount,
        }
        .publish(&env);

        Ok(deal_id)
    }

    pub fn fund_deal(env: Env, deal_id: u64, buyer: Address) -> Result<(), EscrowError> {
        buyer.require_auth();

        let mut deal = require_deal(&env, deal_id)?;
        if deal.status != Status::Open {
            return Err(EscrowError::InvalidStatus);
        }
        if let Some(ref assigned_buyer) = deal.buyer {
            if assigned_buyer != &buyer {
                return Err(EscrowError::BuyerMismatch);
            }
        }
        if buyer == deal.seller || buyer == deal.arbiter {
            return Err(EscrowError::SameParty);
        }

        let now = env.ledger().timestamp();
        deal.buyer = Some(buyer.clone());
        deal.funded_at = now;
        deal.status = Status::Funded;
        set_deal(&env, &deal);
        add_user_deal(&env, &buyer, deal_id)?;

        let contract_address = env.current_contract_address();
        TokenClient::new(&env, &deal.token).transfer(&buyer, &contract_address, &deal.amount);

        DealFunded {
            deal_id,
            seller: deal.seller,
            buyer,
            amount: deal.amount,
        }
        .publish(&env);

        Ok(())
    }

    pub fn mark_shipped(env: Env, deal_id: u64) -> Result<(), EscrowError> {
        let mut deal = require_deal(&env, deal_id)?;
        deal.seller.require_auth();

        if deal.status != Status::Funded {
            return Err(EscrowError::InvalidStatus);
        }

        deal.shipped_at = env.ledger().timestamp();
        deal.status = Status::Shipped;
        set_deal(&env, &deal);

        DealShipped {
            deal_id,
            seller: deal.seller,
            buyer: deal.buyer.ok_or(EscrowError::InvalidStatus)?,
        }
        .publish(&env);

        Ok(())
    }

    pub fn confirm_delivery(env: Env, deal_id: u64) -> Result<(), EscrowError> {
        let mut deal = require_deal(&env, deal_id)?;
        let buyer = deal.buyer.clone().ok_or(EscrowError::InvalidStatus)?;
        buyer.require_auth();

        if deal.status != Status::Shipped {
            return Err(EscrowError::InvalidStatus);
        }

        let (seller_amount, fee_amount) = fee_split(deal.amount, deal.fee_bps)?;
        let config = require_config(&env)?;

        deal.status = Status::Released;
        set_deal(&env, &deal);

        pay_seller_and_fee(&env, &deal, &config, seller_amount, fee_amount);

        DealReleased {
            deal_id,
            seller: deal.seller,
            buyer,
            seller_amount,
            fee_amount,
        }
        .publish(&env);

        Ok(())
    }

    pub fn claim_after_timeout(env: Env, deal_id: u64) -> Result<(), EscrowError> {
        let mut deal = require_deal(&env, deal_id)?;
        deal.seller.require_auth();

        if deal.status != Status::Shipped {
            return Err(EscrowError::InvalidStatus);
        }
        let deadline = deal
            .shipped_at
            .checked_add(deal.confirm_window_secs)
            .ok_or(EscrowError::MathOverflow)?;
        if env.ledger().timestamp() <= deadline {
            return Err(EscrowError::TooEarly);
        }

        let (seller_amount, fee_amount) = fee_split(deal.amount, deal.fee_bps)?;
        let config = require_config(&env)?;
        let buyer = deal.buyer.clone().ok_or(EscrowError::InvalidStatus)?;

        deal.status = Status::Released;
        set_deal(&env, &deal);

        pay_seller_and_fee(&env, &deal, &config, seller_amount, fee_amount);

        DealReleased {
            deal_id,
            seller: deal.seller,
            buyer,
            seller_amount,
            fee_amount,
        }
        .publish(&env);

        Ok(())
    }

    pub fn refund_unshipped(env: Env, deal_id: u64) -> Result<(), EscrowError> {
        let mut deal = require_deal(&env, deal_id)?;
        let buyer = deal.buyer.clone().ok_or(EscrowError::InvalidStatus)?;
        buyer.require_auth();

        if deal.status != Status::Funded {
            return Err(EscrowError::InvalidStatus);
        }
        let deadline = deal
            .funded_at
            .checked_add(deal.ship_window_secs)
            .ok_or(EscrowError::MathOverflow)?;
        if env.ledger().timestamp() <= deadline {
            return Err(EscrowError::TooEarly);
        }

        deal.status = Status::Refunded;
        set_deal(&env, &deal);

        refund_buyer(&env, &deal, &buyer);

        DealRefunded {
            deal_id,
            buyer,
            amount: deal.amount,
        }
        .publish(&env);

        Ok(())
    }

    pub fn seller_cancel(env: Env, deal_id: u64) -> Result<(), EscrowError> {
        let mut deal = require_deal(&env, deal_id)?;
        deal.seller.require_auth();

        if deal.status != Status::Funded {
            return Err(EscrowError::InvalidStatus);
        }

        let buyer = deal.buyer.clone().ok_or(EscrowError::InvalidStatus)?;
        deal.status = Status::Refunded;
        set_deal(&env, &deal);

        refund_buyer(&env, &deal, &buyer);

        DealRefunded {
            deal_id,
            buyer,
            amount: deal.amount,
        }
        .publish(&env);

        Ok(())
    }

    pub fn cancel_open(env: Env, deal_id: u64) -> Result<(), EscrowError> {
        let mut deal = require_deal(&env, deal_id)?;
        deal.seller.require_auth();

        if deal.status != Status::Open {
            return Err(EscrowError::InvalidStatus);
        }

        deal.status = Status::Cancelled;
        set_deal(&env, &deal);

        DealCancelled {
            deal_id,
            seller: deal.seller,
        }
        .publish(&env);

        Ok(())
    }

    pub fn open_dispute(env: Env, deal_id: u64, caller: Address) -> Result<(), EscrowError> {
        let mut deal = require_deal(&env, deal_id)?;
        caller.require_auth();

        if deal.status != Status::Shipped {
            return Err(EscrowError::InvalidStatus);
        }

        let buyer = deal.buyer.clone().ok_or(EscrowError::InvalidStatus)?;
        if caller != deal.seller && caller != buyer {
            return Err(EscrowError::Unauthorized);
        }

        let deadline = deal
            .shipped_at
            .checked_add(deal.confirm_window_secs)
            .ok_or(EscrowError::MathOverflow)?;
        if env.ledger().timestamp() > deadline {
            return Err(EscrowError::TooLate);
        }

        deal.disputed_at = env.ledger().timestamp();
        deal.status = Status::Disputed;
        set_deal(&env, &deal);

        DealDisputed { deal_id, caller }.publish(&env);

        Ok(())
    }

    pub fn resolve(env: Env, deal_id: u64, seller_wins: bool) -> Result<(), EscrowError> {
        let mut deal = require_deal(&env, deal_id)?;
        deal.arbiter.require_auth();

        if deal.status != Status::Disputed {
            return Err(EscrowError::InvalidStatus);
        }

        let buyer = deal.buyer.clone().ok_or(EscrowError::InvalidStatus)?;
        let config = require_config(&env)?;

        let (seller_amount, fee_amount, buyer_refund) = if seller_wins {
            let (seller_amount, fee_amount) = fee_split(deal.amount, deal.fee_bps)?;
            (seller_amount, fee_amount, 0)
        } else {
            (0, 0, deal.amount)
        };

        deal.status = Status::Resolved;
        set_deal(&env, &deal);

        if seller_wins {
            pay_seller_and_fee(&env, &deal, &config, seller_amount, fee_amount);
        } else {
            refund_buyer(&env, &deal, &buyer);
        }

        DealResolved {
            deal_id,
            arbiter: deal.arbiter,
            seller_wins,
            seller_amount,
            fee_amount,
            buyer_refund,
        }
        .publish(&env);

        Ok(())
    }

    pub fn get_deal(env: Env, deal_id: u64) -> Result<Deal, EscrowError> {
        require_deal(&env, deal_id)
    }

    pub fn get_user_deals(env: Env, addr: Address) -> soroban_sdk::Vec<u64> {
        read_user_deals(&env, &addr)
    }

    pub fn get_config(env: Env) -> Result<Config, EscrowError> {
        require_config(&env)
    }
}

fn valid_window(window_secs: u64) -> bool {
    (MIN_WINDOW_SECS..=MAX_WINDOW_SECS).contains(&window_secs)
}

fn fee_split(amount: i128, fee_bps: u32) -> Result<(i128, i128), EscrowError> {
    let fee = amount
        .checked_mul(i128::from(fee_bps))
        .ok_or(EscrowError::MathOverflow)?
        / FEE_DENOMINATOR;
    let seller_amount = amount.checked_sub(fee).ok_or(EscrowError::MathOverflow)?;
    Ok((seller_amount, fee))
}

fn pay_seller_and_fee(
    env: &Env,
    deal: &Deal,
    config: &Config,
    seller_amount: i128,
    fee_amount: i128,
) {
    let token = TokenClient::new(env, &deal.token);
    let contract_address = env.current_contract_address();

    if seller_amount > 0 {
        token.transfer(&contract_address, &deal.seller, &seller_amount);
    }
    if fee_amount > 0 {
        token.transfer(&contract_address, &config.fee_recipient, &fee_amount);
    }
}

fn refund_buyer(env: &Env, deal: &Deal, buyer: &Address) {
    let token = TokenClient::new(env, &deal.token);
    token.transfer(&env.current_contract_address(), buyer, &deal.amount);
}
