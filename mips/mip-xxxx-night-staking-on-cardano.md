---
MIP: "xxxx"
Title: NIGHT Staking on Cardano
Authors:
  - MicroProofs
Status: Draft
Category: Core
Created: 2026-10-30
Requires: mip-xxxx-native-night-block-rewards, mip-xxxx-cardano-reserve-release
Replaces: none
MPS: MPS-xxxx, Backing Midnight Pools with cNIGHT (PR 455)
License: Apache-2.0
---

<!--
 Copyright Midnight Foundation

 Licensed under the Apache License, Version 2.0 (the "License");
 you may not use this file except in compliance with the License.
 You may obtain a copy of the License at

     https://www.apache.org/licenses/LICENSE-2.0

 Unless required by applicable law or agreed to in writing, software
 distributed under the License is distributed on an "AS IS" BASIS,
 WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 See the License for the specific language governing permissions and
 limitations under the License.
-->

This MIP is one of three written as parts of one solution: NIGHT Staking on Cardano (this document), Native NIGHT Block Production Rewards: Accrual and Claims (the rewards MIP), and Native NIGHT Block Production Rewards: Cardano Reserve Release (the reserve MIP). The three are meant to be reviewed and accepted together. The order in which they become Active is set by their acceptance criteria.

## Abstract

This proposal lets a holder of NIGHT on Cardano (*cNIGHT*) stake it behind a Cardano stake pool that produces Midnight blocks, and lets Midnight count that stake when it selects the committee of each Midnight epoch and when it splits the pool's reward. Every permissionless Midnight block producer is a Cardano SPO registered for Midnight by a node of a registration set on Cardano that holds its keys, the pool's Midnight reward address, an optional fixed cost in NIGHT and a signature by each session key the runtime requires. A holder stakes by locking cNIGHT in a *delegation lock*, a UTXO at the staking contract whose datum names its *owner*, a key or a script, one pool, a Midnight reward address and the Cardano address to which its cNIGHT returns. A lock with no cNIGHT lets an ADA delegator name where its share is paid. Locked cNIGHT generates no *DUST*. Unlocking a lock that holds cNIGHT takes an unbond and a wait of four Cardano epochs.

Midnight already reads cNIGHT balances and their registrations from stable Cardano blocks for DUST generation, and this proposal reads locks and pool registrations the same way. At the start of Cardano epoch `E − 3`, Midnight takes a *stake snapshot* of the cNIGHT behind each pool. That boundary is where Cardano fixed the ADA stake that *Ariadne*, Midnight's committee selection, reads for Cardano epoch `E`, and it comes before the nonce that seeds the committees of its Midnight epochs is known. Midnight reads the registrations and their keys later, at the last block of Cardano epoch `E − 2`, where Ariadne reads candidate registrations today, so a new registration or a key change counts after one to two Cardano epochs.

Within the registered seats of the D-parameter, Ariadne weights each pool by its *virtual stake*, `ada_weight` times its ADA stake plus `cnight_weight` times its staked cNIGHT, with the weighted selection it has for ADA stake. Nothing else in selection changes, except that the filter that drops a registered candidate with no stake tests virtual stake.

This proposal enforces the lock contract, the pool registration, the stake snapshot and the virtual-stake weight in committee selection. It leaves the reward split to the rewards MIP, Native NIGHT Block Production Rewards: Accrual and Claims (midnight-improvement-proposals PR 406), DUST generation itself to the existing cNIGHT observation rules with one exclusion, and the selection algorithm to Ariadne, which needs no new candidate class and no new D-parameter definition.

## Motivation

**NIGHT carries no weight in its own network.** Midnight blocks are produced by a permissioned list today, and the seats that Ariadne opens to Cardano stake pools are decided by the ADA delegated to them. Most NIGHT sits on Cardano as cNIGHT, and the one thing a holder can do with it is register it for DUST generation. With those seats open, the network buys all of its security from another chain's token while its own token is idle. The cost is a holder base with no stake in block production.

**A holder has nothing to point stake at.** A permissionless Midnight block producer is a Cardano stake pool registered for Midnight, and ADA is the only stake that Ariadne counts behind it. A pool that wants NIGHT holders behind it has no way to take their stake, and a holder who wants to back a pool with NIGHT has no way to give it. Staking cNIGHT toward the pools that register for Midnight fills that gap without a new kind of producer. cNIGHT is not needed to earn NIGHT rewards: it is a second asset a holder can stake, so that a pool earns more and its backers share in it.

**The holders are already known to Midnight, on Cardano.** Every cNIGHT holder who generates DUST has a Cardano registration that Midnight reads, and Midnight already attributes every cNIGHT UTXO to the stake credential of its address, where it has one. A lock at one script address adds one datum and one exclusion to that path. It needs no new ledger object, so it needs no hard fork, and it reaches the NIGHT that exists today rather than NIGHT that must first cross a bridge.

**A unit of NIGHT does one job.** Every cNIGHT generates DUST today, and DUST is what pays for Midnight transactions. The FinDaS reward design lets a holder choose, for each unit, between staking it and generating DUST with it, so that no unit earns rewards and pays for fees at once. This proposal adopts that choice, no split: locked cNIGHT generates no DUST, and a holder's unlocked cNIGHT generates DUST as today.

## Specification

### Normative language

The key words MUST, MUST NOT, SHOULD and MAY are to be interpreted as described in BCP 14 ([RFC 2119](https://www.rfc-editor.org/rfc/rfc2119), [RFC 8174](https://www.rfc-editor.org/rfc/rfc8174)) when they appear in capitals. They bind the implementers of Midnight, the contract tooling and wallets. Validator rules and the consensus rule (rule 26, Determinism) are numbered "Fail if" rules; the Midnight rules are MUST rules. A transaction or a block is valid if no rule marks it failed. Two verbs name what Midnight does with Cardano data. Midnight *reads* a lock event or a pool registration when one of its nodes takes it from a Cardano block that is stable (rule 11, Reading); the verb names what each node does on its own, says nothing about when or on which path, and implies no agreement among nodes. Midnight *adopts* a value when the value enters its consensus, which this document requires only of the snapshot record and the committee selected from it, each by a deadline (rule 17, Snapshot finality). `pallet_cnight_observation` calls both steps observation; this document keeps that word only in the names of the pallet and its existing rule.

This proposal relies on these external facts. It cites them and does not restate them.

- Committee selection: `select_authorities` and `weighted_with_guaranteed_assignment` in [`ariadne_v2.rs`](https://github.com/midnightntwrk/midnight-node/blob/main/partner-chains/toolkit/committee-selection/selection/src/ariadne_v2.rs); the D-parameter `DParameter { num_permissioned_candidates, num_registered_candidates }` and the data offset `DATA_MC_EPOCH_OFFSET = 2` in `sidechain_domain`.
- Registered candidates: the candidate data source and the candidate filter `filter_invalid_candidates`, which verifies the signature entries, in [midnight-node](https://github.com/midnightntwrk/midnight-node/tree/main/partner-chains/toolkit).
- Candidate keys: `CandidateKey { id: [u8; 4], bytes }` in `sidechain_domain`. The runtime's session keys decide which keys a registration must carry; this proposal names none beyond `crch`.
- cNIGHT observation: `pallet_cnight_observation` in midnight-node and [`cnight_generates_dust.ak`](https://github.com/midnightntwrk/midnight-reserve-contracts/blob/main/validators/cnight_generates_dust.ak) in midnight-reserve-contracts.
- Rewards: the rewards MIP in [midnight-improvement-proposals PR 406](https://github.com/midnightntwrk/midnight-improvement-proposals/pull/406), which reads this proposal's snapshot record.

The cNIGHT policy and the `night_staking` and `night_registration` script hashes and the set's initialization UTXO are constants per network. Midnight holds the `night_staking` script hash in runtime storage: the runtime upgrade that activates this proposal writes it, and the runtime MUST NOT have a call that sets it (the section The lock contract). The mainnet values of the cNIGHT policy and the script hashes in the Parameters table are informational and are not enforced by this proposal.

### Notation

- `NIGHT`, `STAR`: 1 NIGHT is 1,000,000 STAR. Every amount in a rule is an integer number of STAR.
- *cNIGHT*: NIGHT on Cardano, the native asset `cnight_policy` / `cnight_name` of the network's configuration.
- *stake credential*: a Cardano stake credential, key or script, with a 28-byte hash: `blake2b_224` of the verification key for a key credential, the script hash for a script credential.
- `uN` is an unsigned N-bit integer.
- *lock*: a UTXO at the `night_staking` script address that holds the cNIGHT it stakes and exactly one token of the `night_staking` policy, with an empty name. Its *owner* is the `Credential` its datum names, `VerificationKey(hash)` or `Script(hash)` as the Aiken standard library defines it: a key authorizes by its hash in `extra_signatories`, a script by a withdrawal from it (rule 5, Owner authorization). Its *return address* is the Cardano `Address` its datum names, to which its cNIGHT goes at an Unlock (rule 4, Burn). `night_staking` is one fixed Plutus V3 script, used as the minting policy and as the spending, withdrawal and publish script; its address has no stake part.
- *staking lock*: a lock that holds cNIGHT. Its cNIGHT counts as stake behind the pool it names (rule 14, Effective lock), and the rewards MIP pays the lock's share at its `reward_address`.
- *address lock*: a lock that holds no cNIGHT. It names the `reward_address` at which the rewards MIP pays the share that its owner, a stake credential, earns by delegating ADA to the pool the lock names, when all of that owner's address locks for the pool name one `reward_address`. The amount comes from the owner's `delegators` row in the snapshot record (rule 23, Snapshot record), not from the lock. The owner authorizes the Lock (rule 5, Owner authorization), so only the holder of that stake credential can name the address. A delegator that moves its ADA to another pool re-points its address lock (rule 3, Output), or its share is held in escrow.
- holder: the party that controls a lock's owner. A holder with a lock is a staker.
- pool: a Cardano stake pool registered for Midnight by a node of the registration set. `pool_id` is the 28-byte `blake2b_224` hash of the verification key of its cold key. `crch` is the pool's cross-chain key, the key under which the runtime identifies a candidate for committee selection, of the scheme the runtime uses for that key; the section The cross-chain key gives the scheme at activation, and the contracts read `crch` and its signature as bytes of any length within the size limit of a node (rule 9, Nodes), so a later scheme needs no new contract. A *registered candidate* is a pool that rule 18, Pools at the snapshot, admits at a snapshot. A registered candidate can be selected for a committee (rule 24, Selection), and the members of a committee produce the blocks.
- cnight(L): for a lock L, the STAR of cNIGHT in its value; the locks that count for a snapshot are those of rule 14, Effective lock.
- *reward address*: a Midnight address that can claim rewards, as the rewards MIP defines the claim; 32 bytes.
- stake snapshot: the per-pool and per-lock cNIGHT stake Midnight fixes for one Cardano epoch (rules 16 to 23, Snapshot points to Snapshot record). Its *snapshot point* and its *registration point* are the two Cardano ledger states that Midnight builds it from (rule 16, Snapshot points).
- *virtual stake*: the weight of a registered candidate in committee selection, in a snapshot. It is a whole number with no unit: each stake credential `D` delegated to the candidate adds `floor(lovelace(D) × ada_weight)`, and each lock `L` that counts and names the candidate adds `floor(cnight(L) × cnight_weight)` (rule 19, Virtual stake).
- A *Cardano epoch* is five days on mainnet, and `E` is a Cardano epoch. A *Midnight epoch* is 300 slots of 6 s today, 30 minutes, so a Cardano epoch of five days is as long as 240 Midnight epochs, and overlaps 240 or 241 of them. A Midnight epoch belongs to the Cardano epoch that holds its first slot. On mainnet a Cardano epoch starts 14 minutes 51 seconds after a Midnight epoch starts, so one Midnight epoch crosses each Cardano epoch boundary, and it belongs to the Cardano epoch that ends there. Midnight selects a committee before its Midnight epoch starts, two Midnight epochs ahead today, so it selects the committees of the first Midnight epochs of Cardano epoch `E` during Cardano epoch `E − 1`. The committee of every Midnight epoch of Cardano epoch `E` is selected from the data of Cardano epoch `E − 2`.
- `ada_weight`: what one lovelace of ADA stake adds to virtual stake; a runtime parameter (rule 25, Stake weights).
- `cnight_weight`: what one STAR of staked cNIGHT adds to virtual stake; a runtime parameter (rule 25, Stake weights).
- `UNBONDING_DELAY`: four Cardano epochs of the network, in milliseconds (20 days on mainnet), the time a lock waits between its unbond and its unlock (rule 4, Burn).
- `P`, `R`: the permissioned and registered seat counts of a committee, the two counts of the D-parameter that `pallet_system_parameters` holds.

### The lock contract

The inline datum of a lock is:

```
DelegationLock {
  owner:          Credential             -- the key or script that authorizes every change (rule 5); never changed
  pool_id:        ByteArray              -- the 28-byte pool_id of the pool the cNIGHT backs (rule 2)
  reward_address: ByteArray              -- the Midnight address that claims the rewards, 32 bytes
  return_address: Address                -- the Cardano address that receives the cNIGHT at an Unlock (rule 4); changed under its own payment credential only (rule 3)
  unbond_at:      Option<Int>            -- the POSIX time of the unbond, in milliseconds; None while the lock stakes (rule 3)
  attributes:     Pairs<ByteArray, Data> -- open map for the lock itself (rule 13)
}
```

A lock holds ADA of at least `lock_deposit_lovelace`, the token, the cNIGHT it stakes, and nothing else, and it MAY hold no cNIGHT. `attributes` is an open map of named values, as `CandidateKeys` is for a registered candidate: the contract does not read or check them, and Midnight defines the names it understands and validates their values (rule 13, Datum validation), so a later need adds entries, not fields. This proposal defines no entry.

**Every transaction.** `night_staking` is one script: its hash is the payment credential of the address, the policy of the token and a stake credential. A transaction is a *Lock*, an *Update*, an *Unbond* or an *Unlock*: the redeemer of its withdrawal names the kind, `StakingAction = Lock | Update | Unbond | Unlock`, and each kind has one shape (rule 7, Withdrawal). The rules of the kind apply once, for the whole transaction, together with the purpose rules.

**Lock**, with no input at the address, one output and a mint of 1:

1. **Mint.** Fail if the mint under the policy is not exactly one token of quantity 1 with the empty name.
2. **Output.** Fail if the output does not carry the token with an inline `DelegationLock` datum, if its address has a stake part, if it carries a reference script, or if the datum or the value breaks any of these:
   - `owner` holds a 28-byte hash and is not `Script(night_staking)`, `pool_id` is 28 bytes and `reward_address` is 32 bytes.
   - The payment credential of `return_address` holds a 28-byte hash and is not `Script(night_staking)`.
   - `unbond_at` is `None`.
   - The value holds nothing but ADA, the token and cNIGHT, and ADA of at least `lock_deposit_lovelace`.
   - The transaction carries, as a reference input, an active `Registration` node of the `night_registration` set whose `pool_id` equals the datum's `pool_id` (rule 9, Nodes); the set's policy is a compile-time parameter of `night_staking`.

**Update** and **Unbond**, with one input and one output at the address and no mint:

3. **Output.** Fail if the input's `unbond_at` is `Some`: an unbonding lock accepts no change and can only be unlocked (rule 4, Burn). Then, by the kind:
   - *Update.* Fail if the output breaks rule 2, Output, where the reference input is required only when `pool_id` changes. The new datum MAY change `pool_id`, `reward_address` and `attributes`, MAY change `return_address` only if the payment credential of the input datum's `return_address` authorizes the transaction, as rule 5, Owner authorization, defines authorization, and MUST NOT change `owner`. Fail if the output's cNIGHT is less than the input's, or if the input holds no cNIGHT and the output holds any: an address lock never becomes a staking lock.
   - *Unbond.* Fail if the output's `unbond_at` is not `Some(t)`, if the transaction's validity interval has no upper bound, or if `t` is not that bound: an unbond records the end of the interval in which Cardano can include the transaction, a time no earlier than its inclusion and no later than the ledger lets a script transaction set that bound. Fail if the output differs from the input in anything but `unbond_at` and its ADA, or if its ADA is less than the input's: the token, the cNIGHT, `owner`, `pool_id`, `reward_address`, `return_address` and `attributes` stay as they are, and the ADA MAY rise, because the longer datum can raise the ledger's minimum for the UTXO.

**Unlock**, with one input at the address, no output there and a mint of −1:

4. **Burn.** Fail if the mint under the policy is not exactly the spent token with quantity −1. A lock that holds no cNIGHT is unlocked at once, whatever its `unbond_at`, and the rest of this rule does not apply to it. For a lock that holds cNIGHT, fail if its `unbond_at` is `None`, or if the transaction's validity interval has no lower bound or a lower bound earlier than `unbond_at + UNBONDING_DELAY`: the lock is unlocked only after its unbond has aged four Cardano epochs, and a lower bound equal to `unbond_at + UNBONDING_DELAY` passes. Fail if the transaction's first output is not at the input datum's `return_address`, the whole address with its stake part, or if that output holds less cNIGHT than the lock or anything but ADA and cNIGHT. The lock's ADA goes where the transaction sends it.

**Every kind**:

5. **Owner authorization.** Fail if the lock's `owner`, the output datum's for a Lock and the input datum's otherwise, does not authorize the transaction: a key credential by its hash in `extra_signatories`, a script credential by a withdrawal from it, as `cnight_generates_dust.check_auth` does.

**Purposes**:

6. **Gate.** In the spending and minting purposes, fail if the transaction has no withdrawal from the stake credential `Script(night_staking)`. Those purposes check nothing else.
7. **Withdrawal.** The withdrawal purpose runs the rules once, whatever amount it withdraws, for the kind that its redeemer names. Fail if more than one input, or more than one output, has `night_staking` as its payment credential, whatever its stake part, if such an input does not carry the token, or if an output with another payment credential carries a token of the policy. Fail if the transaction does not have the shape of its kind, by its inputs and outputs with that payment credential and its mint: a Lock has no input, one output and a mint of 1; an Update and an Unbond have one input, one output and no mint; an Unlock has one input, no output and a mint of −1. Fail if the output of a Lock, an Update or an Unbond with that payment credential is not the transaction's first output. Then apply the rules of the kind.
8. **Certificates.** In the publish purpose, fail if the certificate is not the plain registration of the stake credential `Script(night_staking)`; a combined registration and delegation fails, because the credential must never be delegated. Fail in the vote and propose purposes. Any party may register the credential, once per network, and nobody can delegate or deregister it. Conway's old-style registration certificate registers a credential without running its script, which is harmless here, because any party may register the credential.

Cardano's ledger accepts a withdrawal only from a registered account and only for its whole balance, which is normally zero for a credential that is never delegated (References, Conway ledger; Security Considerations, Reward account). The credential is registered before the first lock transaction (Implementation Plan, step 1). The ledger accepts a transaction that runs a Plutus script only if it can convert the bounds of the validity interval to times, which it cannot do beyond its forecast horizon, on mainnet the first Cardano epoch boundary at or after 36 hours past the tip. The `t` of an Unbond is therefore less than a week ahead of its transaction (rule 3, Output), and no Unbond holds a lock longer than that and `UNBONDING_DELAY`.

`night_staking` MUST NOT be upgradable: its logic and its constants are fixed at compile time, it reads no input that a governance body controls, and only a lock's owner can move its cNIGHT (rule 5, Owner authorization). Its script hash is a per-network value in Midnight's runtime storage: the runtime upgrade that activates this proposal writes it, and the runtime MUST NOT have a call that sets it. The contract reads nothing inside `attributes`. It checks that `pool_id` names a registered pool only by the reference input of rule 2, Output, at the Lock and at a change of `pool_id`; Midnight checks it again at every snapshot under rule 18, Pools at the snapshot, and rule 19, Virtual stake, because a pool can deactivate or retire after the lock was made.

### The pool registration

A pool is a Cardano stake pool registered for Midnight by a node of the *registration set*, a UTXO at the `night_registration` script. The set is a sorted linked list in the Aiken design pattern, with two links per node: one by `crch` over every node, and one by `pool_id` over the active nodes, so one `crch` registers once and one pool is active once. Every node carries one token of the script's policy, with an empty name, which proves that the script checked it, and everything Midnight reads is in the datum:

```
Node = Tail         { prev_crch: ByteArray, prev_pool: ByteArray }   -- always the last node of both lists; its links name the node before it in each list
     | Reserved     { crch: ByteArray, prev_crch: ByteArray }   -- a permissioned candidate's crch; created at initialization only; Midnight does not read it
     | Registration {                                        -- once inactive: active False, crch and prev_crch kept, owner VerificationKey(#""), fixed_cost 0, all else empty (rule 10)
         active:         Bool                         -- the state Midnight reads (rule 20); False once deactivated, for good (rule 10)
         crch:           ByteArray                    -- the cross-chain key; one node per crch, for good
         prev_crch:      ByteArray                    -- the crch of the node before this one; #"" on the first node
         pool_id:        ByteArray                    -- the 28-byte pool id, the hash of the pool's cold key; one active node per pool
         prev_pool:      ByteArray                    -- the pool_id of the active node before this one; #"" on the first node and on an inactive node
         owner:          Credential                   -- the key or script that authorizes an Update; changed under the cold key only (rule 10)
         crch_signature: ByteArray                    -- by crch, set at the Create, unchanged while active (rule 21)
         keys:           Pairs<ByteArray, ByteArray>  -- the session keys by 4-byte id, as the runtime names them
         signatures:     Pairs<ByteArray, ByteArray>  -- one per key in keys, by the same id (rule 21)
         reward_address: ByteArray                    -- the Midnight address that claims the pool's rewards, 32 bytes
         fixed_cost:     Int                          -- STAR per Cardano epoch, taken before the margin
         attributes:     Pairs<ByteArray, Data>       -- open map for the registration (rule 13)
       }
```

Each link names the node before its own, the node with the next smaller key. The first node of a list links to `#""`, the smallest key. The `crch` list orders its keys by length and then by bytes, and the pool list orders its keys by bytes. The `Tail` is always the last node of both lists: its links name the node before it in each list, and hold `#""` while that list is empty.

| Map | Entry key | Entry value | Meaning |
| --- | --- | --- | --- |
| `keys` | the 4-byte id of a key | the key's bytes | A session key, under the id the runtime gives that key type; the runtime decides which ids it requires |
| `signatures` | the id of a key in `keys` | the length the key's scheme fixes | One signature entry per key in `keys`, named by the id of that key, over the message bytes the runtime defines (rule 21, Signature). Cardano does not check them; Midnight does |
| `attributes` | any | any | Open map for the registration itself; the contracts leave it unchecked, and this proposal defines no entry (rule 13, Datum validation) |

`margin` and `fixed_cost` are the pool's reward terms. The margin and the owners stay in the pool's Cardano certificate, as on Cardano, and Midnight reads them there at the snapshot point and carries them in the record (rule 18, Pools at the snapshot, and rule 23, Snapshot record). The fixed cost is the one term Midnight must carry, because Cardano's fixed cost is in ADA and Midnight pays in NIGHT. This proposal fixes their source and encoding and gives them no meaning; the rewards MIP does.

A pool changes its keys, its signatures and its terms under its owner, a hot key or a script, and its owner and its node's state under its cold key, which signs the Create and MAY sign any change (rule 10, Changes). A node is never removed, and an inactive node never goes active again, so a `crch` is taken for good: a pool that needs a new `crch` deactivates its node in one transaction and creates another, with new session keys, in the next. An inactive node keeps only its `crch` and its link, so it holds the least ADA.

9. **Nodes.** `night_registration` is one script, parameterized by its initialization UTXO. Every node is a UTXO at its address that holds ADA, one token of its policy with an empty name and an inline `Node` datum, and nothing else. Fail if a spent input with `night_registration` as its payment credential, whatever its stake part, does not carry that token. Fail if a node output's address has a stake part: every node then sits at one address, and nobody earns staking rewards on the ADA of a node. Fail if a node output carries a reference script. Nodes form two sorted linked lists in the Aiken design pattern, by `crch` over every node and by `pool_id` over the active `Registration` nodes, and a transaction that breaks either list fails. Fail if an active `Registration` node's `pool_id` or the hash in its `owner` is not 28 bytes, its `reward_address` is not 32 bytes, or its `fixed_cost` is below 0 or above 2^128 − 1. Fail if the datum of a node output, as `serialise_data` encodes it with `prev_crch` and `prev_pool` set to `#""`, is longer than `NODE_DATUM_MAX` bytes: the limit leaves the two links out, so a change of a link never makes a node fail it. Within that limit, `crch` and `crch_signature` are byte strings of any length to the script: the `crch` list orders them above `#""`, which keeps a `crch` from being empty, and a node whose `crch` is not a key of the runtime's scheme has no valid `crch_signature`, so Midnight ignores it (rule 20, Registration validity). The initialization transaction spends the initialization UTXO and creates the `Tail` and the `Reserved` nodes, and nothing else creates a `Tail` or a `Reserved` node. Fail if its first outputs are not, in this order, the `Reserved` nodes in ascending `crch` order and then the `Tail`. The script has that one parameter and cannot know the permissioned candidates, so it checks only the order and the shape of the nodes the initialization creates, and whoever builds that transaction, the contract tooling that reads the permissioned candidates, is responsible for one `Reserved` node per permissioned candidate. No node is ever removed.
10. **Changes.** The rules of the set run once, in the withdrawal from the stake credential `Script(night_registration)`, whatever amount it withdraws, for the action that its redeemer names: `RegistrationAction = Init | CreateTwoAnchors | CreateOneAnchor | Update | Deactivate`. The spending and minting purposes fail without that withdrawal and check nothing else, and the publish, vote and propose purposes do as rule 8, Certificates, says for `night_staking`. `Init` is the initialization of rule 9, Nodes; under each other action, a transaction does one Create, one Update or one Deactivate, on one node; the `Tail`, a `Reserved` node and an anchor change only as the lists require. Fail if an output after the node and the anchors of the action, or after the nodes of the initialization, has `night_registration` as its payment credential, whatever its stake part, or carries a token of the policy. Fail if the mint under the policy is not exactly one token in a Create, and fail if an Update or a Deactivate mints or burns a token of the policy. Fail if a node that the transaction spends, other than the node that a Deactivate empties, comes back with less ADA; the ADA MAY rise. A Create and a Deactivate spend another pool's node as an anchor, and so take no ADA from it. No rule depends on the order of the inputs, which the ledger sorts.
    - *Create.* A Create inserts one `Registration` node into both lists, with `active` True. It spends the node after the new one in the `crch` list, the *crch anchor*, and the node after it in the pool list, the *pool anchor*; the `Tail` is the anchor of a new last node, and one UTXO MAY be both anchors, so a Create spends one node under `CreateOneAnchor` or two under `CreateTwoAnchors`. Fail if, in either list, the new node's key is not above the anchor's old link, or is not below the anchor's key when the anchor is not the `Tail`. Fail if the transaction's first outputs are not, in this order, the new node with the old links of its anchors, the crch anchor with `prev_crch` now the new node's `crch`, and the pool anchor with `prev_pool` now the new node's `pool_id`; when one UTXO is both anchors, the second output carries both changes and there is no third. Fail unless the pool's cold key, whose hash is `pool_id`, signs the transaction and the transaction carries a stake delegation certificate to `pool_id`, a plain delegation from a stake credential the pool chooses and has registered, or a combined registration and delegation of one it has not, which the ledger accepts only for a registered pool and only with that credential's witness; rule 18, Pools at the snapshot, checks the registration again at each snapshot.
    - *Update.* An Update MAY change `keys`, `signatures`, `reward_address`, `fixed_cost` and `attributes` under the `owner` or the cold key, and `owner` under the cold key only, and MUST NOT change `crch`, `crch_signature` or `pool_id`; the `owner` authorizes as a lock's does, a key credential by its hash in `extra_signatories` and a script credential by a withdrawal from it (rule 5, Owner authorization). Fail if the updated node is not the transaction's first output.
    - *Deactivate.* A Deactivate, under the cold key only, unlinks the node from the pool list, for good. It spends the node and the node after it in the pool list, the pool anchor, whose `prev_pool` is the node's `pool_id`. Fail if the transaction's first outputs are not, in this order, the deactivated node and the pool anchor with `prev_pool` now the deactivated node's old `prev_pool`. The deactivated node keeps `crch` and `prev_crch` and holds `active` False, `pool_id`, `prev_pool`, `crch_signature` and `reward_address` `#""`, `owner` `VerificationKey(#"")`, `keys`, `signatures` and `attributes` empty and `fixed_cost` 0; an inactive node changes only as the `crch` list requires, and nothing links it back. A pool whose node is inactive creates another, with a new `crch`; it SHOULD rotate its session keys at the same time, which no script enforces.

### The cross-chain key

`crch` identifies a candidate to Midnight's committee selection and is the key the registration set keeps unique. At activation it is an ECDSA public key on secp256k1, 33 bytes in compressed form, which is the key type the runtime uses for the cross-chain key today, and `crch_signature` is its 64-byte signature without a recovery byte. The contracts use no property of the scheme: the script sorts by the length and the bytes of `crch` and keeps one node per key (rule 9, Nodes), and Midnight alone verifies `crch_signature` (rule 21, Signature). A later scheme, with other lengths, registers in the same set.

### What Midnight reads

11. **Reading.** Midnight reads a lock event or a pool registration event only from a Cardano block that is stable under the existing cNIGHT observation rule: a block no later than the Cardano block that a Midnight block names as its reference. The author of a Midnight block names a reference at least `k + block_stability_margin` blocks below its own Cardano tip, about 12 hours, and a node accepts a Midnight block only if its reference is at least `k` blocks below that node's tip, so the reference, and not the tip of any one node, decides what a Midnight block reads. It reads every Lock, Update, Unbond and Unlock transaction and every state of a registration node (rule 12, Transaction filter, and rule 13, Datum validation); when it does so, and on which path, is left to the implementation, which is the candidate data source for registrations and, for locks, `pallet_cnight_observation`, under a new namespace keyed by the `night_staking` script hash, with a read position of its own (rule 27, Bounded units).
12. **Transaction filter.** Midnight reads a lock transaction only if the ledger applied it and it carries a withdrawal from the stake credential `Script(night_staking)`, and by rule 6, Gate, and rule 7, Withdrawal, such a transaction holds at most one lock event. An output at the address from any other transaction carries no token, is not a lock, and MUST NOT be read. Midnight reads a registration transaction only if the ledger applied it and it carries a withdrawal from the stake credential `Script(night_registration)`, and it reads the mint and the first output of that transaction and nothing else. A transaction that mints one token of the set's policy is a Create, and its first output is the new node; a transaction that mints none is an Update or a Deactivate, and its first output is the node that it changes (rule 10, Changes). That output is the node's state from its block. The outputs after it are anchors, which the transaction writes again with a new link and the same registration, so a node that a later transaction spends as an anchor keeps the state that Midnight read last. The first output of the initialization is not a `Registration` node, so the initialization yields no registration (rule 9, Nodes). An output at the address from any other transaction carries no token, is not a node, and MUST NOT be read.
13. **Datum validation.** Midnight MUST accept a lock only from the configured script hash, and MUST reject a datum that fails the datum checks of rule 2, Output, except that `unbond_at` MAY be `Some` as rule 3, Output, allows, however it reached the chain; it does not re-check the reference input of rule 2, Output, which only the contract enforces. It reads `attributes` by name: it MUST validate every entry whose name it defines and MUST ignore a name it does not define, and this proposal defines none. It reads a registration's `keys`, `signatures` and `attributes` maps the same way, and the names it defines are in the table of the section The pool registration.
14. **Effective lock.** A lock counts for a snapshot if, at the snapshot point, it is unspent, its `unbond_at` is `None` and the set holds an active node for its `pool_id`. An unbonding lock counts for nothing from the first snapshot point after its unbond, and a spent lock counts for nothing. An owner may hold several locks, each naming one pool, and every one of them counts; two locks of one owner that name the same pool both count, each with its own cNIGHT and reward address.
15. **DUST generation.** A lock generates no DUST. When Midnight computes a credential's DUST generation it MUST exclude every cNIGHT UTXO whose payment credential is the `night_staking` script hash, whatever the stake credential of its address, and a lock's cNIGHT counts as stake instead (rule 19, Virtual stake). A holder's other cNIGHT generates DUST under its `cnight_generates_dust` registration as today, and an unbonding lock generates no DUST until it is unlocked.
16. **Snapshot points.** The stake snapshot for Cardano epoch `E` is built from two Cardano ledger states. The *snapshot point* is the state after the last block of Cardano epoch `E − 4` and before the first block of Cardano epoch `E − 3`. That is the boundary at which Cardano took the stake distribution that Ariadne reads for Cardano epoch `E`, the `epoch_stake` of Cardano epoch `E − 2` (`DATA_MC_EPOCH_OFFSET = 2`), and it precedes the nonce of Cardano epoch `E − 2` that seeds the committees of the Midnight epochs of Cardano epoch `E`. Midnight MUST read in that state the locks, Cardano's pool state, and the `fixed_cost` and the `reward_address` of each pool that holds an active node there. It MUST NOT read them at the last block of Cardano epoch `E − 2`. The *registration point* is the state after the last block of Cardano epoch `E − 2`, where Ariadne reads ADA candidate registrations. Midnight MUST read there which pools hold an active and valid registration node, and the `crch` and the keys of each. A pool that holds no active node at the snapshot point takes its `fixed_cost` and its `reward_address` from the Create of its node, as rule 18, Pools at the snapshot, says.
17. **Snapshot finality.** The stake of snapshot `E` is fixed once the last block of Cardano epoch `E − 4` is stable under rule 11, Reading, about 12 hours into Cardano epoch `E − 3`. Snapshot `E` is fixed once the last block of Cardano epoch `E − 2` is stable, about 12 hours into Cardano epoch `E − 1`, and no later Cardano block changes it. Midnight MUST adopt snapshot `E` before it selects the committee of the first Midnight epoch of Cardano epoch `E`, which leaves most of one Cardano epoch between the two; by which inherent the record enters consensus, and in what form, is Open Question 4. A node that has not yet read that block cannot author or verify a committee inherent for a Midnight epoch of Cardano epoch `E` until it has.
18. **Pools at the snapshot.** A pool is a registered candidate of snapshot `E` if the set holds an active `Registration` node for its `pool_id` at the registration point and that node is valid there (rule 20, Registration validity), and Cardano holds the pool as registered at the snapshot point. Its `crch` and its keys are those of that node at the registration point, so a new registration, a key change and a deactivation each count after one to two Cardano epochs. Its `fixed_cost` and its `reward_address` are those that the pool's active node held at the snapshot point; a pool that had no active node there takes those of the Create of its node, and no lock counts for it in that snapshot (rule 14, Effective lock). A retirement certificate takes effect at the start of the Cardano epoch it names, so a pool that retires at the start of Cardano epoch `E − 3` is not registered at the snapshot point, and a pool whose certificate names a later Cardano epoch is: it is a registered candidate of snapshot `E` and keeps its seats and its reward for Cardano epoch `E` when it retires. Its margin and its owners are those of its Cardano certificate at the snapshot point, and the record of rule 23, Snapshot record, carries them. Whether a pool must hold a minimum pledge, and whether a cap applies to the cNIGHT behind it, is Open Question 1, and until that is decided no minimum and no cap applies.
19. **Virtual stake.** For each registered candidate `O` of a snapshot, `virtual_stake(O) = Σ floor(lovelace(D) × ada_weight) + Σ floor(cnight(L) × cnight_weight)`. The first sum is over every stake credential `D` delegated to `O` in the stake distribution Ariadne reads for the Cardano epoch, where `lovelace(D)` is its stake there; these amounts sum to `ada(O)`, the pool's stake in that distribution, 0 when it has no entry for the pool. The second sum is over every lock `L` that counts and names `O` (rule 14, Effective lock). `ada_weight` and `cnight_weight` are the values the snapshot's record carries (rule 25, Stake weights). Virtual stake is a weight and has no unit: a lovelace of ADA stake counts `ada_weight`, and a STAR of staked cNIGHT counts `cnight_weight`. Each such credential and each such lock enters the reward split with its own term, so the terms of a pool sum to its virtual stake. cNIGHT behind a pool that is not a registered candidate of the snapshot counts for nothing in that snapshot.
20. **Registration validity.** Midnight accepts a `Registration` node only if its `active` is True, its `keys` map holds the keys the runtime requires and repeats no id, its `signatures` map repeats no id and holds one entry for every key in `keys`, and its `crch_signature` and every entry of `signatures` are valid under rule 21, Signature; the token proves that the script checked the rest (rule 9, Nodes). Validity is a property of each state of the node: Midnight ignores an invalid state as it ignores an inactive one, so an update that breaks a signature takes the pool out of the next snapshot, and an update that makes the node valid again brings it back. An invalid node keeps its links, so no other node can go active for that pool until its owner corrects it or its cold key deactivates it (rule 10, Changes).
21. **Signature.** `crch_signature` is a signature by `crch`, of the length its scheme fixes, over message bytes the runtime defines from fields an active node never changes, which MUST include the node's `pool_id`, its `crch` and a value that names the Midnight network. It is set at the Create and unchanged while the node is active (rule 10, Changes), so the `crch` private key signs once, and its signature proves nothing for another pool or another network. A `signatures` entry is named by the 4-byte id of a key in `keys` and holds a signature by that key, of the length its scheme fixes, over `b"POP_" || SCALE(AccountId32(crch))`, where `AccountId32(crch)` is the 32-byte account id that the runtime derives from this node's `crch`. That is the statement `pallet_session` signs for the owner of a key, so a pool makes the signatures with `generate_session_keys` for that owner, and each one binds its key to this node's `crch`. The message holds no key id and no network: `crch_signature` binds `crch` to the pool and the network, so keys and signatures that are copied to another network fail there. Midnight builds the message with the `crch` of the node that it reads, so a key and its signature that are copied into another pool's node fail there. Each key has its own signature: a pool that replaces one key replaces that key's signature, and the other signatures stay as they are; a key that a pool lists under two ids has one signature, in both entries. The bytes that `crch` signs are Open Question 3. Midnight verifies each signature as the runtime verifies that key type, so the message, the hashing and the schemes are the runtime's, and this proposal names no key beyond `crch`. Valid signatures prove possession of `crch` and of every key in `keys`. Cardano does no validation of them, so Midnight alone handles a missing or invalid signature, and a node whose `crch` its author does not hold is invalid (rule 22, Uniqueness).
22. **Uniqueness.** The set holds at most one node per `crch` and at most one active node per `pool_id` (rule 9, Nodes). If two or more registrations claim the same `crch`, only the one whose claim came earliest in Cardano order, by block, then transaction, then output, is valid, because the later Create fails on Cardano, and a `crch` is never freed. Midnight keeps no key history, and a session key is not unique: a copied one fails rule 21, Signature, without its private key.
23. **Snapshot record.** Midnight fixes one record per Cardano epoch, `NightStakeSnapshotV1` below, and the runtime MAY hold its rows in any form from which it returns the record. The record carries the `ada_weight` and the `cnight_weight` that rule 25, Stake weights, fixes for the snapshot, which rule 19, Virtual stake, and the rewards MIP use for the Cardano epoch. `pools` lists every registered candidate of the snapshot, with `cnight`, the sum of `cnight(L)` over the locks that count and name it, 0 included, and the `fixed_cost` and `reward_address` that rule 18, Pools at the snapshot, gives it, and the `margin` and `owners` of its Cardano certificate at the snapshot point. `locks` lists every lock that counts and names a registered candidate of the snapshot, `cnight` 0 included, each with its owner, as a kind byte, 0 for a key and 1 for a script, and the 28-byte hash, and the `reward_address` its datum names at the snapshot point. `delegators` lists every stake credential delegated to a registered candidate in the stake distribution Ariadne reads for the Cardano epoch, an owner's credential that delegates to its pool included, each as a kind byte and the 28-byte hash, as a lock's owner is, with its `lovelace`, and the rows of a pool sum to `ada(O)` (rule 19, Virtual stake). The rewards MIP accrues the entitlement of each Cardano epoch from the record alone. `snapshot_id` is a 32-byte hash of the record that the runtime computes, the NIGHT snapshot identifier that the rewards MIP expects. Midnight MUST expose the record and `snapshot_id` through a runtime API, in pages bounded under rule 27, Bounded units; the runtime MUST keep each record at least until every mechanism that consumes it has settled the Cardano epoch, as the rewards MIP defines settlement, and the indexer MUST keep every past record.

```
NightStakeSnapshotV1 {
  cardano_epoch: u32,
  ada_weight: (u64, u64),
  cnight_weight: (u64, u64),
  pools: Vec<{ pool_id: [u8; 28], cnight: u128, fixed_cost: u128, reward_address: [u8; 32],
               margin: (u64, u64), owners: Vec<[u8; 28]> }>,
  locks: Vec<{ owner: (u8, [u8; 28]), pool_id: [u8; 28], utxo: ([u8; 32], u16), cnight: u128,
               reward_address: [u8; 32] }>,
  delegators: Vec<{ stake_credential: (u8, [u8; 28]), pool_id: [u8; 28], lovelace: u64 }>,
}
```

### Committee selection

24. **Selection.** Ariadne selects the committees of the Midnight epochs of Cardano epoch `E` with `select_authorities`: `P` seats from permissioned candidates at weight 1 and `R` seats from registered candidates with `weighted_with_guaranteed_assignment`. The registered candidates of Cardano epoch `E` are those of snapshot `E` (rule 18, Pools at the snapshot), and each enters with `virtual_stake(O)` from that snapshot in place of its ADA stake alone. The candidate filter that rejects a pool whose ADA stake is zero or unknown rejects instead a pool whose virtual stake is 0, so a registered candidate with no ADA delegated and cNIGHT behind it can be selected. Each registered seat of a committee carries the `pool_id` of its registered candidate, so that the rewards MIP attributes a block to its pool. If no registered candidate enters the selection, the permissioned candidates take the `R` seats too. If no permissioned candidate enters it and `P` is above 0, the selection fails. If selection yields no committee for a Midnight epoch, or an empty one, the committee of the Midnight epoch before it serves that epoch too, as it does today.
25. **Stake weights.** `ada_weight` and `cnight_weight` are runtime parameters of `pallet_system_parameters`, each a rational of two `u64`, the numerator and then the denominator. `ada_weight` gives the weight of one lovelace of ADA stake in virtual stake, and `cnight_weight` the weight of one STAR of staked cNIGHT. Each denominator MUST be above 0. A weight MAY be 0, and its stake then adds nothing to virtual stake. Each parameter is set by the governance origin as the D-parameter override is set today. The values of snapshot `E` are those in runtime storage at the start of the first Midnight block whose Cardano reference (rule 11, Reading) is the last block of Cardano epoch `E − 4` or a later block, the block from which the stake of snapshot `E` is fixed (rule 17, Snapshot finality). They apply to the committees of the Midnight epochs of Cardano epoch `E` and to the rewards of Cardano epoch `E`, and the record carries them (rule 23, Snapshot record); a later change counts from the next snapshot, so every input to a Cardano epoch is fixed at its snapshot.
26. **Determinism.** Every node derives the snapshot and the committee from the same stable Cardano state and the same runtime storage. Fail if a block's committee inherent does not match the committee the node computes from the snapshot, the D-parameter and the snapshot's `ada_weight` and `cnight_weight`.

### Bounds

27. **Bounded units.** Midnight MUST read lock events and registration states from Cardano in units whose size is bounded by a runtime constant, in Cardano order, carrying the remainder forward to the next Midnight block, with a Cardano read position and a bound of their own, apart from those of DUST observation, so that a flood of locks delays its own reading and nothing else, and a flood of cNIGHT transfers delays no snapshot. Midnight builds snapshot `E` only when it has read every lock event up to the snapshot point and every registration state up to the registration point (rule 16, Snapshot points), so the snapshot is the Cardano state at those points however long the reads take; whether a snapshot is instead taken at a fixed time, from the state read so far, is Open Question 5. The runtime API of rule 23, Snapshot record, MUST return the record in pages bounded the same way. The bounds are implementation constants, to be listed in the Parameters table when set, and they MUST let Midnight read every lock event up to a snapshot point and every registration state up to a registration point before rule 17, Snapshot finality, needs the snapshot, at the highest rate at which Cardano can include them and with no more than half of each unit in use; the evidence for activation MUST show the calculation.

### Parameters

| Parameter | Value | Set in | Note |
| --- | --- | --- | --- |
| `lock_deposit_lovelace` | 2,000,000 | `night_staking`, compile time | The least ADA a lock holds, Cardano's stake key deposit; a lock MAY hold more, and holds more when the ledger's minimum for the UTXO is higher; returned on unlock |
| `UNBONDING_DELAY` | 4 Cardano epochs of the network, in ms (20 days on mainnet) | `night_staking`, compile time, per network | Rule 4, Burn, checks it against the transaction's validity interval |
| `NODE_DATUM_MAX` | 4,500 bytes | `night_registration`, compile time | The most the datum of a node holds without its two links (rule 9, Nodes); a Create writes three nodes into one Cardano transaction of at most 16,384 bytes |
| `night_registration` policy | per network | `night_staking`, compile time | The reference input of rule 2, Output, names the set by its policy, so the set is deployed before the lock script is built (Implementation Plan, step 1) |
| `ada_weight` | 1 at activation, placeholder (Open Question 6) | `pallet_system_parameters`, by governance | Weight of one lovelace of ADA stake in virtual stake; a change counts from the next snapshot |
| `cnight_weight` | 1 at activation, placeholder (Open Question 6) | `pallet_system_parameters`, by governance | Weight of one STAR of staked cNIGHT in virtual stake; a change counts from the next snapshot |
| Snapshot point | The start of Cardano epoch E − 3, the ADA snapshot of Cardano epoch E − 2 | midnight-node, `DATA_MC_EPOCH_OFFSET` | Not changed by this proposal |
| Registration point | The last block of Cardano epoch E − 2 | midnight-node, candidate data source | Not changed by this proposal |
| Stability depth | `k + block_stability_margin`, 2160 + 30 blocks, for the reference an author names; `k` for the reference a node accepts | existing node configuration | About 12 hours (rule 11, Reading) |
| `night_staking` script hash | per network | Midnight storage, by runtime upgrade | Fixed; informational on Cardano |
| `night_registration` script hash | per network | Midnight storage, by runtime upgrade | Fixed; informational on Cardano |
| Registration set initialization UTXO | per network | `night_registration`, compile time | Parameter of the script; its initialization transaction creates the `Tail` and the `Reserved` nodes (rule 9, Nodes) |
| `night_staking` stake credential | registered once | Cardano, before activation | Any party may register it; the script allows registration only (rule 8, Certificates) |
| cNIGHT policy | `0691b2fecca1ac4f53cb6dfb00b7013e561d1f34403b957cbb5af1fa` / `NIGHT` on mainnet | network configuration | Informational |
| Minimum pledge, saturation | undecided | to be decided | Open Question 1 |

### Order of the flow

```mermaid
flowchart TB
    subgraph C1[Cardano]
        P["1. The pool registers for Midnight<br/>a node of the registration set: crch, pool id, owner,<br/>session keys and signatures, reward address, fixed cost"]
        L["2. The holder locks cNIGHT<br/>one pool per lock at night_staking: owner, pool_id, reward address, return address<br/>locked cNIGHT generates no DUST"]
    end
    subgraph M[Midnight]
        O["3. Read after about 12 hours<br/>stable Cardano blocks only: locks, registrations, Cardano pool state"]
        S["4. Snapshot E: stake and reward terms at the start of Cardano epoch E − 3,<br/>registrations and keys at the last block of Cardano epoch E − 2<br/>virtual stake = Σ per delegator floor(ada_weight × lovelace) + Σ per lock floor(cnight_weight × cNIGHT in STAR)"]
        A["5. Ariadne fills the R seats of each Midnight epoch of Cardano epoch E by virtual stake<br/>P seats and the D-parameter unchanged; rewards follow under the rewards MIP"]
    end
    subgraph C2[Cardano]
        U["Later: unbond, then unlock<br/>stops counting at the next snapshot; unlock after 4 Cardano epochs"]
    end
    P --> O
    L --> O
    O --> S --> A --> U
    U -. read again .-> O
```

The drawing is not normative.

Rules 9 and 10 (the pool registration) govern step 1, rules 1 to 8 (the lock contract) govern step 2, the unbond and the unlock, rules 11 to 23 and 27 (what Midnight reads, and its bounds) govern steps 3 and 4, and rules 24 to 26 (committee selection) govern step 5.

### Examples

A staking lock that backs pool `O` with cNIGHT:

```
DelegationLock {
  owner:          VerificationKey(<28 bytes>),      -- or Script(<28 bytes>)
  pool_id:        <28-byte pool_id of O>,
  reward_address: <32-byte Midnight address>,
  return_address: <Cardano address of the holder>,
  unbond_at:      None,
  attributes:     [],
}
```

An address lock, with which a stake credential that delegates ADA to pool `O` names where its share is paid. It holds no cNIGHT and at least `lock_deposit_lovelace`, and its owner can unlock it at once (rule 4, Burn):

```
DelegationLock {
  owner:          VerificationKey(<28-byte hash of the delegator's stake key>),  -- the stake credential that delegates to O; or Script(<28 bytes>)
  pool_id:        <28-byte pool_id of O>,
  reward_address: <32-byte Midnight address>,       -- where the ADA share is paid
  return_address: <Cardano address of the holder>,  -- required, and not used: the lock holds no cNIGHT
  unbond_at:      None,
  attributes:     [],
}
```

The delegator earns on its ADA through its Cardano delegation, a `delegators` row of the snapshot record (rule 23, Snapshot record), and not through the lock; the lock directs the payment from the first snapshot in which it counts (rule 14, Effective lock). In a snapshot in which the delegator has no address lock that counts for `O`, for example after it unlocks, or has several address locks for `O` that name different reward addresses, the rewards MIP holds the share in escrow and pays it out later, once its address locks name one address. A pool owner's own delegation is the pool's pledge and is not paid as a delegator's.

A pool's `Registration` node, with a fixed cost of 340 NIGHT per Cardano epoch, its `crch_signature` and one signature per key the runtime requires:

```
Registration {
  active:         True,
  crch:           <33 bytes at activation>,
  prev_crch:      <33 bytes at activation>,
  pool_id:        <28 bytes>,                                   -- the hash of the cold key that signed the Create
  prev_pool:      <28 bytes>,
  owner:          VerificationKey(<28 bytes>),                  -- or Script(<28 bytes>)
  crch_signature: <64 bytes at activation>,                     -- by crch, unchanged while active
  keys:           [ (<key id>, <key bytes>), ... ],             -- one entry per key the runtime requires
  signatures:     [ (<key id>, <signature>), ... ],
  reward_address: <32 bytes>,
  fixed_cost:     340_000_000,
  attributes:     [],
}
```

Virtual stake: with `ada_weight = 1` and `cnight_weight = 1`, a pool with 2,000,000 ADA delegated (2,000,000,000,000 lovelace) and 500,000 NIGHT locked behind it (500,000,000,000 STAR) enters selection with a virtual stake of 2,500,000,000,000, and a pool with no ADA delegated and 500,000 NIGHT behind it enters with 500,000,000,000. With `ada_weight = 0` the first pool enters with 500,000,000,000 too. The rounding down is per delegator and per lock: with `cnight_weight = 1/2`, two locks of 3 STAR behind one pool each add `floor(3 × 1/2) = 1`, so 2 together, where one lock of 6 STAR would add 3.

## Rationale

### Why does the stake stay on Cardano?

The NIGHT that can stake is on Cardano, and Midnight already attributes every cNIGHT UTXO to the stake credential of its address, where it has one, for DUST generation. A lock at one script address adds one datum and one exclusion to a path that exists. It adds no object to the Midnight ledger, so it needs no hard fork, and it needs no bridge transfer before a holder can take part. It does not rule out staking NIGHT held on Midnight: a later proposal can add that as another source of stake, and nothing here prevents it.

### Why does locked cNIGHT generate no DUST?

DUST generation has its own registration, `cnight_generates_dust`, and its own node path. The FinDaS reward design gives a unit of NIGHT one job: a holder chooses, for each unit, between staking it and generating DUST with it, and a lock is where that choice is made. Midnight attributes a cNIGHT UTXO to the stake credential of its address, whatever the payment credential, and a lock's address has no stake part (rule 2, Output), so Midnight attributes a lock to no holder. Rule 15, DUST generation, states the exclusion by the payment credential, so it holds for all cNIGHT at the staking script, and the holder's `cnight_generates_dust` registration covers its unlocked cNIGHT as today. Counting a unit for both would pay it twice, and a split by weight would need weights, a DUST key and a second feed into the ledger.

### Why one pool per lock?

Cardano allows one pool per stake credential, and stakers know that model. One pool per lock keeps each lock's cNIGHT a plain term of one pool's virtual stake and the snapshot record one row per lock, and a holder who wants to back two pools holds two locks from the same credential, which costs one lock deposit each and nothing else.

### Why does the owner authorize every change?

A separate editing key was considered, so that a cold stake key or a hardware wallet would sign only once, at creation. Cardano asks the stake key to sign every delegation change and wallets handle that, and a script owner authorizes by its withdrawal, so a second key would add a field, a rule and a compromised-key case for nothing. A holder who wants more than one key behind a lock names a script as its owner. The return address is not such a key: it authorizes nothing but its own change, and it bounds what a stolen owner key can take (Security Considerations, A compromised lock owner).

### Why no linked list for locks?

The spike kept deposit UTXOs in a sorted list so that one account per credential held by construction and a batcher could walk them, but there is no batcher here. An owner may hold several locks, each naming one pool, so there is nothing to make unique: only the owner can create a lock that names it (rule 5, Owner authorization), a second lock for the same pool is the holder's own and counts on its own (rule 14, Effective lock), and Midnight resolves nothing. The list cost most of the spike's contract code and tests, and the registration set reuses it where uniqueness is the point (rule 9, Nodes).

### Why is the owner a Credential in the datum?

A 28-byte hash does not say whether the credential is a key or a script. The contract needs the kind to choose between a signature and a withdrawal, and Midnight needs it to build the credential to which it attributes the lock, so `owner` is a `Credential`, the ledger's own type, and carries both. It sits in the datum beside the other fields Midnight reads, and the token's name is empty, as a node's is: the token proves that the script checked the datum, and the datum says whose the lock is.

### Why a return address?

A lock holds the funds, where a Cardano stake key only points them, so a stolen owner key could otherwise take the cNIGHT after the delay. The datum names the Cardano address to which an Unlock sends the cNIGHT (rule 4, Burn), and that address changes only under its own payment credential (rule 3, Output), so an owner key alone can unbond a lock but not redirect what comes out of it. It is one datum field and one output check, and it reuses the split the registration node already has between the hot owner that edits and the cold key that owns. A holder who keeps the two credentials together gives up nothing, and one who keeps them apart gets a delay instead of a theft window.

### Why one UTXO where the spike had two?

The spike's deposit UTXO held ADA for batcher fees and received NIGHT paid on Cardano. Rewards are now paid on Midnight by the rewards MIP, so nothing is paid into Cardano and nothing needs an ADA float, and the lock, the user zone of the spike with the cNIGHT inside it, is all that remains.

### Why a fixed contract whose hash has no setter?

Midnight's DUST mapping address is runtime storage that a governance motion can replace at once, and if locks inherited that setter, one motion could point every holder's cNIGHT at a different contract; an upgradable lock script would likewise let a captured set of authorities take the locked cNIGHT. A hash that the runtime upgrade writes and that no call of the runtime sets changes only by a root action of both governance bodies, a runtime upgrade, which carries review, or a direct write to storage, at the cost that a defect in the contract is fixed by a new contract and a migration, not by an edit.

### Why one lock event per transaction?

One Cardano transaction can create and consume many UTXOs at the address. A node that treats each one as an event does unbounded work for one hostile transaction, on every node, for the price of one fee. Honest use never needs more than one event per transaction, so rule 7, Withdrawal, caps the inputs and outputs at the address at one each. It also keeps the token at the address until it is burned, which stops a token from being minted, parked elsewhere and re-deposited in bulk. Midnight's work per transaction read is then bounded by the transaction size, a bound the pallet's engineers asked for. The registration set holds the same bound by construction: a Create spends one or two anchor nodes and makes one node, a Deactivate spends the node and its anchor in the pool list, and an Update spends one node (rule 10, Changes).

### Why a withdrawal as the gate?

A withdrawal from a script stake credential runs its script once per transaction with the whole transaction in view. Putting every rule there gives one place for the rules, whatever a transaction spends or mints, and the spending and minting purposes only look for the withdrawal. It also gives Midnight its filter: a transaction can touch a lock only if it withdraws from one known stake credential, a field Midnight reads directly, so it never scans the address. The ledger requires a withdrawal to equal the account's balance, so a withdrawal of zero from a registered credential is valid, and rule 8, Certificates, keeps the credential from ever being delegated. The registration set is gated the same way (rule 10, Changes). CIP-0112 proposes an observe purpose that would gate without a stake credential, and a successor script may use it.

### Why only ADA, the token and cNIGHT in a lock?

Every node parses a lock, so its size is bounded to one token, the ADA floor, the cNIGHT and the datum. A foreign token would enlarge the UTXO for nothing Midnight reads, and would let a holder park unrelated assets behind a datum that every node must parse. A lock has no stake part, so every lock sits at one address, the one Midnight and the indexer read. The ADA floor is the lock deposit of the Parameters table.

### Why does the lock check the registration by reference input?

Midnight reads locks and registration states on two paths (rule 11, Reading), and the snapshot MUST describe the Cardano ledger states at its two points, whatever the order in which the two paths deliver (rule 16, Snapshot points). Rule 27, Bounded units, states the reader's side of that requirement: Midnight builds a snapshot only when it has read every lock event up to the snapshot point and every registration state up to the registration point, so neither path runs ahead of the other at the points that matter. The reference input states the ledger's side: a lock is created only in a transaction that reads an active node for its `pool_id`, so in every ledger state that holds the lock the node existed at an earlier Cardano position, and no reading order can present a lock whose pool is unknown. Together the two rules make the pairing of a lock with its pool a property of the Cardano state, not of the reader's cursors. The check costs one reference input and no script execution beyond a datum read, and it does not replace the snapshot check of rule 18, Pools at the snapshot, because a pool can deactivate or retire after the lock was made.

### Why the cold key?

A pool's node is created, deactivated and given a new owner only under the pool's Cardano cold key (rule 10, Changes). That key is what identifies the pool on Cardano: `pool_id` is its hash. Its signature on the Create, together with a delegation certificate that the ledger accepts only for a registered pool, shows that the node belongs to that pool and that only the pool's key holder could have registered it (Security Considerations, Key duplication). What a pool changes in normal running, its keys, signatures, terms and reward address, is under the `owner`, a hot key or a script, so the cold key is needed for none of it. Because the cold key may sign any change and alone sets a new `owner`, a pool whose owner key is stolen recovers under it (Security Considerations, A compromised node owner). The cost is that the cold key is needed for each Create, each change of owner and each Deactivate, and twice to replace a `crch`: a Deactivate and then a Create.

### Why does Midnight, not the contract, verify the keys?

A fixed contract cannot know the keys a later node release will require, so it cannot check them. The contract checks what holds still: one node per `crch`, one active node per pool, the cold key and a delegation to the pool on the Create, the cold key on a change of owner and on a Deactivate, the owner on the rest, and the lengths of the fixed fields (rule 9, Nodes, and rule 10, Changes). Midnight verifies the signatures with the verifiers it already runs for every candidate, the `keys` map can grow, and a malformed node costs its author a node and counts for nothing.

### Why a size limit for a node, and no key length?

A fixed contract cannot know the key scheme of a later runtime, so it checks no length for `crch` or `crch_signature`, and a new scheme registers in the same set. It does limit the datum of a node, because a Create writes its two anchors and the new node in one Cardano transaction of at most 16,384 bytes, and a node is never removed: one oversized node would close the place beside it in the list for good. The limit leaves the two links out, because a link changes when another pool registers, and a node that its owner has filled must still take the new link. Three datums of `NODE_DATUM_MAX` bytes take 13,500 bytes without their links, and each link holds one key.

### Why does every session key sign, and why does only Midnight check?

Without the signature entries, anyone could register another node's session keys as their own. The seats that registration won would be produced by the victim's node, and the rewards MIP would pay the registrant. So every key in the node signs, `crch` included, and only the holder of every private key can register that set. The message of `crch_signature` holds the `pool_id` and the network (rule 21, Signature), so signatures copied from a registration, or from its transaction before a block holds it, are invalid in a node of another pool or on another network. Cardano never checks the entries: Midnight must verify the keys anyway and holds the verifier for every scheme the runtime uses, so Midnight alone rejects an invalid signature. Uniqueness is the one thing Cardano holds (rule 9, Nodes): a squatter can insert a `crch` it does not hold, and that node is invalid, but the key's holder then registers with a new `crch`, which costs a key, not a pool.

### Why the boundary of the ADA stake snapshot?

Ariadne weighs the registered seats of the Midnight epochs of Cardano epoch `E` by the ADA stake distribution of Cardano epoch `E − 2`, which Cardano fixed at the boundary into Cardano epoch `E − 3`, and seeds the draw with the nonce of Cardano epoch `E − 2`, which Cardano settles later. Cardano chose that order so that no stake can move after the randomness that weighs it is known. A NIGHT reading at a Midnight epoch boundary, or at the last block of Cardano epoch `E − 2` where Ariadne reads ADA candidate registrations, would come after that nonce, so a holder could see which pool is drawn and re-point stake to it. Reading NIGHT at the same boundary as ADA describes the same moment and closes that move. Stake that moves after the boundary still counts for the Cardano epoch, as ADA does on Cardano.

### Why are registrations read later than the stake?

A pool that loses a session key must replace it, and a pool that leaves must stop producing. At the snapshot point each change would wait three to four Cardano epochs, 15 to 20 days on mainnet, in which a stolen key keeps its seats, and a Cardano pool that registers would wait as long for seats that its ADA stake already supports. The last block of Cardano epoch `E − 2` is where Ariadne reads candidate registrations today, so there a change counts after one to two Cardano epochs, as it does for an ADA candidate now. The stake stays at the snapshot point for the reason above. The reward terms stay there too: a pool cannot raise its fixed cost after its stake is fixed, and its backers see the terms before they apply.

### Why a snapshot record with an id?

The rewards MIP pays from the weights that selection used, so both must read one record that every node derives identically, and `snapshot_id` is the hash by which that MIP names it. The record carries the ADA of each delegator beside the locks, so one id names every input of the split and the rewards MIP reads Cardano by no second path.

### Why must the committee inherent match?

The node already rejects a block whose committee inherent differs from the one it computes, and rule 26, Determinism, extends that check to virtual stake and the two weights. Without it a block author could seat pools the snapshot does not support, and no other rule would catch it.

### Why is uniqueness on Cardano, and only for crch?

The session pallet maps every session key to the `crch` that owns it, and a `crch` that changed owner would break committee rotation downstream. The registration set makes that impossible on Cardano: one `crch` has one node for good, nobody removes a node, and the permissioned candidates' `crch` are reserved at initialization (rule 9, Nodes), so Midnight keeps no history and resolves no clash. One active node per pool is the same mechanism, so a pool is never registered twice by mistake. An inactive node keeps only its `crch` and its link, like a `Reserved` node, so the ADA locked in it for good is the minimum for a small UTXO. The other keys rotate without uniqueness: a copied one fails rule 21, Signature, and a pool that loses one rotates that key only.

### Why does the registration carry the reward address and the fixed cost?

Every pool's registration must say where Midnight pays it: a pool without a reward address has nothing to collect its share, so the entry is required, and it should have been part of the registration from the start. The fixed cost is Cardano's fixed cost in the one form Midnight can pay, NIGHT, and it sits beside the address so that a pool's backers see both terms in one record. The Cardano pool certificate can carry neither: the ledger decodes it as a closed record of nine fields and rejects a tenth, and its reward account must be a Cardano account address, so the one place for Midnight's terms is the registration Midnight already reads. The margin and the owners stay in that certificate, where Cardano fixes them, and Midnight reads them there at the snapshot point and carries them in the record.

### Why open-ended maps?

A fixed contract cannot learn a new field, and Midnight's needs will change: a pool may need a new key type or a declaration the rewards MIP has not thought of yet, and a lock may need an attribute. The node solves the same problem today with `CandidateKeys`, an open list of typed entries that Midnight interprets, and the `keys`, `signatures` and `attributes` maps do the same. The contracts leave them unchecked, Midnight defines the names it understands and validates their values, and unknown names are ignored, so a new entry is a node release, not a new contract.

### Why does stake behind an unregistered pool count for nothing?

On Cardano, delegation to a retired pool earns nothing until the delegator moves, and counting such stake for another pool, or for the network as a whole, would move the holder's choice for them. The holder re-points it with one update.

### Why a lock, and why an unbonding delay?

Cardano stake never moves, and a holder registration that left the cNIGHT where it was would let a unit count for stake and generate DUST at once, which the single-job rule forbids. A lock moves the cNIGHT to one address Midnight can exclude from DUST with one rule, and it makes the stake visible as a balance. Unbonding closes the gap between the two uses: a snapshot taken just before an unbond counts the lock for one Cardano epoch, which ends four Cardano epochs later, and the contract releases the cNIGHT only after that delay, so no unit earns rewards and generates DUST for the same period. An unbonding lock counts for nothing from the next snapshot (rule 14, Effective lock), so a change to it would do nothing, and the contract refuses every change to it but its unlock. Re-pointing a lock or changing its address is one update that keeps the cNIGHT locked, and a lock that holds no cNIGHT is unlocked at once, with no unbond.

### Why virtual stake within the registered seats, not a third class?

A third class needed its own seat count, its own ceiling and its own candidate record, and it made every cNIGHT backer choose an operator that was not a pool. Ariadne already has a class for permissionless producers, the registered candidates, and it weights them by stake, so cNIGHT fits it as a second kind of stake: one pool, one registered candidate, one weight, and the D-parameter keeps its two counts. `ada_weight` and `cnight_weight` are the two new knobs, and governance turns them rather than a seat count. The choice is built into both contracts: a lock names a 28-byte Cardano pool id that holds an active node (rule 2, Output), and a node needs the pool's cold key and a delegation certificate to the pool (rule 10, Changes). Admitting a producer that is not a Cardano stake pool would therefore take a new registration contract and a new lock contract, with every lock moved by its holder's own transaction (Security Considerations, Contract defects).

### Why are the stake weights Midnight parameters?

The weight of cNIGHT against ADA is Midnight's own economic choice, and the runtime already holds the D-parameter override that governance sets by the same path, so Midnight parameters need no Cardano datum and no new read. The values are read at the Midnight block from which the stake of the snapshot is fixed and carried in the record, so a change counts from the next snapshot and every input to a Cardano epoch stays fixed in its snapshot, as rule 16, Snapshot points, fixes the rest.

## Path to Active

This proposal and the rewards MIP are accepted and activated together, so the first cNIGHT-weighted committee and its first reward land in one coordinated upgrade.

### Acceptance Criteria

This MIP moves from Accepted to Active when all of the following hold on Midnight mainnet:

1. The `night_staking` and `night_registration` contracts are deployed, the stake credential of each is registered on Cardano, the registration set is initialized, the runtime upgrade of this proposal carries the two script hashes, and an independent audit of the two contracts reports no unresolved critical or high finding.
2. The contract and node tests of the Testing section pass, including every boundary vector: a 27-byte and a 29-byte `pool_id`; a 31-byte and a 33-byte `reward_address`; a node datum of `NODE_DATUM_MAX` bytes without its links, and one byte more; a Create of a node at `NODE_DATUM_MAX` whose two anchors are at `NODE_DATUM_MAX`, in one transaction; ADA of `lock_deposit_lovelace` and one lovelace less; an Update that keeps and one that reduces the cNIGHT; an Unbond whose `unbond_at` is one millisecond below and one millisecond above the validity upper bound; an Unlock one slot before and one slot after `UNBONDING_DELAY`; a Lock without the reference input of its pool's node.
3. On a public test network, at least three pools register in the registration set and ten locks back them, and cNIGHT-weighted seats are held across at least ten consecutive Cardano epochs, as criterion 4 requires.
4. For ten consecutive Cardano epochs, an implementation maintained outside the node runtime reproduces every `virtual_stake(O)` and every lock's `cnight` from Cardano and Midnight chain data alone, and a block whose committee was selected from different totals is rejected.
5. A lock unbonded just after a snapshot point counts for that Cardano epoch and for no later one, its cNIGHT generates no DUST until it is unlocked, and the contract refuses its unlock before `UNBONDING_DELAY` and accepts it after, on the test network, with published results.
6. A squatted `crch`, a deactivated node, a replaced session key, a failed signature and a re-pointed lock each produce the snapshot this document specifies, on the test network, with published results.
7. A wallet builds the lock, update, unbond and unlock transactions and shows the pool and the reward address before signing; which wallet serves in production is open, and this proposal names none.
8. The rewards MIP meets its own acceptance criteria, and the two activate in one coordinated upgrade.

### Implementation Plan

1. Build `night_registration` first, since its policy is a parameter of `night_staking`, then `night_staking` from the spike's `virtual_account` validator, dropping the deposit list and the batcher gate and adding the cNIGHT value and the unbond rules, and `night_registration` from the spike's linked list, with two links per node, the `Reserved` nodes, the delegation certificate and the owner and cold-key rules; publish golden vectors for rules 1 to 10; register the stake credential of each script and then initialize the set with the permissioned candidates' `crch` on each network.
2. In the committee selection of midnight-node: read registered candidates again in `AuthoritySelectionInputs::from_mc_data`, from the registration set in the candidate data source, decode the `Registration` datum, verify its signature entries and test virtual stake in the candidate filter, and feed virtual stake, `ada_weight` and `cnight_weight` into the candidate inputs.
3. Add the lock namespace and the DUST exclusion to `pallet_cnight_observation`, the snapshot computation and its runtime API, and `ada_weight` and `cnight_weight` to `pallet_system_parameters`.
4. Run the flow on the local-env devnet of the block rewards demo, then on a public test network through at least ten Cardano epochs, so that a lock reaches a committee, and publish the reproduction results of acceptance criterion 4.
5. Audit the contract and the Midnight changes together with the rewards MIP, and activate on mainnet in one runtime upgrade, after the node release.

## Backwards Compatibility Assessment

No hard fork: the change is a node release, a Midnight runtime upgrade and three Cardano contract deployments, `night_staking` and `night_registration` from this proposal and the reserve release contract of the reserve MIP, Native NIGHT Block Production Rewards: Cardano Reserve Release (midnight-improvement-proposals PR 406), which that MIP installs on its own path and which reads nothing from this proposal.

**Midnight runtime.** `pallet_cnight_observation` gains the lock namespace and the DUST exclusion of rule 15, and no ledger object, transaction type or pot is added. The candidate data source reads the registration set and gains virtual stake, `ada_weight` and `cnight_weight`, and no candidate class is added. Nodes that do not upgrade stop validating at the runtime upgrade, as with any runtime change.

**Existing DUST registrations.** A credential's `cnight_generates_dust` registration is untouched. The cNIGHT it locks stops generating DUST while it is locked, and the rest generates DUST as today.

**Registered candidates.** No pool is registered for Midnight on any network, and the node reads no registered candidates (`AuthoritySelectionInputs::from_mc_data`): registration begins with this proposal, in the registration set. The D-parameter is the value in `pallet_system_parameters`, where `R` is 0 on every network, and this proposal does not change it. A pool's cNIGHT stakers are paid from the same pool reward as its ADA delegators.

**Activation.** Activation is the runtime upgrade that brings rules 11 to 27 into force together with the rewards MIP. Every node runs the node release that reads the registration set from that upgrade on.

**Committee selection.** The changes are in midnight-node: the candidate data source reads the registration set in place of the committee candidate validator, the candidate filter verifies the signature entries and rejects a candidate whose virtual stake is 0, where it rejected one whose ADA stake was zero or unknown, and the registered candidate's stake input becomes virtual stake. The D-parameter, `DATA_MC_EPOCH_OFFSET` and the block at which the candidate data source reads registrations are unchanged. `select_authorities` changes in one case: with no permissioned candidate and `P` above 0 it fails, where it gave those seats to the registered candidates (rule 24, Selection).

**MIP-0024 and the spike contracts.** MIP-0024's virtual account had a deposit UTXO and a registration UTXO, and the lock of this proposal is the spike's user zone with `payout_threshold` removed, the cNIGHT held inside it and the unbond added. The deposit UTXO, the linked list, the batcher state, the fee schedule and the rewards pool are not used. The `block-rewards-validators` branch of midnight-reserve-contracts is the starting point for `night_staking`, and the registration reader of the `pallet_block_rewards` spike becomes the lock reader of the new policy.

**Cardano.** Two new fixed scripts from this proposal and a third from the reserve MIP, no change to any existing contract, and a cNIGHT holder who does nothing is unaffected.

## Security Considerations

**Concentration.** NIGHT is early in its decentralization, so cNIGHT starts with a low weight in block production. Governance sets `cnight_weight` and keeps it low until the cNIGHT behind pools is spread across many holders and pools. Locked cNIGHT competes for the `R` registered seats only, and the permissioned seats are untouched. Whether a cap applies to the cNIGHT behind one pool is Open Question 1.

**Pool multiplication.** A per-pool cap is defeated by registering more pools, each at the cost of Cardano's pool deposit and a registration, so only a minimum of the pool's own stake makes pools costly to multiply. That is Open Question 1, and this proposal applies no minimum until it is decided.

**Stake moved after the snapshot point.** Stake present at the snapshot point counts for the whole Cardano epoch, even if it unbonds straight after, as Cardano accepts for ADA. The snapshot point precedes the nonce that seeds the committees of the Midnight epochs of the Cardano epoch, so the move buys no knowledge of a committee, and the unbonding delay keeps the cNIGHT locked until that Cardano epoch has ended.

**A registration change after the nonce.** The registration point comes after the nonce of Cardano epoch `E − 2` is known, so a pool can compute the committees of the Midnight epochs of Cardano epoch `E` before it decides the state of its node there. It can replace its keys, which carry no weight, or it can register or deactivate, which adds or removes its own seats and changes the selection for the other pools. That is one choice for each pool, and an ADA candidate has the same choice under Ariadne today. The stake cannot move after the nonce is known, because it is fixed at the snapshot point, and so are the reward terms of every pool that was registered there. A pool that deactivates its node before a snapshot point and creates another after it sets its terms late, and it pays for that with the cNIGHT behind it, which counts for nothing in that snapshot (rule 18, Pools at the snapshot).

**A compromised lock owner.** The owner authorizes every change (rule 5, Owner authorization), so a stolen owner key can re-point a lock, change its reward address and unbond it, and after `UNBONDING_DELAY` unlock it, but the cNIGHT then goes only to the lock's `return_address` (rule 4, Burn), which changes under that address's own payment credential and not under the owner (rule 3, Output). A stolen owner key therefore takes no cNIGHT from a holder who keeps the return address under another key, and the delay gives the holder four Cardano epochs to notice an unbond it did not make, though no rule lets it stop one; what it can lose is the rewards of the snapshots taken while the lock is re-pointed or its reward address changed. An unbonding lock accepts no change (rule 3, Output), so it cannot be re-pointed or changed, only unlocked. Entitlements already in a snapshot go to the address recorded then. A stolen return key alone moves nothing, because every change needs the owner. A holder who wants more protection names a script as the owner, which rule 5 accepts.

**Key duplication.** Copying a pool's keys into a registration gives the attacker nothing: the set refuses a second node with the same `crch` (rule 9, Nodes), and every key in the node must sign, `crch` over the node's `pool_id` and the network (rule 21, Signature), so a registration without the private keys is invalid, with copied signatures or without, and a registration that holds them is the key holder's own. Cardano validates nothing about the signatures, but Midnight rejects a missing or invalid one, so a forged registration never seats a pool, and a squatted `crch` costs its holder a new key. The pool itself is proven on Cardano: the Create fails unless the pool's cold key signs it and the transaction delegates to the pool, which the ledger accepts only for a registered pool (rule 10, Changes), so a node's `pool_id`, the hash of that key, is a registered pool that only its key holder could register.

**A compromised node owner.** The owner is a hot credential, a key or a script: a stolen owner key can change the pool's keys, terms and reward address, but it moves no cNIGHT, cannot change `owner` and cannot deactivate the node. The cold key MAY sign every change (rule 10, Changes), so the pool recovers by setting a new `owner` under its cold key.

**Governance keys.** The contract hash is in Midnight's runtime storage and has no setter call, so only a root action of both governance bodies, a runtime upgrade or a direct write to storage, redirects the locks that Midnight reads, and no action on Midnight opens a lock. `ada_weight` and `cnight_weight` are set by the governance origin, so a captured governance can raise the weight of cNIGHT or bring the weight of ADA to 0. The change counts from the next snapshot (rule 25, Stake weights), so it shifts seats toward cNIGHT-backed pools three to four Cardano epochs later, and it adds no seat class. The federated authorities already hold runtime-upgrade power, so this proposal adds no authority.

**Liveness.** A pool that is offline misses its slots, as a permissioned producer does today. cNIGHT changes the weight of registered candidates and nothing else, so the share of seats that finality needs is unchanged.

**Stability lag.** A lock change enters the first snapshot point after its block, is stable on Cardano about 12 hours later, and counts three to four Cardano epochs after the change, 15 to 20 days on mainnet, the delay Ariadne gives an ADA delegation change. A new registration, a change of a pool's keys or a Deactivate enters the first registration point after its block and counts one to two Cardano epochs after the change, 5 to 10 days on mainnet, the delay Ariadne gives a candidate registration today. A change of `fixed_cost` or `reward_address` counts as a lock change does. An unbond stops counting from the next snapshot and releases the cNIGHT four Cardano epochs (20 days on mainnet) after the time its Unbond records. An attacker gains nothing from the lag, and a holder gets a slower response.

**Read load.** A transaction without the withdrawal of rule 6, Gate, cannot spend or mint under the script, so whatever it places at the address carries no token and is never read. A transaction with it holds at most one event (rule 7, Withdrawal), and a registration transaction touches at most three nodes, the new one and the anchors that link to it (rule 10, Changes), so no transaction makes a node read more than one lock or three node states; what a flood of transactions costs is bounded by rule 27, Bounded units. ADA or any token sent to the address outside a lock is locked for good (rule 7, Withdrawal), and so is anything sent to the `night_registration` address outside a node (rule 9, Nodes), and a wallet MUST NOT build such an output.

**Reference input.** A Lock, and an Update that changes `pool_id`, read the pool's node as a reference input (rule 2, Output). A transaction that spends that node first, the pool's own Update or Deactivate or a Create or a Deactivate that uses the node as an anchor, makes a lock transaction built on the old output invalid, and the holder builds it again on the node's new output. A lock that exists is not affected.

**Node size.** A node's datum without its links is at most `NODE_DATUM_MAX` bytes (rule 9, Nodes), so no node grows until the Create beside it no longer fits a Cardano transaction. A link is outside the limit and holds the `crch` of the node before it, so a registration with a long `crch` makes the datum of the node after it longer by that key, and a pool whose node would carry such a link registers with another `crch`. The registration costs its author a registered pool and the ADA of its node.

**Reward account.** The script's stake credential is a reward account, so a pool that names it as its reward account, or a treasury withdrawal to it, raises its balance above zero. The next gated transaction withdraws the whole balance, as the ledger requires, and whoever builds it keeps the ADA; the contract fixes no amount, so nothing locks. A wallet MUST read the account's balance when it builds a gated transaction, since a stale balance fails phase-1 validation, and the deposit paid to register the credential is never returned, because rule 8, Certificates, forbids its deregistration. The same holds for the stake credential of `night_registration` (rule 10, Changes).

**No vote.** A lock confers no governance vote and requires none: a lock's address has no stake part (rule 2, Output), the script's stake credential is never delegated to a DRep (rule 8, Certificates), and this proposal gives the cNIGHT in a lock no vote anywhere.

**Public linkage.** A lock links its owner to a pool and a Midnight reward address in public, and the snapshot publishes every lock's cNIGHT, which is by design and MUST be documented for holders.

**One lock, one balance.** A lock stakes only the cNIGHT it holds, so no lock can change another holder's stake, and nothing a holder keeps outside a lock is staked.

**Contract defects.** The script is fixed, so a defect can be repaired only by a new script and a runtime upgrade that names its hash, and locked cNIGHT would move to the new script by its holders' own transactions. The migration rule between the two would be specified with that upgrade; this proposal defines none.

## Implementation

**`midnight-reserve-contracts`.** `validators/night_staking.ak` with the datum and rules 1 to 8, as one script with spend, mint, withdraw and publish handlers, built from the spike's `virtual_account.ak` without the deposit list and the batcher gate, and reusing `stake_auth` from `lib/rewards/auth.ak`. `validators/night_registration.ak` with the `Node` datum and rules 9 and 10, built from the spike's linked list. Blueprint bindings and TypeScript tooling for lock, update, unbond and unlock and for the initialization, create, update and deactivate of the set, golden vectors for the datums and the unbond timing, and the per-network `night_staking` and `night_registration` hashes in the deployed-scripts record.

**`midnight-node`.**

- `pallet_cnight_observation`: the lock namespace keyed by the `night_staking` hash, transactions selected by their withdrawal from the script's stake credential (rule 12, Transaction filter), read in bounded units with a read position of their own (rule 27, Bounded units), the effective-lock rule (rule 14, Effective lock) and the DUST exclusion (rule 15, DUST generation).
- Committee selection: a candidate data source that reads the registration set at the registration point, as it reads candidate registrations today, and each pool's `fixed_cost` and `reward_address` (rule 16, Snapshot points), the `Registration` datum and the signature entries in `filter_invalid_candidates`, verified with the runtime's verifiers (rule 20, Registration validity, and rule 21, Signature), and virtual stake in the candidate inputs (rule 24, Selection).
- Snapshot and parameters: the stake snapshot at the `DATA_MC_EPOCH_OFFSET` boundary, each registered candidate's margin and owners from its certificate in that state, its delegators and their lovelace from the stake distribution of that boundary, storage for the rows of `NightStakeSnapshotV1`, a runtime API that returns the record and `snapshot_id` for a Cardano epoch in pages (rule 27, Bounded units), and `ada_weight` and `cnight_weight` in `pallet_system_parameters`, each with its governance setter (rule 25, Stake weights).
- Runtime storage: the `night_staking` and `night_registration` hashes and the set's initialization UTXO per network, written by the runtime upgrade, with no setter call.

**`midnight-indexer`.** Locks, unbonds, snapshots, the pool list with its NIGHT terms, per-lock cNIGHT and seat history, queryable by owner and by `pool_id`.

**Wallets and CLI.** Lace as the target wallet for the demo, a throwaway wallet branch for the first test network run; the production wallet is an open matter on the Cardano side, outside this proposal, which names none; and the toolkit CLI: lock, update, unbond and unlock, each with the gate withdrawal of rule 6, Gate, and at most one lock, the pool list from the indexer, and, for pools, the `register` command that builds a node and its delegation certificate and signs with the cold key and with each key the runtime requires from the node keystore, `update` under the owner and `deactivate` under the cold key.

**Dependencies.** The rewards MIP, for joint activation, and the reserve MIP, because the three MIPs are accepted together. No bridge, no ledger release and no consensus migration: `crch` is the cross-chain key as the section The cross-chain key defines it, whatever the block production algorithm.

## Testing

**Contract tests**, property and unit tests on the Aiken scripts:

- Datum: an `owner` hash of 27, 28 and 29 bytes, an `owner` of `Script(night_staking)`, a `pool_id` of 27, 28 and 29 bytes, and a `reward_address` of 31, 32 and 33 bytes; a `return_address` whose payment credential is `Script(night_staking)` or holds a 27-byte hash rejected.
- Attributes: a repeated name accepted; unknown names accepted; an Update of a lock whose `unbond_at` is `None` that changes `attributes` or `reward_address` accepted, and one that changes `pool_id` accepted with the new pool's node as a reference input.
- cNIGHT: a Lock with and without cNIGHT; an Update of a staking lock whose `unbond_at` is `None` that adds cNIGHT accepted, one that removes any rejected, and one that adds cNIGHT to an address lock rejected.
- Unbond and Unlock: an Unbond whose `unbond_at` is below the validity upper bound rejected, equal to it accepted and above it rejected, and one in a transaction with no upper bound rejected; an Unbond that also changes `owner`, `pool_id`, `reward_address`, `return_address`, `attributes`, the cNIGHT or the token rejected; an Update of a lock whose `unbond_at` is `Some` rejected, whether it re-points `pool_id`, adds cNIGHT or changes `reward_address`; an Unlock of a lock with cNIGHT and no unbond rejected, one slot before `UNBONDING_DELAY` rejected, exactly at it accepted and one slot after accepted, and one in a transaction with no lower bound rejected; an Unlock of a lock without cNIGHT accepted at once, before and after an Unbond.
- Authorization and token: a Lock, an Update, an Unbond and an Unlock without the owner's authorization, each rejected; a key owner with its hash in `extra_signatories` accepted, and without it rejected, and a script owner with its withdrawal accepted, and without it rejected; an Update that changes `owner` rejected; an Update that changes `return_address` under the owner alone rejected, and under the owner and the input's return address accepted; a mint whose token name is not empty rejected.
- Shape and gate: two locks spent in one transaction, and a Lock and an Update in one, each rejected; each of the four redeemers with a transaction of another kind rejected; a Lock, an Update or an Unbond whose lock output is not the first output rejected; a spend or a mint without the withdrawal, and a withdrawal with no spend and no mint, each rejected; a withdrawal of a non-zero balance accepted; the spend of an input at the address that carries no token rejected; a delegation, a deregistration or a combined registration and delegation certificate for the script credential rejected, and a plain registration certificate accepted.
- Value: ADA at `lock_deposit_lovelace` and one lovelace less; a foreign token in the output; two tokens minted; the token moved to another address; a lock output whose address has a stake part; a lock output with a reference script; a burn with a token left at the address; an Unbond whose output adds ADA accepted, and one whose output holds less ADA than its input rejected; the deposit returned and the cNIGHT paid to the return address in the first output on unlock; an Unlock that pays any of the lock's cNIGHT elsewhere, one whose payout is not the first output, one whose first output has the payment credential of the return address and another stake part, and one whose first output holds a foreign token, each rejected.
- Registration reference: a Lock without a reference input for its `pool_id`, with an inactive node, with a node of another pool, or with an output at the `night_registration` address that carries no token, each rejected; an Update that changes `pool_id` without the new pool's node rejected; an Update that keeps `pool_id` without any reference input accepted.
- Registration set: a second node with a `crch` already in the set, a Create while another node is active for the `pool_id`, a Create without the cold key or without a delegation certificate to its `pool_id`, a change without the owner's authorization or the cold key, a new owner set or a Deactivate under the owner, a change of `crch`, `crch_signature` or `pool_id`, a Deactivate that leaves `active` True, the node in the pool list or any field but `crch`, `active` and `prev_crch` set, a transaction that links an inactive node back into the pool list, a transaction that creates one node and deactivates another, a Create with an empty `crch`, a Create whose key is not above its anchor's old link or not below its anchor's key, a Create whose `crch` is between its anchor's old link and its anchor's key by bytes and not by length, a node output whose datum without its links is one byte longer than `NODE_DATUM_MAX`, an Update that grows a node past that limit, a 27-byte `pool_id`, a 27-byte `owner` hash, a 31-byte `reward_address`, a negative `fixed_cost`, a `fixed_cost` above 2^128 − 1, cNIGHT in a node's value, a node output whose address has a stake part, a node output with a reference script, a Create or a Deactivate whose outputs are out of order, an Update whose node is not the first output, an initialization whose nodes are out of order, an output at the `night_registration` address after the node and the anchors of its action, a token of the policy in an output at another address, an Update whose node holds less ADA than its input, a Create or a Deactivate whose anchor holds less ADA than its input, a spend or a mint without the withdrawal, the spend of an input at the `night_registration` address that carries no token, each redeemer with a transaction of another action, and a delegation or a combined registration and delegation certificate for the set's stake credential all fail; a Create with one anchor for both lists, a Create after a Deactivate of the pool's other node, a pool's second node after its first is inactive, a script owner's Update with a withdrawal from it, a new `owner` set under the cold key, a Create whose `crch` and `crch_signature` have lengths that the runtime's scheme does not use, a Create of a new last node with the `Tail` as its anchor, a Create whose `crch` is shorter than its anchor's key and sorts after it by bytes, and a Create whose anchor is at `NODE_DATUM_MAX` pass.

**Node tests**:

- Effective lock: a lock counts while unspent and not unbonding; two locks of one credential for one pool both count; an unbonding lock stops counting from the next snapshot.
- Reading: a transaction without the withdrawal that places thirty outputs at the address, with and without datums, yields no event; a transaction with the withdrawal yields exactly one; a Create that would make two nodes fails, an output at the `night_registration` address without the token is not read, a registration transaction yields the state of its first output and none for its anchors, and a node that a later Create or Deactivate writes again as an anchor keeps its registration; a block with more lock transactions than one unit holds is read across the following blocks in Cardano order, and a snapshot whose point lies in that backlog is built only after the units pass it; a flood of cNIGHT transfers that puts DUST observation behind leaves the reading of locks on time, and a flood of locks leaves DUST observation on time.
- DUST exclusion: a locked UTXO generates no DUST for its holder; the holder's unlocked cNIGHT generates DUST as before; an unbonding lock generates none until it is unlocked.
- Snapshot: the stake is taken at the snapshot point of rule 16, Snapshot points, and not at the last block of Cardano epoch `E − 2`; a lock created in the first block after the snapshot point is absent from snapshot E, and one created in the last block before it is present once that block is stable on Cardano; a node created, a key replaced or a node deactivated in the last block of Cardano epoch `E − 2` counts for snapshot E, and the same change in the first block of Cardano epoch `E − 1` counts from snapshot E + 1; a `fixed_cost` or `reward_address` update after the snapshot point leaves the values of snapshot E unchanged; a pool with no active node at the snapshot point enters snapshot E with the terms of its Create and with no lock, also when a lock named it at the snapshot point; cNIGHT behind a pool that is no registered candidate counts zero; an inactive node, a node with a missing or failed signature entry, one with a repeated id in a key or signature map, or one with a signature valid for another node, another pool or another network is invalid; a certificate update after the snapshot point leaves the snapshot's margin and owners unchanged; every stake credential delegated to a registered candidate is in `delegators` with its lovelace, and a pool's rows sum to its ADA stake.
- Selection: virtual stake against a reference implementation with a fixed seed; a registered candidate with zero ADA and cNIGHT behind it can be selected, and one with zero virtual stake cannot; with `ada_weight` = 0 a pool with ADA delegated and no cNIGHT behind it has zero virtual stake; the floor is per delegator and per lock, so with `cnight_weight` = 1/2 two locks of 3 STAR behind one pool add 2 to its virtual stake, not 3; a change to `ada_weight` or `cnight_weight` made in the Midnight block from which the stake of snapshot E is fixed, or in a later one, leaves snapshot E unchanged and counts from snapshot E + 1, and a change made in the block before it counts for snapshot E; a Midnight epoch that crosses a Cardano epoch boundary, on a network where the two boundaries differ as they do on mainnet, takes its committee from the snapshot of the Cardano epoch in which it starts; with no registered candidate the permissioned candidates fill every seat, and with no permissioned candidate and `P` above 0 the selection fails; a selection that yields no committee leaves the committee of the Midnight epoch before it in place; a committee inherent that disagrees with the computed committee is rejected.
- Activation: rule 20 applies from the upgrade, and a pool whose node fails it is no registered candidate.

**End to end**, on the local-env devnet of the block rewards demo: register one pool in the set, lock cNIGHT from two credentials, wait four Cardano epochs, check the pool's virtual stake and seats, re-point one lock, unbond the other, unlock it after `UNBONDING_DELAY`, deactivate the pool, and check the snapshot and the committee at each step. Then the same on a public test network across at least four Cardano epochs, with published results, and with an Unbond whose validity upper bound is beyond Cardano's forecast horizon, which the ledger refuses.

## Open Questions

1. Minimum pledge and saturation. A pool must be registered on Cardano to be a Midnight block producer. Must it also hold a minimum stake of its own, in ADA or in cNIGHT, and is there a saturation cap for the cNIGHT behind one pool? Cardano's saturation covers ADA only, so nothing caps the cNIGHT behind one pool today. Decides: authors with the Foundation. Blocks: Active.
2. Cancelling an unbond. An unbonding lock accepts no Update at all (rule 3, Output), so a holder who unbonds by mistake waits out the delay, unlocks and locks again. Whether a cancel is worth a rule is open. Decides: authors. Blocks: nothing.
3. The message of `crch_signature`. Rule 21, Signature, fixes the message of each session key, and for `crch_signature` it fixes what the message holds, `pool_id`, `crch` and the network, and that the signature is unchanged while the node is active, not the bytes signed: which value names the network, the order and encoding of the fields, and the hashing. Decides: authors with the midnight-node maintainers. Blocks: Proposed.
4. Record size and adoption. `delegators` lists every stake credential delegated to every registered candidate with its lovelace, 65 bytes a row. If most Cardano pools register, that is on the order of a million rows and tens of megabytes per Cardano epoch, hashed and stored by every node and kept by the indexer. The record carries the rows, and they reach the runtime in bounded pages; by which inherent they enter consensus (rule 17, Snapshot finality), with what bound for a page, and over how many Midnight blocks, is to be decided with the node maintainers. Decides: authors with the midnight-node maintainers. Blocks: Proposed.
5. Snapshot under a backlog. Rule 27, Bounded units, makes a snapshot wait until Midnight has read every lock event up to the snapshot point and every registration state up to the registration point, so that the snapshot is Cardano's state at those points and anyone can recompute it from Cardano data. Midnight has most of three Cardano epochs to read the lock events and most of one Cardano epoch to read the registration states (rule 17, Snapshot finality), and a backlog that outlasts them stops the selection of the next committee: it is open whether the committees of the Midnight epochs of Cardano epoch `E` are then selected and paid from the record of snapshot `E − 1`, after a deadline, whether the last committee keeps producing blocks, and under which record it is paid, or whether block production halts. The alternative is a snapshot at a fixed time, from the state that Midnight has read so far, which never stops committee selection but lets a flood of locks before the snapshot point keep later locks, updates and unbonds out of the snapshot. Which of the two committee selection and the rewards need is open, and so is the cost of a lock event in its read bound. It is also open which component detects a late snapshot, and through which record, event or state the rewards MIP learns of it. The rewards MIP's Open Question 9 asks the related question for a Cardano block that Midnight read as stable and that is later absent. Decides: the authors of this MIP, of the rewards MIP and of the reserve MIP, with the midnight-node maintainers; the answer is written in this MIP. Blocks: Proposed.
6. The values of `ada_weight` and `cnight_weight` at activation. The Parameters table holds 1 for each as a placeholder, at which one NIGHT counts as one ADA. With no cap on the cNIGHT behind a pool (Open Question 1), these values set the share of the registered seats that locked cNIGHT can take, and a correction counts three to four Cardano epochs after it is made (rule 25, Stake weights). The values are to be set before activation. Decides: authors with the Foundation. Blocks: Active.

## References

- [MPS-0019: Block Production Rewards in NIGHT](../mps/mps-0019-block-production-rewards-night.md)
- [midnight-improvement-proposals PR 406](https://github.com/midnightntwrk/midnight-improvement-proposals/pull/406): Native NIGHT Block Production Rewards: Accrual and Claims, and Cardano Reserve Release. `pool_id`, `snapshot_id`.
- [MIP-0024: Block Production Rewards Payout on Cardano](./mip-0024-block-production-rewards.md). The virtual account the lock descends from.
- [MIP-0023: Committee Bridge Consensus Integration](./mip-0023-committee-bridge-consensus.md). Not required by this proposal.
- NIGHT staking and block rewards: decisions for review. The snapshot point, operator terms and the seat fraction; this revision keeps the snapshot point only.
- [Backing Midnight Pools with cNIGHT](https://github.com/midnightntwrk/midnight-improvement-proposals/pull/455), dzajkowski, problem statement, 2026-11-30, PR 455 of this repository. The decisions it records and its success criteria; criterion 6 on reproducible per-pool totals.
- Review of midnight-improvement-proposals PR 406. Findings 1.6 and 1.7 on registration cost and the snapshot clock.
- [Midnight Tokenomics and Incentives Whitepaper, v1.81](https://45047878.fs1.hubspotusercontent-na1.net/hubfs/45047878/Midnight-Tokenomics-And-Incentives-Whitepaper.pdf) and the [NIGHT MiCA White Paper](https://45047878.fs1.hubspotusercontent-na1.net/hubfs/45047878/NIGHT%20MiCA%20White%20Paper.pdf).
- midnight-reserve-contracts, branch `block-rewards-validators`: [`docs/rewards/spec.md`](https://github.com/midnightntwrk/midnight-reserve-contracts/blob/block-rewards-validators/docs/rewards/spec.md), [`validators/virtual_account.ak`](https://github.com/midnightntwrk/midnight-reserve-contracts/blob/block-rewards-validators/validators/virtual_account.ak); main: [`validators/cnight_generates_dust.ak`](https://github.com/midnightntwrk/midnight-reserve-contracts/blob/main/validators/cnight_generates_dust.ak).
- midnight-node: [`pallets/cnight-observation`](https://github.com/midnightntwrk/midnight-node/tree/main/pallets/cnight-observation); [`ariadne_v2.rs`](https://github.com/midnightntwrk/midnight-node/blob/main/partner-chains/toolkit/committee-selection/selection/src/ariadne_v2.rs); [`sidechain/domain/src/lib.rs`](https://github.com/midnightntwrk/midnight-node/blob/main/partner-chains/toolkit/sidechain/domain/src/lib.rs) for `DParameter`, `CandidateKey` and `DATA_MC_EPOCH_OFFSET`; [`filter_invalid_candidates.rs`](https://github.com/midnightntwrk/midnight-node/blob/main/partner-chains/toolkit/committee-selection/authority-selection-inherents/src/filter_invalid_candidates.rs) for the registration signatures the node verifies.
- [RFC 2119](https://www.rfc-editor.org/rfc/rfc2119) and [RFC 8174](https://www.rfc-editor.org/rfc/rfc8174).
- [Cardano ledger, Conway era specification](https://github.com/IntersectMBO/cardano-ledger): withdrawal, certificate and witness rules.
- [CIP-0112: Observe Script Type](https://github.com/cardano-foundation/CIPs/tree/master/CIP-0112), proposed. A possible successor to the withdrawal gate.
- cNIGHT Staking Through Cardano SPOs (luminight99, 2026-11-03): the SPO-centred design this revision adopts.
- FinDaS, Midnight block rewards proposal, draft v0.02 (2024-11-06), section Single $NIGHT function.
- midnight-reserve-contracts, branch `block-rewards-validators`: `lib/rewards/linked_list.ak`, the sorted on-chain linked list that the registration set follows, with two links per node.

## Acknowledgements

luminight99, for cNIGHT Staking Through Cardano SPOs, the design this revision adopts, and for the decisions on the snapshot point. bobblessinghartley, for the rewards MIP and the reserve MIP, and the snapshot interface this proposal supplies. dzajkowski, for the problem statement Backing Midnight Pools with cNIGHT and its success criteria. LGLO, for the read-load constraint that fixed the transaction shape. The node and contract engineers behind the block rewards spike. Named acknowledgements are to be confirmed with the contributors before submission.

## Copyright Waiver

All contributions (code and text) submitted in this MIP must be licensed under the Apache License, Version 2.0. Submission requires agreement to the Midnight Foundation Contributor License Agreement, which includes the assignment of copyright for your contributions to the Foundation.
