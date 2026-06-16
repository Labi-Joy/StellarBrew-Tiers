#![no_std]
//! CheerVault — the main entry point of StellarBrew Tiers.
//!
//! Users call `cheer(message)` which:
//!   1. Stores the cheer in the per-user log and global recent-cheer feed.
//!   2. Increments the user's cumulative cheer count.
//!   3. Emits a `CheerLogged` event.
//!   4. If the user has crossed a tier threshold (1 → Espresso, 5 → Latte,
//!      15 → Bottomless), it makes a **cross-contract call** to BadgeBook to
//!      grant the badge.
//!
//! The BadgeBook contract address is set once during `init` and CheerVault is
//! BadgeBook's admin, so the cross-contract auth flows automatically.

use soroban_sdk::{
    contract, contractclient, contracterror, contractimpl, contracttype, symbol_short, Address,
    Env, String, Vec,
};

const MAX_FEED: u32 = 100;
const MAX_MESSAGE_LEN: u32 = 140;

// Tier thresholds. Tier u32 codes match BadgeBook's:
//   1 = Espresso (>= 1 cheer)
//   2 = Latte    (>= 5 cheers)
//   3 = Bottomless (>= 15 cheers)
const TIER_ESPRESSO_AT: u32 = 1;
const TIER_LATTE_AT: u32 = 5;
const TIER_BOTTOMLESS_AT: u32 = 15;

#[contracttype]
#[derive(Clone)]
pub struct Cheer {
    pub sender: Address,
    pub message: String,
    pub timestamp: u64,
}

#[contracttype]
#[derive(Clone)]
pub struct LeaderEntry {
    pub sender: Address,
    pub count: u32,
}

#[contracttype]
pub enum DataKey {
    BadgeBook,
    Feed,
    UserCount(Address),
    LeaderboardSenders, // Vec<Address> — small set we track top-10 over
}

#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq, PartialOrd, Ord)]
#[repr(u32)]
pub enum Error {
    AlreadyInitialized = 1,
    NotInitialized = 2,
    MessageEmpty = 3,
    MessageTooLong = 4,
}

// Stub of BadgeBook's interface that we'll call into via the cross-contract
// client. This avoids a Rust dep on the badge_book crate while still giving us
// a typed Client. The deployed contract must implement a grant_badge method
// with this name and arg shape; the return value is ignored from our side.
#[contractclient(name = "BadgeBookCrossCall")]
pub trait BadgeBookInterface {
    fn grant_badge(env: Env, user: Address, tier: u32);
}

#[contract]
pub struct CheerVault;

#[contractimpl]
impl CheerVault {
    /// One-shot init. Records the BadgeBook contract address that we'll
    /// cross-contract-call on tier promotions.
    pub fn init(env: Env, badge_book: Address) -> Result<(), Error> {
        if env.storage().instance().has(&DataKey::BadgeBook) {
            return Err(Error::AlreadyInitialized);
        }
        env.storage()
            .instance()
            .set(&DataKey::BadgeBook, &badge_book);
        Ok(())
    }

    pub fn badge_book(env: Env) -> Option<Address> {
        env.storage().instance().get(&DataKey::BadgeBook)
    }

    /// Main entry point. The user signs this call (require_auth), we store
    /// the cheer, bump their count, emit an event, and on tier crossings we
    /// cross-contract-call BadgeBook to grant the badge.
    pub fn cheer(env: Env, sender: Address, message: String) -> Result<u32, Error> {
        sender.require_auth();

        let len = message.len();
        if len == 0 {
            return Err(Error::MessageEmpty);
        }
        if len > MAX_MESSAGE_LEN {
            return Err(Error::MessageTooLong);
        }

        let timestamp = env.ledger().timestamp();

        // Append to global feed, capped at MAX_FEED most-recent cheers.
        let mut feed: Vec<Cheer> = env
            .storage()
            .persistent()
            .get(&DataKey::Feed)
            .unwrap_or_else(|| Vec::new(&env));
        feed.push_back(Cheer {
            sender: sender.clone(),
            message: message.clone(),
            timestamp,
        });
        while feed.len() > MAX_FEED {
            feed.pop_front();
        }
        env.storage().persistent().set(&DataKey::Feed, &feed);

        // Bump per-user count.
        let new_count = env
            .storage()
            .persistent()
            .get(&DataKey::UserCount(sender.clone()))
            .unwrap_or(0u32)
            + 1;
        env.storage()
            .persistent()
            .set(&DataKey::UserCount(sender.clone()), &new_count);

        // Track the leaderboard set (we keep all senders, the frontend sorts).
        let mut leaders: Vec<Address> = env
            .storage()
            .persistent()
            .get(&DataKey::LeaderboardSenders)
            .unwrap_or_else(|| Vec::new(&env));
        if !leaders.iter().any(|a| a == sender) {
            leaders.push_back(sender.clone());
            env.storage()
                .persistent()
                .set(&DataKey::LeaderboardSenders, &leaders);
        }

        env.events().publish(
            (symbol_short!("cheered"), sender.clone()),
            (message, timestamp, new_count),
        );

        // Tier check. We use exact-match so we only fire once per threshold.
        let tier_just_unlocked = match new_count {
            TIER_ESPRESSO_AT => Some(1u32),
            TIER_LATTE_AT => Some(2u32),
            TIER_BOTTOMLESS_AT => Some(3u32),
            _ => None,
        };

        if let Some(tier) = tier_just_unlocked {
            let badge_book_addr: Address = env
                .storage()
                .instance()
                .get(&DataKey::BadgeBook)
                .ok_or(Error::NotInitialized)?;
            let badge_book = BadgeBookCrossCall::new(&env, &badge_book_addr);
            // Cross-contract call. CheerVault's auth as admin of BadgeBook
            // is provided implicitly by the contract authorization model.
            badge_book.grant_badge(&sender, &tier);

            env.events()
                .publish((symbol_short!("tierup"), sender), tier);
        }

        Ok(new_count)
    }

    pub fn cheers_by(env: Env, user: Address) -> u32 {
        env.storage()
            .persistent()
            .get(&DataKey::UserCount(user))
            .unwrap_or(0)
    }

    pub fn recent_cheers(env: Env) -> Vec<Cheer> {
        env.storage()
            .persistent()
            .get(&DataKey::Feed)
            .unwrap_or_else(|| Vec::new(&env))
    }

    /// Returns the leaderboard as an unsorted list (sender, cheer count).
    /// The frontend handles sort + top-N truncation so the contract stays cheap.
    pub fn leaderboard(env: Env) -> Vec<LeaderEntry> {
        let leaders: Vec<Address> = env
            .storage()
            .persistent()
            .get(&DataKey::LeaderboardSenders)
            .unwrap_or_else(|| Vec::new(&env));
        let mut out: Vec<LeaderEntry> = Vec::new(&env);
        for sender in leaders.iter() {
            let count: u32 = env
                .storage()
                .persistent()
                .get(&DataKey::UserCount(sender.clone()))
                .unwrap_or(0);
            out.push_back(LeaderEntry { sender, count });
        }
        out
    }
}

#[cfg(test)]
mod test;
