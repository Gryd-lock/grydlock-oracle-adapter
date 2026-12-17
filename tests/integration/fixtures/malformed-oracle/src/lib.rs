//! Test fixture that intentionally breaks the risk-oracle wire contract.
//!
//! `get_score` accepts any `Val` so the call reaches the contract, then
//! returns a bare `u32` instead of `(Score, LedgerStamp, u32)`. The local
//! integration harness deploys it to exercise `StellarRpcTransport` and
//! `SorobanOracle`'s malformed-response path through a real RPC simulation.
#![no_std]

use soroban_sdk::{contract, contractimpl, Env, Val};

#[contract]
pub struct MalformedOracle;

#[contractimpl]
impl MalformedOracle {
    pub fn get_score(_env: Env, _target: Val) -> u32 {
        7
    }
}
