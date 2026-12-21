use soroban_sdk::contracterror;

#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq, PartialOrd, Ord)]
#[repr(u32)]
pub enum EscrowError {
    NotInitialized = 1,
    AlreadyInitialized = 2,
    InvalidAmount = 3,
    InvalidWindow = 4,
    InvalidFee = 5,
    TitleTooLong = 6,
    DealNotFound = 7,
    InvalidStatus = 8,
    Unauthorized = 9,
    BuyerMismatch = 10,
    SameParty = 11,
    TooEarly = 12,
    TooLate = 13,
    IndexFull = 14,
    MathOverflow = 15,
}
