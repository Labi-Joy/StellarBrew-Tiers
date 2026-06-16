#![cfg(test)]
use super::*;
use soroban_sdk::{testutils::Address as _, Env};

fn setup<'a>() -> (Env, Address, Address, BadgeBookClient<'a>) {
    let env = Env::default();
    env.mock_all_auths();
    let admin = Address::generate(&env);
    let contract_id = env.register(BadgeBook, ());
    let client = BadgeBookClient::new(&env, &contract_id);
    client.init(&admin);
    (env, admin, contract_id, client)
}

#[test]
fn init_sets_admin_and_rejects_second_call() {
    let (env, admin, _, client) = setup();
    assert_eq!(client.admin(), Some(admin.clone()));

    let second = Address::generate(&env);
    let res = client.try_init(&second);
    assert_eq!(res, Err(Ok(Error::AlreadyInitialized)));
}

#[test]
fn admin_can_grant_badge_and_holder_count_increments() {
    let (env, _admin, _, client) = setup();
    let user_a = Address::generate(&env);
    let user_b = Address::generate(&env);

    assert_eq!(client.total_holders(&1u32), 0);
    client.grant_badge(&user_a, &1u32);
    client.grant_badge(&user_b, &1u32);
    assert_eq!(client.total_holders(&1u32), 2);

    let badges = client.get_badges(&user_a);
    assert_eq!(badges.len(), 1);
    assert_eq!(badges.get(0).unwrap(), 1u32);
}

#[test]
fn duplicate_grant_is_idempotent() {
    let (env, _admin, _, client) = setup();
    let user = Address::generate(&env);

    client.grant_badge(&user, &2u32);
    client.grant_badge(&user, &2u32);
    client.grant_badge(&user, &2u32);

    assert_eq!(client.get_badges(&user).len(), 1);
    assert_eq!(client.total_holders(&2u32), 1);
}

#[test]
fn rejects_invalid_tier() {
    let (env, _, _, client) = setup();
    let user = Address::generate(&env);
    assert_eq!(client.try_grant_badge(&user, &0u32), Err(Ok(Error::InvalidTier)));
    assert_eq!(client.try_grant_badge(&user, &4u32), Err(Ok(Error::InvalidTier)));
    assert_eq!(client.try_grant_badge(&user, &99u32), Err(Ok(Error::InvalidTier)));
}

#[test]
fn multiple_tiers_per_user_accumulate() {
    let (env, _, _, client) = setup();
    let user = Address::generate(&env);

    client.grant_badge(&user, &1u32);
    client.grant_badge(&user, &2u32);
    client.grant_badge(&user, &3u32);

    let badges = client.get_badges(&user);
    assert_eq!(badges.len(), 3);
    assert_eq!(client.total_holders(&1u32), 1);
    assert_eq!(client.total_holders(&2u32), 1);
    assert_eq!(client.total_holders(&3u32), 1);
}
