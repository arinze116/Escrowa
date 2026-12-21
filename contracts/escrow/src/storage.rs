use soroban_sdk::{Address, Env, Vec};

use crate::errors::EscrowError;
use crate::types::{Config, DataKey, Deal};

pub const USER_DEALS_CAP: u32 = 200;
pub const PERSISTENT_TTL_THRESHOLD: u32 = 120_960;
pub const PERSISTENT_TTL_EXTEND_TO: u32 = 3_110_400;
pub const INSTANCE_TTL_THRESHOLD: u32 = 120_960;
pub const INSTANCE_TTL_EXTEND_TO: u32 = 3_110_400;

pub fn extend_instance_ttl(env: &Env) {
    env.storage()
        .instance()
        .extend_ttl(INSTANCE_TTL_THRESHOLD, INSTANCE_TTL_EXTEND_TO);
}

pub fn extend_deal_ttl(env: &Env, deal_id: u64) {
    env.storage().persistent().extend_ttl(
        &DataKey::Deal(deal_id),
        PERSISTENT_TTL_THRESHOLD,
        PERSISTENT_TTL_EXTEND_TO,
    );
}

pub fn extend_user_deals_ttl(env: &Env, user: &Address) {
    env.storage().persistent().extend_ttl(
        &DataKey::UserDeals(user.clone()),
        PERSISTENT_TTL_THRESHOLD,
        PERSISTENT_TTL_EXTEND_TO,
    );
}

pub fn get_config(env: &Env) -> Option<Config> {
    let config = env.storage().instance().get(&DataKey::Config);
    if config.is_some() {
        extend_instance_ttl(env);
    }
    config
}

pub fn require_config(env: &Env) -> Result<Config, EscrowError> {
    get_config(env).ok_or(EscrowError::NotInitialized)
}

pub fn set_config(env: &Env, config: &Config) {
    env.storage().instance().set(&DataKey::Config, config);
    extend_instance_ttl(env);
}

pub fn get_deal(env: &Env, deal_id: u64) -> Option<Deal> {
    let deal: Option<Deal> = env.storage().persistent().get(&DataKey::Deal(deal_id));
    if deal.is_some() {
        extend_deal_ttl(env, deal_id);
    }
    deal
}

pub fn require_deal(env: &Env, deal_id: u64) -> Result<Deal, EscrowError> {
    get_deal(env, deal_id).ok_or(EscrowError::DealNotFound)
}

pub fn set_deal(env: &Env, deal: &Deal) {
    env.storage()
        .persistent()
        .set(&DataKey::Deal(deal.id), deal);
    extend_deal_ttl(env, deal.id);
}

pub fn get_user_deals(env: &Env, user: &Address) -> Vec<u64> {
    let deals: Option<Vec<u64>> = env
        .storage()
        .persistent()
        .get(&DataKey::UserDeals(user.clone()));
    match deals {
        Some(list) => {
            extend_user_deals_ttl(env, user);
            list
        }
        None => Vec::new(env),
    }
}

pub fn add_user_deal(env: &Env, user: &Address, deal_id: u64) -> Result<(), EscrowError> {
    let mut deals = get_user_deals(env, user);
    if deals.len() >= USER_DEALS_CAP {
        return Err(EscrowError::IndexFull);
    }
    deals.push_back(deal_id);
    env.storage()
        .persistent()
        .set(&DataKey::UserDeals(user.clone()), &deals);
    extend_user_deals_ttl(env, user);
    Ok(())
}
