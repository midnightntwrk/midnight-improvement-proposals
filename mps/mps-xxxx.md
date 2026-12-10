---
MPS: xxxx
Title: Backing Midnight Pools with cNIGHT
Authors: Dominik Zajkowski (@dzajkowski)
Status: Draft
Category: Core
Created: 30-Nov-2026
Requires: none
Replaces: none
MIP: https://github.com/midnightntwrk/midnight-improvement-proposals/pull/421
---

<!--
 Copyright 2026 Midnight Foundation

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

## Abstract

At the time of writing, only permissioned nodes produce Midnight blocks.
No committee seats are open to registered Cardano stake pools.
The existing selection rule for those seats counts only delegated ADA.
A holder has no way to back a pool with NIGHT for selection or to share in its block rewards through that backing.

The published tokenomics describe selection in proportion to delegated ADA and say nothing about staking NIGHT.
The MiCA white paper for NIGHT anticipates "staking mechanics" and expects the reward split "to be extended as NIGHT staking is introduced", without saying what staking means.
MPS-0034 addresses NIGHT held on Midnight.
This problem statement concerns holders who want to use NIGHT on Cardano (cNIGHT) to back Cardano stake pools seeking to produce Midnight blocks.

This problem statement asks what is missing for cNIGHT to count toward a Midnight-registered stake pool as a fact every node agrees on.
That backing must count in committee selection.
ADA delegators also need a way to choose where on Midnight to receive any rewards from delegating ADA to a pool, even when they stake no cNIGHT.
How pool rewards are divided is outside the scope of this problem statement.

## Vision

Any holder of cNIGHT can back a Midnight-registered stake pool with it, from Cardano, with Cardano transactions, and needs no one's permission to do so.
No one but the holder, or an authorisation the holder granted, can release the cNIGHT, and the terms of release are published before the backing starts.
The protocol never takes it.

A holder can back a Midnight-registered pool with cNIGHT whether or not anyone has delegated ADA to that pool.

The backing is a fact Midnight derives, not a report anyone makes.
For any Cardano epoch, every node computes the same cNIGHT total behind each pool, and each backer's share of it, from a published rule, from Cardano state.
From the published rules and the date of their Cardano transaction, a holder must be able to determine the earliest Cardano epoch in which their backing could count toward the chosen pool.
Anyone can reproduce the totals from Cardano data and the published rule.
Midnight uses the totals to select registered pools for committee seats.
The totals are also available to the rules for slot allocation and reward distribution.

## Problem

At the time of writing, only permissioned nodes produce Midnight blocks.
If seats open to registered Cardano pools, the existing rule would select them by delegated ADA alone.
NIGHT holders have no way to influence that selection through backing.

### No way to stake

A cNIGHT holder cannot declare on Cardano which pool they back in a way Midnight recognises.
A holder can already register cNIGHT to generate DUST for transaction fees.
They need to be able to choose, for each unit of cNIGHT, between backing a pool and generating DUST.

### A pool has no NIGHT side

A prospective backer cannot establish the terms a Cardano pool offers for cNIGHT backing.
The pool's Cardano certificate states a margin, a fixed cost in ADA and a Cardano reward account.
It does not say which terms apply to cNIGHT backing or where the pool would receive rewards on Midnight.
The existing registration format names session keys and sets no terms in NIGHT.

### An ADA delegation does not identify a Midnight payee

An ADA delegation identifies the pool the holder delegates to on Cardano.
It does not tell Midnight which address the delegator has chosen for rewards from that delegation.

### No reason to stake

Recording backing alone would leave the selection rule for registered seats based on ADA.
Slot allocation and reward distribution have their own rules.
The published tokenomics give an emission formula and describe rewards in NIGHT on Midnight.
They do not settle how a pool's reward would be divided among the operator and its backers.
A holder weighing whether to back a pool cannot tell what the backing would earn, where it would be received, or what it would influence.

### No measurement

Suppose statements and pools existed and something wanted to read them.
There is still no agreed reading of how much cNIGHT backs each pool.
Midnight already reads cNIGHT holdings from stable Cardano blocks for DUST.
That reading cannot tell backing from holding.

## Use Cases

A cNIGHT holder is a party that controls cNIGHT.
A holder becomes a backer when they commit cNIGHT to a pool.
A holder may act for others.

**A holder expects to back a pool with what they hold.**
They expect to put their cNIGHT behind a pool of their choosing.
They expect to move their backing to another pool if the first one disappoints, and to stop backing and get their cNIGHT back on documented terms.
They expect that no one else can take or move their cNIGHT while it backs a pool.
They expect to see the pool's terms before those terms apply to them.
A holder wants to know whether their backing earned a reward and, if so, how much they earned from each pool they backed.
Before they commit, they need to know what backing a pool costs them and what they give up.
Today they can do none of this.

**A pool wants cNIGHT holders behind it.**
A Cardano pool operator wants to compete for a Midnight committee seat when registered seats open, with cNIGHT backing as well as delegated ADA.
The operator needs a way to publish terms for cNIGHT backers and name the Midnight address for the pool's rewards.

**Everyone needs the numbers to be right.**
The holder who backed a pool, the pool, the protocol's maintainers, its governance, and any outside reviewer all depend on the same thing: that the amount of cNIGHT behind each pool in a Cardano epoch is a single agreed figure, and that what was paid out follows from it.
A holder wants to confirm their share was computed from their actual backing.
A pool wants to show that what each party received follows from the rules.
Governance wants to know the rules it set were the rules applied.
Today there is no such figure to check, and nothing is paid, so nothing can be reconciled.

## Goals

Five goals follow.
NIGHT held on Midnight and custodial operation of a backing are outside the scope of this problem statement.

### Decisions already taken

The following were settled while the first solutions were discussed, and this problem statement adopts them as constraints.
A MIP that departs from one of them must say so.

1. The backing must be identifiable on Cardano so Midnight can exclude backed units from DUST generation.
Backed cNIGHT must be held by a contract on Cardano.
2. The contract holding backed cNIGHT must be immutable.
No authority may change its terms to take a holder's funds.
3. Ending a backing takes a request and a fixed, published delay.
The delay keeps the cNIGHT locked through the last Cardano epoch for which it counts as backing.
A holder can choose a different Midnight-registered pool for the same locked cNIGHT, provided they have not started unbonding it.
The change takes effect in a later Cardano epoch.
4. A backer must be able to establish the pool's terms before they apply.
The pool's Cardano certificate must identify its margin and owners.
Its Midnight registration must identify its Midnight reward address and any fixed cost in NIGHT per Cardano epoch.
These two declarations must provide all the pool's terms for cNIGHT backing.
ADA that a listed owner delegates to their own pool counts as the pool's pledge.
cNIGHT that the owner uses to back that pool counts on the same basis as cNIGHT from any other holder.
5. Cardano is the source of ADA delegations, holders' declarations of cNIGHT backing, pool registrations for Midnight, and the reward terms each pool declares.
6. cNIGHT backing must count when registered pools compete for committee seats, while the weight that governance gives cNIGHT backing is above zero.
Delegated ADA must count too, while the weight that governance gives delegated ADA is above zero.
How many seats are open to registered pools is outside the scope of this problem statement.
7. A holder must be able to authorise backing with a Cardano key or script credential and to back more than one pool with the same credential.
8. A holder's cNIGHT can count only toward the pool they chose, and only for a Cardano epoch in which that pool qualifies under both the Cardano and Midnight registration rules.
A later retirement on Cardano does not undo backing already counted for that epoch.
9. A backer must be able to designate the Midnight address for any rewards attributable to their backing.

### Goals

1. **A holder can back a pool registered for Midnight with cNIGHT.**
The action is taken from Cardano with Cardano transactions.
What it costs the holder is published before the backing starts.
No one else can take or move the cNIGHT.
2. **A pool can be backed with cNIGHT.**
What a pool registered for Midnight offers its cNIGHT backers is published before it applies.
A pool's backing is measured regardless of the ADA delegated to it.
3. **The backing is a fact of Midnight.**
For any Cardano epoch, every node derives the same cNIGHT total behind each pool from Cardano state Midnight observed, by a published rule.
The total is in cNIGHT.
Each backer's part of that total is derivable from the same data.
Anyone can reproduce both.
4. **Backing counts in committee selection.**
When Midnight selects registered pools for committee seats, delegated ADA and cNIGHT backing each count while the weight that governance gives it is above zero.
While the weight that governance gives cNIGHT backing is above zero, a registered pool can be selected with cNIGHT backing alone.
For each Cardano epoch, anyone must be able to determine from published rules and values how delegated ADA and cNIGHT backing contributed to each registered pool's selection weight.
Slot allocation and reward distribution can each use the backing under their own rules.
5. **ADA delegators choose their reward address.**
An ADA delegator must be able to choose the Midnight address for any rewards from delegating ADA to a Midnight-registered pool.
The delegator can make that choice without staking cNIGHT.

### Invariants

Whatever the solution, the following hold.
A unit of cNIGHT does one job: while it backs a pool it generates no DUST, and a holder chooses, per unit, between the two.
Backed cNIGHT is never moved, reduced or redirected by the protocol; only the holder, or an authorisation the holder granted, can move it.
A holder can start ending a backing at any time, and any delay before the cNIGHT is free again is published.
Backing a pool confers no governance vote and requires none.

### Success criteria

A solution must meet the constraints in “Decisions already taken”, preserve the invariants, and satisfy each of the following testable criteria.

1. A holder can start, change and end backing through Cardano transactions.
The protocol must require no approval beyond the authorisation the holder chose for that backing.
2. No part of the backed cNIGHT can be moved without the holder's authorisation or one the holder granted.
3. Before backing a pool, a holder must be able to estimate the transaction fees and determine how much ADA they must deposit.
The published terms must explain when the deposit is released, how long withdrawal of cNIGHT takes, and how locking cNIGHT affects DUST generation.
After the published delay, the holder can withdraw under the authorisation rules they chose for the backing.
The full amount of locked cNIGHT must go to the Cardano return address the holder designated.
4. For any Cardano epoch, each unit of cNIGHT is counted toward at most one pool.
5. A backing can name any pool registered for Midnight.
A pool's backing is measured whether or not ADA is delegated to it.
If the chosen pool is ineligible for a Cardano epoch under decision 8, that backing counts for no pool in that epoch.
After a pool retires on Cardano, a holder can still verify the same amount of cNIGHT counted toward that pool for an epoch in which it qualified.
6. For every Cardano epoch beginning with the first for which cNIGHT backing can count, anyone must be able to calculate from Cardano data and the published rules how much of each backer's cNIGHT counted toward each pool.
Those amounts and their per-pool totals must match Midnight's record for that epoch.
7. Calculating each Cardano epoch's backing totals must be possible without scanning the entire Cardano UTxO set.
A one-time rebuild may scan it.
8. Anyone must be able to check how much cNIGHT counted toward a chosen pool in a given Cardano epoch without having to examine the backing of other pools.
9. Once the randomness used to select a Cardano epoch's Midnight committees is known, a holder can redirect their cNIGHT backing only for a later Cardano epoch.
After creating or redirecting backing on Cardano, a holder can use their transaction and the published rules to determine the earliest Cardano epoch in which that backing could count toward the chosen pool.
10. A backing declaration or change that lacks the holder's authorisation is not counted.
11. For every Cardano epoch beginning with the first for which cNIGHT backing can count, anyone must be able to verify how much cNIGHT counted toward each pool and each backer's share of that total.
This ability must not expire.
12. What a pool offers its cNIGHT backers is visible before it applies, and a change to it applies only from a later Cardano epoch.
13. Whenever Midnight selects registered pools for committee seats, and while the weight that governance gives delegated ADA is above zero, increasing delegated ADA, with cNIGHT backing held constant, must be capable of increasing a registered pool's selection weight.
While the weight that governance gives cNIGHT backing is above zero, increasing cNIGHT backing, with delegated ADA held constant, must be capable of increasing it too, and an otherwise eligible pool with cNIGHT backing and no delegated ADA can receive a committee seat.
14. A cNIGHT backer can choose the Midnight reward address for their backing.
An ADA delegator can choose the Midnight reward address for their delegation to a registered pool without staking cNIGHT.
In each case, Midnight recognises the chosen address as the destination for any rewards attributable to that backing or delegation.
15. cNIGHT can generate DUST only if it is covered by a valid DUST registration and is not locked for staking.

## Expected Outcomes

A holder of cNIGHT can back one or more pools registered for Midnight, change a pool while keeping the cNIGHT backed, and end a backing on published terms.
No one else can move the backed cNIGHT; the holder can, after a published delay from their request to end the backing.
cNIGHT generates no DUST from the moment it is committed to a pool until it is back in the holder's hands, including any time spent waiting for withdrawal, and the holder's unbacked cNIGHT can generate DUST as today (if it's registered for DUST generation).
Whether and what the backing earns follows from the reward rules that consume it. This document makes the backing available to them and promises nothing about their rules.

A pool registered for Midnight can be backed with cNIGHT, with or without ADA delegated to it, and can state what it offers its cNIGHT backers, who see it before it applies to them.
Its cNIGHT backing counts toward committee selection.
What it earns depends on the reward rules.

Every party can check the numbers.
For any Cardano epoch, the cNIGHT behind each pool, and each backer's part of it, is a fact of Midnight that every node agrees on and anyone can reproduce.
A consumer that publishes its rule can be checked against it.

Midnight has a second quantity it can measure, in cNIGHT and read from Cardano, beside the ADA it observes already.
Slot allocation and reward distribution can draw on it under their own rules.

## Open Questions

**Must a pool hold stake of its own, and is cNIGHT behind one pool capped?**
Cardano's saturation covers ADA only, so nothing caps the cNIGHT behind one pool, and nothing requires a pool to back itself.
Both are tokenomics decisions this document records and does not make.

**If Midnight adopts a new staking contract, must otherwise eligible cNIGHT backing in the old contract continue to count without any action by the holder?**

## Recommended MIPs

*NIGHT Staking on Cardano*, by MicroProofs, proposes a way for holders to back Cardano pools with cNIGHT, for that backing to count in Midnight committee selection, and for ADA delegators to choose a Midnight reward address.
[Pull request 421](https://github.com/midnightntwrk/midnight-improvement-proposals/pull/421)

## References

- Midnight tokenomics and incentives whitepaper, May 2026, version 1.81. [PDF](https://45047878.fs1.hubspotusercontent-na1.net/hubfs/45047878/Midnight-Tokenomics-And-Incentives-Whitepaper.pdf). Block producer selection in proportion to delegated ADA; the Reserve and the block reward rule, the documented model under which rewards are paid on Midnight; NIGHT generating DUST.
- NIGHT MiCA white paper, edition not stated in the copy consulted. [PDF](https://45047878.fs1.hubspotusercontent-na1.net/hubfs/45047878/NIGHT%20MiCA%20White%20Paper.pdf). Anticipates "staking mechanics" and expects the reward split "to be extended as NIGHT staking is introduced".
- FinDaS, *Midnight block rewards proposal*, draft v0.02, 6 November 2024, section “Single $NIGHT function”. Each unit of staked NIGHT can be eligible for staking rewards or generate DUST. It cannot do both at once.
- MPS-0034, Native NIGHT Staking on the Midnight Network: the problem for NIGHT held on Midnight, which this document leaves to it.
- [MPS-0019, Block Production Rewards in NIGHT](mps-0019-block-production-rewards-night.md). Covers how pool operators can estimate, verify, and claim Midnight block rewards.
- [MPS-0030, Decentralization Through Large-Scale Validator Participation](mps-0030-consensus-decentralization.md). Covers the security and network requirements for a larger, permissionless validator set.
- [NIGHT Staking on Cardano](https://github.com/midnightntwrk/midnight-improvement-proposals/pull/421), by MicroProofs. Open question 1 covers pledge and saturation.

## Acknowledgements

- Jon (luminight99)
- Kasey White (microproofs)
- Bob Blessing-Hartley (bobblessinghartley)

To be confirmed with the contributors before submission.

## Copyright

This MPS is licensed under CC-BY-4.0.
