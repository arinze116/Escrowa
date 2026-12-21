use soroban_sdk::{contracttype, Address, String};

#[contracttype]
#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub enum Status {
    Open,
    Funded,
    Shipped,
    Disputed,
    Released,
    Refunded,
    Resolved,
    Cancelled,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Deal {
    pub id: u64,
    pub seller: Address,
    pub buyer: Option<Address>,
    pub arbiter: Address,
    pub token: Address,
    pub amount: i128,
    pub title: String,
    pub ship_window_secs: u64,
    pub confirm_window_secs: u64,
    pub funded_at: u64,
    pub shipped_at: u64,
    pub disputed_at: u64,
    pub status: Status,
    pub fee_bps: u32,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Config {
    pub admin: Address,
    pub fee_bps: u32,
    pub fee_recipient: Address,
    pub next_id: u64,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub enum DataKey {
    Config,
    Deal(u64),
    UserDeals(Address),
}
