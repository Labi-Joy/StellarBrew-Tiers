#![no_std]
//! BadgeBook — admin-gated registry of tier badges granted to users.
//!
//! The "admin" is the address of the CheerVault contract. Only the admin can
//! grant badges; anyone can read them. Each user's badges are stored as a Vec
//! of tier identifiers.
//!
//! Tier values are u32 to match `Tier` in the CheerVault contract:
//!   1 = Espresso, 2 = Latte, 3 = Bottomless.

use soroban_sdk::{
    contract, contracterror, contractimpl, contracttype, symbol_short, Address, Env, Vec,
};

#[contracttype]
pub enum DataKey {
    Admin,
    Badges(Address),
    HolderCount(u32), // tier -> number of unique holders
}

#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq, PartialOrd, Ord)]
#[repr(u32)]
pub enum Error {
    AlreadyInitialized = 1,
    NotInitialized = 2,
    NotAdmin = 3,
    InvalidTier = 4,
}

#[contract]
pub struct BadgeBook;

#[contractimpl]
impl BadgeBook {
    /// One-shot initialization. Sets the admin (typically the CheerVault
    /// contract address). Reverts if called twice.
    pub fn init(env: Env, admin: Address) -> Result<(), Error> {
        if env.storage().instance().has(&DataKey::Admin) {
            return Err(Error::AlreadyInitialized);
        }
        env.storage().instance().set(&DataKey::Admin, &admin);
        Ok(())
    }

    /// Grant a tier badge to a user. Only the admin (CheerVault) can call this.
    /// Idempotent: granting the same tier twice is a no-op (no double-counting).
    pub fn grant_badge(env: Env, user: Address, tier: u32) -> Result<(), Error> {
        if !(1..=3).contains(&tier) {
            return Err(Error::InvalidTier);
        }
        let admin: Address = env
            .storage()
            .instance()
            .get(&DataKey::Admin)
            .ok_or(Error::NotInitialized)?;
        admin.require_auth();

        let mut badges: Vec<u32> = env
            .storage()
            .persistent()
            .get(&DataKey::Badges(user.clone()))
            .unwrap_or_else(|| Vec::new(&env));

        if badges.iter().any(|t| t == tier) {
            return Ok(()); // no-op, already granted
        }

        badges.push_back(tier);
        env.storage()
            .persistent()
            .set(&DataKey::Badges(user.clone()), &badges);

        let prior: u32 = env
            .storage()
            .persistent()
            .get(&DataKey::HolderCount(tier))
            .unwrap_or(0);
        env.storage()
            .persistent()
            .set(&DataKey::HolderCount(tier), &(prior + 1));

        env.events()
            .publish((symbol_short!("badge"), user, tier), prior + 1);

        Ok(())
    }

    pub fn get_badges(env: Env, user: Address) -> Vec<u32> {
        env.storage()
            .persistent()
            .get(&DataKey::Badges(user))
            .unwrap_or_else(|| Vec::new(&env))
    }

    pub fn total_holders(env: Env, tier: u32) -> u32 {
        env.storage()
            .persistent()
            .get(&DataKey::HolderCount(tier))
            .unwrap_or(0)
    }

    pub fn admin(env: Env) -> Option<Address> {
        env.storage().instance().get(&DataKey::Admin)
    }
}

#[cfg(test)]
mod test;
