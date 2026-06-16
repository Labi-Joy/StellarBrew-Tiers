#![cfg(test)]
extern crate std;

use super::*;
use badge_book::{BadgeBook, BadgeBookClient};
use soroban_sdk::{testutils::Address as _, Env, String, Vec as SdkVec};

struct TestCtx<'a> {
    env: Env,
    badge_book: BadgeBookClient<'a>,
    badge_book_addr: Address,
    vault: CheerVaultClient<'a>,
    user: Address,
}

fn setup<'a>() -> TestCtx<'a> {
    let env = Env::default();
    env.mock_all_auths();

    let badge_book_addr = env.register(BadgeBook, ());
    let badge_book = BadgeBookClient::new(&env, &badge_book_addr);
    let vault_addr = env.register(CheerVault, ());
    let vault = CheerVaultClient::new(&env, &vault_addr);

    // Wire them up: BadgeBook trusts CheerVault as admin, CheerVault knows
    // BadgeBook's address for the cross-contract calls.
    badge_book.init(&vault_addr);
    vault.init(&badge_book_addr);

    let user = Address::generate(&env);
    TestCtx {
        env,
        badge_book,
        badge_book_addr,
        vault,
        user,
    }
}

fn msg(env: &Env, s: &str) -> String {
    String::from_str(env, s)
}

#[test]
fn init_records_badge_book_and_rejects_second_call() {
    let ctx = setup();
    assert_eq!(ctx.vault.badge_book(), Some(ctx.badge_book_addr.clone()));
    let other = Address::generate(&ctx.env);
    let res = ctx.vault.try_init(&other);
    assert_eq!(res, Err(Ok(Error::AlreadyInitialized)));
}

#[test]
fn cheer_stores_message_and_increments_count() {
    let ctx = setup();
    let new_count = ctx.vault.cheer(&ctx.user, &msg(&ctx.env, "Stay caffeinated!"));
    assert_eq!(new_count, 1);
    assert_eq!(ctx.vault.cheers_by(&ctx.user), 1);
    assert_eq!(ctx.vault.recent_cheers().len(), 1);
}

#[test]
fn rejects_empty_and_oversize_messages() {
    let ctx = setup();
    assert_eq!(
        ctx.vault.try_cheer(&ctx.user, &msg(&ctx.env, "")),
        Err(Ok(Error::MessageEmpty))
    );
    let too_long: std::string::String = std::iter::repeat('a').take(141).collect();
    assert_eq!(
        ctx.vault.try_cheer(&ctx.user, &msg(&ctx.env, &too_long)),
        Err(Ok(Error::MessageTooLong))
    );
}

#[test]
fn first_cheer_unlocks_espresso_badge_in_badge_book() {
    let ctx = setup();
    ctx.vault.cheer(&ctx.user, &msg(&ctx.env, "first"));

    let badges = ctx.badge_book.get_badges(&ctx.user);
    assert_eq!(badges.len(), 1);
    assert_eq!(badges.get(0).unwrap(), 1u32, "expected Espresso tier (1)");
    assert_eq!(ctx.badge_book.total_holders(&1u32), 1);
}

#[test]
fn fifth_cheer_unlocks_latte_badge_in_badge_book() {
    let ctx = setup();
    for i in 1..=5 {
        ctx.vault.cheer(&ctx.user, &msg(&ctx.env, &std::format!("c{}", i)));
    }
    assert_eq!(ctx.vault.cheers_by(&ctx.user), 5);

    let badges = ctx.badge_book.get_badges(&ctx.user);
    // Should have Espresso (granted at count=1) and Latte (granted at count=5).
    assert_eq!(badges.len(), 2);
    assert_eq!(badges.get(0).unwrap(), 1u32);
    assert_eq!(badges.get(1).unwrap(), 2u32);
}

#[test]
fn fifteenth_cheer_unlocks_bottomless_badge_in_badge_book() {
    let ctx = setup();
    for i in 1..=15 {
        ctx.vault.cheer(&ctx.user, &msg(&ctx.env, &std::format!("c{}", i)));
    }
    assert_eq!(ctx.vault.cheers_by(&ctx.user), 15);

    let badges = ctx.badge_book.get_badges(&ctx.user);
    // Should have all three: Espresso (1), Latte (5), Bottomless (15).
    assert_eq!(badges.len(), 3);
    assert_eq!(badges.get(0).unwrap(), 1u32);
    assert_eq!(badges.get(1).unwrap(), 2u32);
    assert_eq!(badges.get(2).unwrap(), 3u32);
}

#[test]
fn leaderboard_returns_all_unique_senders() {
    let ctx = setup();
    let a = Address::generate(&ctx.env);
    let b = Address::generate(&ctx.env);
    ctx.vault.cheer(&a, &msg(&ctx.env, "ay"));
    ctx.vault.cheer(&a, &msg(&ctx.env, "ay2"));
    ctx.vault.cheer(&b, &msg(&ctx.env, "be"));
    let board: SdkVec<LeaderEntry> = ctx.vault.leaderboard();
    assert_eq!(board.len(), 2);
    let total: u32 = board.iter().map(|e| e.count).sum();
    assert_eq!(total, 3);
}

#[test]
fn non_threshold_cheer_count_does_not_grant_badge() {
    let ctx = setup();
    // 3 cheers — past Espresso (1), before Latte (5). Should have exactly 1 badge.
    for i in 1..=3 {
        ctx.vault.cheer(&ctx.user, &msg(&ctx.env, &std::format!("c{}", i)));
    }
    assert_eq!(ctx.vault.cheers_by(&ctx.user), 3);
    assert_eq!(ctx.badge_book.get_badges(&ctx.user).len(), 1);
}
