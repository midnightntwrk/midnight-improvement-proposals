---
MIP: "xxxx"
Title: Native NIGHT Block Production Rewards: Cardano Reserve Release
Authors:
  - "Bob Blessing-Hartley (bobblessinghartley)"
  - "MicroProofs"
Status: Draft
Category: Core
Created: 2026-10-26
Requires: mip-xxxx-native-night-block-rewards, mip-xxxx-night-staking-on-cardano
Replaces: MIP-0024
License: Apache-2.0
MPS: MPS-0019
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

This MIP is one of three written as parts of one solution: NIGHT Staking on Cardano (the staking
MIP), Native NIGHT Block Production Rewards: Accrual and Claims (the rewards MIP), and Native NIGHT
Block Production Rewards: Cardano Reserve Release (this document). The three are meant to be
reviewed and accepted together. The order in which they become Active is set by their acceptance
criteria.

## Abstract

This proposal defines how NIGHT reserved on Cardano is released to back native Midnight block
rewards, without Cardano learning anything about Midnight. The Cardano Reserve contract releases
NIGHT from the Cardano Reserve state (`C.R`) into the protocol-locked state (`C.L`) on a fixed
timer: once each release interval of POSIX time has ended, it releases a fixed fraction of what
remains, the published reward curve's maximum draw for that interval. The release factor and the
release interval are constants of the Reserve logic, and the logic is frozen within a stated window
after activation, so the release schedule is permanent.

Midnight mirrors each stable release through its existing bridge, which moves the same amount from
its Reserve into its block-reward pool, and records it as a `ReserveReleaseObservationV1`. That
record is the interface between this proposal and the rewards MIP, which settles rewards out
of the pool and never beyond what has been released. Released NIGHT that no eligible block has yet
drawn stays protocol-locked on both chains.

This proposal specifies the release schedule and its arithmetic, the Cardano release transition, the
release destination and its classification, the observation record, the freeze, the bounds for a
later handover of release timing to Midnight, operational funding, public evidence, and migration.
Reward calculation, settlement, the Midnight supply invariant and the halt rules are specified by
the rewards MIP, which consumes the observation record.

## Motivation

NIGHT is native on both Cardano and Midnight. During the initial Reserve-control phase, the
Cardano Reserve holds the authoritative uncirculated supply while Midnight pays native rewards.
The published tokenomics requires Midnight to observe Cardano releasing Reserve tokens before the
corresponding Midnight NIGHT becomes protocol-unlocked, and states that the cross-chain invariants
"hold even when Cardano cannot observe Midnight". It describes this stage as mirroring: "Cardano
releases block rewards. Observing this, Midnight would then move the corresponding number of tokens
from M.R to M.U."

Releasing exactly what Midnight has earned would require Cardano to know what Midnight has earned.
That means proving Midnight state to a Cardano contract through a light client, a proof pipeline
and a funded data pump, and it makes the Cardano Reserve trust Midnight's committee for every
release. Cardano needs none of that if the Reserve releases on a timer that can never fall behind
what Midnight can earn. Midnight then enforces exactness on its own side: it settles rewards only
out of released NIGHT, and only as far as its blocks have earned them.

The published curve gives such a timer. Each eligible block draws a fixed fraction `R` of the
outstanding reward Reserve, each branch of Midnight has at most one block per slot, and `R` is the
annual rate `R_a` divided by the blocks per year. So in an interval lasting a fraction `t` of a
year, Midnight can draw at most the fraction `R_a * t` of what was outstanding, under the conditions
stated in **Release schedule**. A Cardano release of that fraction of its own remaining reward
Reserve, once each interval has ended, therefore covers Midnight's earnings. It is also bounded:
Cardano never releases more than the curve allows for the time elapsed.

The NIGHT MiCA white paper commits to such a fixed rate: the reward parameters are "included in the
code of the Reserve smart contract, which will operate autonomously once deployed", and "the base
distribution rate is a system constant" (section H.5). This proposal implements that literally: the
rate is a constant of the Reserve logic, and the logic is frozen.

A release based only on elapsed time runs ahead of rewards actually earned during missed slots and
slots held by ineligible producers. This proposal accepts that timing difference, makes it public,
and keeps it from affecting the reward calculation. Delayed release remains a visible liveness
failure rather than a monetary ambiguity.

## Specification

### Normative language

The key words MUST, MUST NOT, SHOULD and MAY are to be interpreted as described in BCP 14
([RFC 2119](https://www.rfc-editor.org/rfc/rfc2119),
[RFC 8174](https://www.rfc-editor.org/rfc/rfc8174)) when they appear in capitals.

### Normative sources and units

The normative sources are:

1. the NIGHT MiCA white paper notified on 2026-07-28, SHA-256
   `519e002f38574fa455cf9e763bd88abee4b50598ae6c0769484a2fcf0312258d` (to be confirmed against the
   Foundation's filed copy before `Proposed`); and
2. the Midnight Tokenomics and Incentives Whitepaper, version 1.81 (May 2026), SHA-256
   `04dfcc111ff81ba13354c90c04bb7114a79ab1f681dd89c077f825dd6436a97e` (to be confirmed as that of
   the approved edition before `Proposed`). The rewards MIP identifies the same edition on Midnight,
   in the `publication_hash` of the first reward-parameter version, which is read through the
   runtime API or the indexer.

If an implementation choice would contradict a representation about total supply, the Reserve,
reward source, token states, or the base reward, activation is prohibited until the accountable
Foundation, TGE, governance, and legal owners resolve the conflict in a published decision.

`STAR` is the smallest NIGHT unit, and one NIGHT is 1,000,000 STAR (the Midnight ledger's
`STARS_PER_NIGHT`). One unit of the NIGHT asset on Cardano is one STAR. Every value in this proposal
is an unsigned integer number of STAR, or of POSIX milliseconds. No consensus or contract
calculation uses floating point.

### Cardano state and the interface to Midnight

This proposal uses the six token states of the tokenomics whitepaper's section "Cross-chain token
invariants". Each is written as a chain and a state: `C` is Cardano and `M` is Midnight; `R` is in
reserve, `L` is protocol-locked and `U` is unlocked. This section uses:

- `C.R` is the NIGHT in the Cardano Reserve that is still to be released, and not in circulation;
- `C.L` is NIGHT protocol-locked on Cardano;
- `M.R` is Midnight's mirrored Reserve, its ledger `reserve_pool`; and
- `Q` is the cumulative NIGHT released by the Cardano Reserve contract (`cumulative_released_star`).

The Reserve contract maintains `C.R = initial_reward_reserve - Q`. Each release moves NIGHT from
`C.R` to `C.L` and nothing else. No transition in this proposal moves value from Midnight to Cardano,
and the Reserve contract reads nothing about Midnight.

The proposal produces, for each stable release, one `ReserveReleaseObservationV1` record on
Midnight (**Midnight observation**). The rewards MIP consumes those records as the released
NIGHT available to settle, and specifies the Midnight-side state, the cross-chain supply invariant,
and every halt and reconciliation rule. Those are not repeated here.

```mermaid
flowchart LR
    subgraph CAR["Cardano (this MIP)"]
        RES["Reserve logic<br/>once each release interval has ended<br/>releases release_delta<br/>C.R → C.L, Q grows"]
    end
    subgraph MID["Midnight"]
        subgraph BRI["Bridge (this MIP)"]
            OBS["Mirrors the stable release<br/>DistributeReserve: M.R → block_reward_pool<br/>records ReserveReleaseObservationV1"]
        end
        subgraph REW["Rewards (the rewards MIP)"]
            SET["Settlement<br/>out of the pool's unassigned balance"]
            CLM["Claim<br/>spendable NIGHT UTXO"]
            SET --> CLM
        end
        OBS --> SET
    end
    RES -- "release transaction,<br/>observed once stable" --> OBS
```

### Release schedule

The Reserve validator measures POSIX elapsed time. A Cardano script sees time only as the POSIX
bounds of its transaction's validity interval, and the validator checks those bounds against
interval ends computed in POSIX milliseconds. It knows nothing of Midnight's block time.

Releases cover consecutive *release intervals* of `release_interval_ms` milliseconds. The first
interval starts at the *anchor time*, `anchor_posix_ms`, and each interval starts where the previous
one ended.

The Reserve logic fixes a *release factor* `f = release_factor_n / release_factor_d`. It is the
smallest rational with the published denominator `release_factor_d` such that

```
f >= R_a * release_interval_ms / ms_per_year
```

where `R_a` is the annual base distribution rate derived from `pi` in **Tokenomics parameters** of
the rewards MIP, and `ms_per_year` is 31,536,000,000, the 365-day year from which the
whitepaper's `gamma` is derived. `f` is computed exactly off-chain and published with its
derivation, so the Cardano validator never evaluates anything but a product and a quotient.

The Reserve contract keeps `curve_remaining`, which starts at `initial_reward_reserve` and always
equals the reward NIGHT still in `C.R`. The release for an interval is:

```
release_delta   = min(curve_remaining, ceil(curve_remaining * release_factor_n / release_factor_d))
curve_remaining = curve_remaining - release_delta
```

**Coverage.** Once the release for an interval has been made, the cumulative release is at least the
cumulative draw of the blocks of any one branch of Midnight's chain up to the end of that interval.
This holds under four conditions on Midnight, none of which the Reserve logic checks:

1. each branch of Midnight's chain has at most one block per slot;
2. the per-block rate is `R = R_a / gamma`, where `gamma`, the rewards MIP's expected blocks per
   year, equals `ms_per_year / slot_duration_ms`;
3. the slot duration changes only at a release-interval boundary and only to a value that divides
   `release_interval_ms` (rewards MIP, **Tokenomics parameters**); and
4. reward calculation starts with the first block at or after the anchor time, with Midnight's
   outstanding Reserve equal to `initial_reward_reserve` (rewards MIP).

Conditions 1 and 2 are requirements of this proposal on Midnight; conditions 3 and 4 are rules of
the rewards MIP. The release factor depends only on `R_a` and `release_interval_ms`, so the Cardano
release never changes when Midnight's block time does. Appendix A gives the derivation.

**Undrawn release.** *Undrawn release* is the amount by which the release mirrored on Midnight
exceeds the cumulative draw of Midnight's finalized blocks (the rewards MIP's `L - D`, when
positive). It arises where slots pass without an eligible block: `curve_remaining` falls by the
clock, and Midnight's outstanding Reserve `B_o` falls only when an eligible block draws. `B_o` is
then the larger of the two, which makes later draws larger, so while eligible blocks keep being
produced almost all undrawn release is drawn later. Until then it is protocol-locked, and it can be
settled only against earned entitlements (rewards MIP, **Settlement gate and supply invariant**). A
small residual is never drawn: once `B_o * R` falls below one STAR, every draw floors to zero, so
`B_o` stops just below `1/R` STAR. That is about 62.6 NIGHT for six-second slots and the `R_a` =
21/250 that follows from the rewards MIP's recommended `pi`, and it changes with the slot duration.
The residual stays protocol-locked for good (Open Question 3).

Near exhaustion, the ceiling releases at least one STAR per interval while Midnight's floored draw
reaches zero. When `curve_remaining` is zero, no release is valid.

### Cardano Reserve release transition

The *Reserve contract* is three Plutus scripts. The *forever script* is never replaced. It is the
validator for spending the Reserve's UTXOs, and it allows a spend only in a transaction that
withdraws from the stake credential of the current Reserve logic. The *two-stage upgrade* keeps two
states, *main* and *staging*, each in a UTXO marked by its own token. Each state names the Reserve
logic by script hash (`logic`), an optional second script required with it (`mitigation_logic`), and
the scripts whose withdrawals authorize a change of the state (`auth` and, once set,
`mitigation_auth`). A change is written to staging and then copied to main, and each `mitigation_`
field can be set once. The *Reserve logic* is the script that the main state names in `logic`. It is
the validator for that withdrawal, it holds every rule of this section, and it is replaced by
changing that field. The first two scripts are deployed and are implemented in
`midnightntwrk/midnight-reserve-contracts` at commit `6310b16cad5bc5431a2dee9887545e1cf6ee4f79`
(`lib/forever/script.ak`, `lib/upgradable/two-stage-upgrade.ak`, `lib/upgradable/types.ak`,
`validators/reserve.ak`). This proposal replaces the Reserve logic.

The *forever address* has the forever script as its payment credential and no stake part. The
*forever NFT* is the one token of the forever script's own policy, with an empty asset name. It was
minted once, in a transaction that spent a fixed UTXO, so no second one can exist and it cannot be
burned.

The release factor, the release interval and every other value that defines the schedule are
constants compiled into the Reserve logic:

```
ReserveRewardConstants {
    initial_reward_reserve_star:     u128,
    release_factor_n:                u128,
    release_factor_d:                u128,
    release_interval_ms:             u64,
    anchor_posix_ms:                 u64,
    max_validity_window_ms:          u64,
    midnight_network_id:             bytes,
    release_destination:             credential,
}
```

The logic is also compiled with the NIGHT asset (its policy and name), the forever script's hash and
the policy of the two-stage upgrade. On the staging track of the two-stage upgrade, the logic reads
the forever script, the NIGHT asset and the destination from a test-only reference input,
`reserve_staging_params`; on the main track it uses the compiled constants.

The Reserve contract's datum stores only the state that changes:

```
ReserveRewardState {
    curve_remaining_star:            u128,
    cumulative_released_star:        u128,
    next_interval_start_ms:          u64,
    paused:                          bool,
}
```

The Reserve is the state UTXO and the NIGHT UTXOs at the forever address. The *state UTXO* holds ADA
and the forever NFT, with `ReserveRewardState` as its inline datum. A *NIGHT UTXO* holds ADA and
NIGHT. Neither holds any other token. The Reserve logic runs once for a transaction, in its
withdrawal, and the redeemer names the transition: `ReserveAction = Init | Release | Pause |
Unpause`. The Reserve logic's stake credential accepts its registration and no other certificate, so
no unregistration can block that withdrawal.

No transition of the Reserve logic changes a constant. The release rate changes only by replacing
the logic through the two-stage upgrade, and not at all once the logic is frozen (**Freeze**).
`max_validity_window_ms` bounds the width of a release transaction's validity interval.

Anyone MAY submit a release. The Reserve logic accepts it only if:

1. releases are not paused;
2. `curve_remaining_star` is greater than zero;
3. the transaction's validity interval is no wider than `max_validity_window_ms`, and its lower
   bound is no earlier than the end of the interval starting at `next_interval_start_ms`, that is
   `next_interval_start_ms + release_interval_ms`;
4. `release_delta` is calculated as in **Release schedule** with checked arithmetic;
5. the transaction's first three outputs are, in this order, the destination output, the NIGHT
   output and the state output. The destination output is at `release_destination` with no stake
   part, has an inline datum, and holds ADA and exactly `release_delta` of NIGHT and no other token.
   The NIGHT output is at the forever address and holds ADA and the NIGHT that remains and no other
   token. No other output is at the forever address or at `release_destination`, and the transaction
   spends no input at `release_destination`, so it reduces `C.R` by exactly `release_delta` and
   increases `C.L` by exactly the same amount. None of the three outputs carries a reference script,
   and the NIGHT output carries no datum;
6. the state output is at the forever address and holds ADA and the forever NFT and no other token,
   and its datum reduces `curve_remaining_star` and increases `cumulative_released_star` by
   `release_delta`, advances `next_interval_start_ms` by `release_interval_ms`, and changes no other
   field;
7. the transaction spends the state UTXO and one NIGHT UTXO, which holds ADA and NIGHT and no other
   token, and the NIGHT asset matches the compiled constants; and
8. no NIGHT or value is paid to the submitter from the Reserve: the NIGHT output and the state
   output each hold at least the ADA of their inputs.

The Reserve logic checks the outputs by their position, so a transaction builder and the bridge can
rely on the order of rule 5.

The rules leave three things to the submitter. Any UTXO at the forever address that holds only ADA
and NIGHT can be the NIGHT input of rule 7, including one that a third party sent there; the state
datum, not the choice of input, bounds what is released. The content of the destination output's
inline datum is not checked, and nothing in this proposal or the rewards MIP reads it. The ADA in
the destination output is provided by the submitter, in any amount the ledger accepts.

Each valid release transaction releases exactly one interval, the one starting at the spent state's
`next_interval_start_ms`. After an outage, the missed intervals are released by consecutive
transactions, in order, and none can be released before it has ended. Rule 3 ties every release to
elapsed POSIX time, so Cardano never releases more than the published curve's maximum for the time
that has passed. A release never distributes per-recipient rewards on Cardano.

The state datum bounds what the Reserve ever releases. The releases sum to the
`curve_remaining_star` that `Init` writes, which is `initial_reward_reserve`, and no release is
valid when it is zero. NIGHT at the forever address beyond that amount is never released: it stays
there for good and is no part of `C.R`.

No transition releases more than one interval's `release_delta`, and no transition, paused or not,
moves the remaining Reserve in bulk. The NIGHT MiCA white paper states that Reserve NIGHT "will not
be transferable except as block production rewards following the rules described in section H.5"
(section G.11).

### Release destination and classification

The destination is the credential of the illiquid circulation supply (ICS) validator, the
protocol-locked Cardano credential used by the native NIGHT cross-chain system. A test deployment
MAY configure another credential. The exact script hash, asset policy and asset name are activation
parameters published with the contract artifacts.

Release classification MUST positively identify the Reserve input, the Reserve validator, the NIGHT
asset, the continuing state datum, and the configured destination, and MUST find that no NIGHT
leaves the Reserve in the transaction but `release_delta` to that destination. Absence of metadata
is never sufficient to classify a transaction as a Reserve release. Wrong-script, wrong-asset,
ambiguous, or partially matching transactions are not releases. A spend of the Reserve that is not a
valid `Init`, release, pause, unpause, or published upgrade or freeze transition, and is not the
merge that precedes `Init` (**Backwards Compatibility Assessment**), is an unexpected Reserve spend,
which the rewards MIP treats as a halt condition.

### Mainnet reference values

The following mainnet values were observed on 2026-10-26. They are provisional: each MUST be
re-checked on Cardano when the constants of the Reserve logic are ratified (Implementation Plan,
step 1), and a value that has changed by then replaces the one shown here.

| Item | Observed value |
|---|---|
| NIGHT on Cardano | policy `0691b2fecca1ac4f53cb6dfb00b7013e561d1f34403b957cbb5af1fa`, asset name `NIGHT` (`4e49474854`) |
| Reserve forever script and forever address | `addr1w950c5zxn5fhwlauvpy3ssk287q0qlwz6e2zc4gaj62vaxsy3s9p0`, script hash `68fc50469d13777fbc60491842ca3f80f07dc2d6542c551d9694ce9a` |
| Reserve two-stage upgrade policy | `d24b012f7b2a99a671b7e1196847f183982d70db02ed37068e4e49e9` |
| Forever NFT | policy `68fc50469d13777fbc60491842ca3f80f07dc2d6542c551d9694ce9a` (the forever script), empty asset name, quantity 1 |
| State UTXO | `ddac4fc13e194185b39caea80ca00bb6d3d5b52155d8ff7a3896f8b344b2e2f2#2` |
| Reserve logic now installed, which this proposal replaces | script hash `bef22ae3cdf56cccce6b775af9782398c4a28dc9d6a68847f42c4dda` |
| `auth` of the Reserve two-stage upgrade | script hash `00d92f55c57d6d95f863202885e76304e6ef970767249413561b289c` |
| Reserve NIGHT | 6,000,000,000,873,988 STAR in UTXO `03b5d301678204ee48c7f93d3446fd4ad0427da6d1966e8d3df423c720657b0e#0`, unspent |
| Illiquid circulation supply (ICS) validator, the release destination | `addr1wyczfpxfnf5hvp36mrn655ye4k2cwluvlez6phx8jx46k6s2ttdaq`, script hash `302484c99a6976063ad8e7aa5099ad95877f8cfe45a0dcc791abab6a` |
| ICS two-stage upgrade policy | `8f2c043f857c6acb716d27d67e9cb609c9c9814b7d7b938d6c410733` |

The forever NFT, the state UTXO, the installed Reserve logic and `auth` are as given in the mainnet
address report of the contracts repository at the commit cited in **References**, not as observed on
2026-10-26.

The Reserve UTXO is the one from which Midnight's genesis set its `reserve_pool` to the same
6,000,000,000,873,988 STAR, and the amount equals the Reserve allocation in the tokenomics white
paper (25% of supply, including a 873,988 STAR Scavenger Mine remainder). The provisional
`initial_reward_reserve` is therefore 6,000,000,000,873,988 STAR. Midnight's current `reserve_pool`
has not been read directly, because no public interface exposes it; it remains at its genesis value
unless a `DistributeReserve` or `UnlockToReserve` system transaction has run, which MUST be
confirmed at the same ratification.

### Midnight observation

The existing bridge, `pallet-c2m-bridge`, already classifies a Cardano transaction that spends
inputs at the configured forever address as a Reserve transfer and answers it with a
`DistributeReserve` system transaction for the amount, moving it from `reserve_pool` to
`block_reward_pool`. This proposal keeps that flow as the way Midnight mirrors each release, so
`M.R` moves by exactly what `C.R` moved and `C.R = M.R` once every release is stable.

The bridge acts only after the Cardano transaction is stable under the active Cardano stability
rule. A Cardano reorganization before stability
moves nothing. The bridge MUST mirror a release only if all of the following hold:

1. it classifies the transaction positively as a release (**Release destination and
   classification**);
2. the released amount equals the `release_delta` that the bridge recomputes from the previously
   observed `curve_remaining_star` and the compiled constants; and
3. the interval released, which starts at the `next_interval_start_ms` of the state datum that the
   release spends, starts where the previously observed one ended.

For the first release, the previously observed `curve_remaining_star` is `initial_reward_reserve`,
and the interval starts at `anchor_posix_ms`. No other transaction is mirrored. A release whose
interval starts earlier than condition 3 requires is a duplicate or out of order, and is rejected
with no effect. A release whose interval starts later shows a gap, and a gap stops later mirroring
until the missing release is supplied. The bridge does not check the time of a release: release rule
3 does, on Cardano.

For every mirrored release the bridge stores in chain state, in the same block as its
`DistributeReserve`:

```
ReserveReleaseObservationV1 {
    cardano_transaction_id:       bytes32,
    reserve_input_reference:      ([u8; 32], u16),
    interval_start_ms:            u64,
    release_delta_star:           u128,
    cumulative_released_star:     u128,
    curve_remaining_star:         u128,
    cardano_block_hash:           bytes32,
    cardano_block_number:         u64,
    observed_at_midnight_block:   u64,
}
```

`curve_remaining_star` and `cumulative_released_star` are the values of the state datum after the
release. `interval_start_ms` is the start of the interval released, the `next_interval_start_ms` of
the state datum before the release. `reserve_input_reference` is a Cardano transaction id and output
index. The record is encoded with SCALE, with a leading version tag (**Versioning**). An
implementation may give the type another name; its fields, their order and its encoding are what
must match.

This record is the whole interface to the rewards MIP. Its sequence gives the released NIGHT
available to settle; how settlement consumes it, and what Midnight does if a release is later rolled
back, is specified there.

### Pause, upgrade, and freeze

The emergency pause may prevent new Reserve releases but cannot spend, redirect, confiscate, or
rewrite the Reserve and cannot invalidate already accepted releases. While paused, intervals keep
ending; after resumption they are released in order, so a pause delays claims but does not change
the schedule. Pausing is a safety action, not a recovery procedure; public monitoring MUST
distinguish it from normal operation.

A Pause and an Unpause need the withdrawal of the `auth` script that the main state of the two-stage
upgrade names and, once `mitigation_auth` is set there, the withdrawal of that script too. Each
changes only `paused`, and the state output is the transaction's first output. Both are possible
only before the freeze (**Freeze**).

Until the freeze, the two-stage Cardano governance procedure of MIP-0024's Reserve upgrade model
remains applicable, so defects found in production can be fixed by an ordinary upgrade. Before any
such upgrade, implementations MUST publish the new script hashes, state migration, audit evidence,
and rollback plan. An upgrade MUST NOT change the release schedule's constants unless `pi` has
changed, and a change of `pi` MUST be made before the freeze (**Freeze**).

### Freeze

The governance action that installs the reward Reserve logic MUST be followed, within 90 days of
`anchor_posix_ms`, by the governance action that freezes it: setting the two-stage upgrade's
`mitigation_auth` to the `always_fails` validator, so that no later upgrade of the Reserve logic and
no later pause of releases is possible. The freeze is a commitment of this MIP, not a later option.

Before the freeze, the following MUST be settled and published, because the freeze makes them
permanent:

- the release rate: `R_a`, derived from the `pi` the rewards MIP recommends, and the release
  factor and interval derived from it;
- the release destination;
- an empty `mitigation_logic` in the two-stage upgrade, because every spend of the Reserve needs its
  withdrawal while it is set; and
- an external audit of the logic with no unresolved critical or high findings, and legal
  confirmation that the frozen behavior is consistent with the notified disclosures.

If one of these cannot be settled within the window, releases MUST be paused until it is. Releases
MUST be unpaused before the freeze, because no transaction changes `paused` after it.

After the freeze, the Reserve logic is permanent and independent of governance. A Pause and an
Unpause need `mitigation_auth`, which the freeze sets to always fail, so no governance session can
pause releases after the freeze. A defect in the frozen logic is corrected only by a superseding MIP
that migrates nothing out of the frozen Reserve.

### Handover of release timing to Midnight

This proposal does not enact or schedule a handover; it limits what a later one can be. The release
schedule is permanent. The frozen logic has no path that transfers Reserve control to Midnight,
releases faster than the schedule, or releases the remaining Reserve in bulk. *Handover* means that
Midnight stops waiting to observe each release and computes the same schedule itself. The Cardano
Reserve keeps releasing on its frozen timer, unchanged and forever, and no NIGHT moves and no
Cardano contract changes at handover.

Let `Q(t)` be the cumulative release the frozen schedule allows by POSIX time `t`. Both chains can
evaluate it, because the schedule is defined in POSIX time. After a handover, each chain is bounded
by the schedule rather than by the other chain:

1. Cardano never releases early: `initial_reward_reserve - C.R <= Q(t)`. The Reserve logic enforces
   this from `Init`, with or without a handover.
2. Midnight never settles beyond the schedule: `initial_reward_reserve - M.R <= Q(t - delta)`, where
   `delta` is a settlement margin covering one release interval, `max_validity_window_ms`, and an
   allowance for keepers. Midnight enforces this locally, without observation. This bound applies
   only after a handover; the value of `delta` and Midnight's time source are for the later MIP.
3. The bridge invariant and the per-chain sums are unchanged: `C.U <= M.L`, and on each chain
   `R + L + U = S`, where `R`, `L`, `U` and `S` are the Reserve, the protocol-locked NIGHT, the
   unlocked NIGHT and the supply of that one chain.

The supply guarantee follows from 3 and Midnight's sum alone: `M.U + C.U <= M.U + M.L = S - M.R <=
S`. It uses neither cross-chain Reserve inequality, so it does not depend on how the two Reserves
compare. The earlier pair `C.R <= M.R` and `M.U <= C.L` still holds whenever Cardano's actual
release is less than `delta` behind `Q(t)`; if Cardano falls further behind, transfers from Midnight
to Cardano wait until a keeper catches up. What makes them wait is for the later MIP (Open Question
5). Before a handover, Midnight settles no more than it has observed, and Cardano releases no more
than `Q(t)`.

Undrawn release stays protocol-locked until it is settled against earned entitlements, and the final
residual stays locked for good (**Release schedule**). A handover unlocks none of it. The handover
itself is a change to Midnight only, specified by a later MIP that replaces the producer of the
rewards MIP's settlement gate with the computed schedule. The tokenomics whitepaper says ownership
of the Reserve "may" move from `C.R` to `M.R`; this proposal declines that flip and states why in
**Rationale**.

### Transaction fees and release liveness

Submitting a Cardano release transaction costs ADA. Anyone MAY submit a valid release with their own
ADA, and Reserve NIGHT is never used to reimburse a submitter. A funding pool that pays the fees of
valid release transactions MUST be operating before this MIP becomes Active (acceptance criterion
5); Appendix B describes it. Any party MAY act as a release keeper and submit the oldest unreleased
interval; the Reserve state's `next_interval_start_ms` makes one submission win and the others stop
retrying.

Operations MUST define and monitor:

- release lag, the number of ended intervals not yet released;
- minimum funding-pool ADA balance and refill owner;
- Cardano stability latency;
- the rewards MIP's settlement backlog and coverage status; and
- alert and pause procedures.

Operations MUST also publish a claimability objective: the number of Cardano epochs within which a
finalized entitlement normally becomes claimable, ratified with the Reserve logic. Under normal
operation it is at most one release interval, plus the Cardano stability window, plus the settlement
backlog. It is a service target, not a protocol rule. No transition may relax a release,
observation, or settlement check to meet it, and missing it triggers the alert and escalation
procedures above.

The keeper is not trusted for safety: it cannot change a release amount, interval or destination.
Failure delays claimability but does not change entitlement ownership or amount.

### Public query and evidence interface

The Midnight runtime API and the indexer, which also projects Cardano Reserve state and
transactions, expose batch-capable queries for:

- the compiled constants, the Reserve logic's script hash, and its freeze status;
- schedule state: `curve_remaining`, `Q`, the next interval to release, and release lag;
- each Cardano release transaction, Reserve input and output, destination, and stability status;
- each `ReserveReleaseObservationV1` and the `DistributeReserve` that mirrored it; and
- pause state and upgrades.

An indexer is a historical projection, not proof. A verifier using its own Cardano and Midnight
nodes MUST be able to reconstruct every release and observation from finalized public data.

### Versioning

The observation record carries version 1, denoted by the `V1` suffix of the type name and encoded as
a leading version tag, as in the rewards MIP, and unknown versions are rejected. The
constants and the datum of the Reserve contract carry no version, because the logic that reads them
changes only through the two-stage upgrade. A change to the schedule's meaning, release calculation,
destination classification, observation record, or denomination requires a superseding MIP; after
the freeze, it can change nothing in the frozen Reserve logic.

## Rationale

A scheduled release is chosen because it needs no knowledge of Midnight on Cardano. No light
client, proof, or committee is trusted for Reserve movement, and the Reserve contract checks only
its own state and Cardano's clock. Supply safety rests on a rule Midnight enforces itself: it settles
only out of released NIGHT, and never more than has been earned.

Releasing the curve's maximum for each elapsed interval guarantees coverage, so under normal
operation release never holds back an earned reward for longer than one interval plus Cardano
stability. Computing the release from Cardano's own `curve_remaining`, with a fixed factor and one
ceiling per interval, keeps the on-chain arithmetic to a multiplication and a division.

The release rate is a constant, not a governed parameter. The NIGHT MiCA white paper calls the base
distribution rate "a system constant" placed in the Reserve contract's code, and leaves
"monetary-policy parameters" outside the scope of today's governance authorities (sections H.5 and
G.3). Unless `pi` changes, the release on Cardano never needs to change: a change of Midnight's slot
duration rescales `R` so that `R * gamma = R_a` still holds, and the Cardano release, measured in
POSIX time and derived from `R_a`, does not move. A staged-policy mechanism would have let Cardano
governance raise the rate at any time, including after a freeze, because staging is a transition the
frozen validator would still accept.

The freeze is committed rather than permitted. Its purpose is to keep a rogue governance session
from locking the Reserve for good. While the logic is upgradable, the governance keys can replace it
or pause releases without end, and they are the attack surface for a quarter of the NIGHT supply.
The freeze removes both powers: an upgrade, a Pause and an Unpause each need `mitigation_auth`,
which always fails after it. The window before the freeze lets the release run in production while
defects can still be fixed by an ordinary upgrade.

The two Reserves are not moved in one transaction because Cardano and Midnight are separate ledgers
with no shared commit. The protocol fixes the order instead. Cardano moves value first, from `C.R`
to `C.L`; Midnight mirrors it only after observing that transaction stable, moving the same amount
from `M.R` into its protocol-locked block-reward pool. The cross-chain invariants `C.R <= M.R` and
`M.U <= C.L` bound in one direction only, so they hold in every state between the two steps, and the
gap costs only latency. Mirroring keeps `M.R` equal to `C.R` once every release is stable, as the
whitepaper describes, and the pool's own balance records what has been released and not yet settled,
so no separate release-credit counter is needed.

The cost of the schedule is undrawn release. While permissioned producers, which earn nothing, or
missed slots account for a share of slots, roughly that share of each release is not drawn when it
is released. It sits in `block_reward_pool`, credited to no one, protocol-locked, and is almost all
consumed later, because Midnight's larger outstanding Reserve makes later eligible draws larger.
Open Question 3 asks whether that is acceptable.

### Handover: the whitepaper's flip, or timed release forever

The tokenomics whitepaper describes a handover in which "ownership of the Reserve tokens may move
from C.R to M.R, allowing Midnight to control the release of reward tokens", with the invariants
flipped to `M.R <= C.R`, `C.U <= M.L`, and `M.U <= C.L + (C.R - M.R)`. This proposal specifies
timed release forever instead:

| | The whitepaper's flip | Timed release forever (this MIP) |
|---|---|---|
| Who sets the release rate after handover | Midnight governance | The frozen Cardano timer, computed identically on Midnight |
| Cardano must observe Midnight | Yes, through a bridge that is not designed | No |
| Invariants | Flip at handover | Each chain bounded by the schedule; no flip |
| Undrawn residual | Must be unlocked at once to reach the flip | Stays locked |
| Cardano contracts at handover | Must change | Unchanged |

The flip needs Cardano to verify Midnight state, which is the bridge this proposal rejects for
releases. It cannot be reached from this design without a bulk release: switching from `C.R <= M.R`
to `M.R <= C.R` needs a moment where `M.R = C.R` with nothing undrawn, and undrawn release grows with
every unrewarded slot. It would also move the release rate out of the Reserve contract's code,
which the MiCA white paper says it is in. Timed release forever needs none of this, keeps the frozen
Cardano timer protecting NIGHT on Cardano, and leaves Midnight free to stop waiting for observation.
The whitepaper says the flip "may" happen, so declining it contradicts nothing published.

A bulk release, moving the remaining Reserve to `C.L` in one transaction, is ruled out under either
option. Before a flip, it forces Midnight either to put the whole remaining Reserve into circulation
at once or to leave `M.R` above `C.R` by that amount forever, after which the cross-chain invariants
detect nothing. After a flip, it breaks `M.R <= C.R` outright. In both cases `C.L` would hold the
whole remaining Reserve backing nothing on Midnight, and the MiCA white paper permits Reserve NIGHT
to move only as block production rewards.

### Relationship to MIP-0024

MIP-0024 correctly identifies that Cardano cannot directly observe Midnight production, that
Reserve release transactions need funded automation, and that Cardano contract exposure must be
bounded. This proposal reuses its funded submission with `max_fee`, positive state-machine
validation, Cardano finality analysis, two-stage Reserve upgrade model, audit requirements, and
operational monitoring concerns.

Its release transition cannot be reused unchanged. MIP-0024 releases a time-based worst-case amount
from `C.R` into a Cardano-unlocked rewards pool (`C.U`) so batchers can pay Cardano virtual
accounts, and proves Midnight state to Cardano through MIP-0023. Native Midnight rewards instead
require backing to move from `C.R` to `C.L`, which Midnight mirrors from `M.R`. This proposal keeps
a time-based release, makes it an exact per-interval curve calculation with constant parameters, and
has no Cardano recipient pool, batcher, virtual account, distribution fee, epoch fold, or MIP-0023
dependency.

Because MIP-0024 is already `Proposed`, this redesign should not be introduced as an unreviewed
substantive edit to it. MIP-0024 is recorded as Superseded only when both this proposal and the
rewards MIP are accepted (see **Backwards Compatibility Assessment**).

This proposal and the rewards MIP are split at one interface, the observation record. This proposal
holds what becomes permanent at the freeze, the rules by which Midnight's bridge mirrors a release
and the record it stores, and the bounds for a later handover. The Cardano contract maintainers can
audit and approve the Reserve logic from this proposal; the bridge rules are Midnight runtime rules
and need a runtime upgrade. Everything in the rewards MIP stays changeable by Midnight runtime
upgrade, and a handover replaces only the producer of its settlement gate.

Alternatives rejected are:

- **Exact cumulative checkpoints proven through MIP-0023:** releases exactly what has been earned,
  but Cardano must verify Midnight state, which adds a light client, a proof pipeline, a funded
  data pump, and trust in Midnight's committee for every Reserve movement. A compromised committee
  could release up to the curve's maximum anyway.
- **One release up front:** needs no schedule, but exposes the whole released amount if Midnight is
  compromised and empties the Cardano Reserve in one step, and contradicts the MiCA white paper.
- **Governed or staged release parameters:** let Cardano governance change the release rate,
  including after a freeze, contrary to the MiCA white paper's "system constant".
- **Settlement-driven Reserve movement on Midnight:** moving `M.R` only when settlement pays, with a
  separate release-credit counter, collides with the existing bridge, which already mirrors each
  release; it drains `reserve_pool` twice per release and makes the two Reserves drift apart.
- **Release a fraction of the curve's maximum:** reduces undrawn release, but can fall behind
  earnings, so claims could wait indefinitely. It remains an option under Open Question 3.
- **Let Midnight settle without Cardano release:** violates the Cardano-control-phase supply gate.
- **Use missing metadata to identify a release:** permits unrelated or adversarial transactions to
  be misclassified.
- **Pay recipients on Cardano:** does not deliver native Midnight NIGHT and duplicates allocation,
  batching, and claim infrastructure.
- **Add a reward-specific signer federation:** makes Cardano trust signers about Midnight state,
  which this proposal avoids entirely.

## Path to Active

### Acceptance Criteria

This MIP produces the observation record that Native NIGHT Block Production Rewards: Accrual and
Claims consumes. It depends on that MIP: `R_a` is derived from `pi` there, the slot-duration rule
that coverage rests on is a rule there, and that MIP handles a rollback after mirroring and an
unexpected Reserve spend. It requires the staking MIP because the three MIPs are accepted together.
Its release starts at `anchor_posix_ms`, which is ratified together with the rewards MIP's
activation.

This MIP may move from Accepted to Active only when:

1. The MiCA and tokenomics editions and digests are confirmed as **Normative sources and units**
   requires; and the initial Reserve, `pi` and `R_a`, the release interval and release factor with
   their derivation, the mainnet reference values as re-checked, with Midnight's `reserve_pool`
   confirmed equal to the initial Reserve, and normative vectors are published and approved.
2. The deployed Cardano validator releases exactly `release_delta` per ended interval, in order,
   never before the interval ends, to the configured protocol-locked destination, and has no
   transition that changes a constant or releases in bulk.
3. Midnight's bridge mirrors each release as **Midnight observation** requires.
4. No transaction is mirrored other than as **Midnight observation** allows. A release that is
   rolled back after it was mirrored is handled by the rewards MIP (**Halt and reconciliation**).
5. The release keeper, dedicated funding pool, fee cap, pause path, and monitoring are operational
   and exercised.
6. The Reserve logic and the bridge's release path pass independent security audit with no
   unresolved critical or high findings.
7. A public test network completes at least two full Cardano epochs, a Cardano rollback exercise,
   and a keeper outage followed by catch-up release, with published results.
8. The freeze governance action is prepared, and its preconditions and the 90-day window are
   recorded in the activation decision.
9. Foundation/TGE, economics, governance, security, and counsel record approval that the deployed
   state machine, including undrawn release and the freeze, conforms to the notified and published
   disclosures.

### Implementation Plan

1. Ratify source documents, the re-checked mainnet reference values, `pi` and the derived release
   interval and factor, destination, stability rule, fee caps, and operational owners.
2. Implement and audit the Cardano Reserve validator with compiled constants and exact positive
   release classification.
3. Extend the bridge's Reserve-transfer handler with release recomputation, ordering, and the
   observation record.
4. Implement public query surfaces, indexer projections, the release keeper, funding pool, and
   monitoring.
5. Run golden-vector, property, adversarial, migration, rollback, and end-to-end tests.
6. Deploy to a public test network, exercise operations and upgrade, publish results, and resolve
   audit findings.
7. Activate through the coordinated governance procedure, monitor every release through the
   initial production period, and freeze the Reserve logic within the window.

## Backwards Compatibility Assessment

This proposal changes the Cardano Reserve validator and extends the bridge's existing Reserve-transfer
handler on Midnight. It requires a Cardano governance action to install the logic, a second one to
freeze it, and a Midnight runtime/node upgrade. It requires no Midnight-to-Cardano bridge.

Together with Native NIGHT Block Production Rewards: Accrual and Claims
(`mip-xxxx-native-night-block-rewards.md`), this proposal supersedes MIP-0024: the companion
proposal replaces its Cardano payout location and delivery state machine, and this proposal replaces
its Reserve release flow. Neither proposal supersedes MIP-0024 alone, and MIP-0024 is recorded as
Superseded only when both are accepted.

Existing circulating NIGHT, ordinary cross-chain transfers, DUST generation, and user-held NIGHT
UTXOs are unchanged. Existing Reserve state must be migrated into `ReserveRewardState` without
changing its NIGHT amount, and that amount MUST equal `initial_reward_reserve`. The migrated state
starts with `curve_remaining_star` equal to `initial_reward_reserve`, `cumulative_released_star`
zero, `next_interval_start_ms` equal to `anchor_posix_ms`, and `paused` false. The `Init` transition
writes this state. It does not read the datum that the state UTXO held before. It reads the NIGHT
UTXO as a reference input, and that UTXO must hold ADA and exactly `initial_reward_reserve` of NIGHT
and no other token. Before the reward Reserve logic is installed, the merge of the current Reserve
logic gathers the Reserve's NIGHT into that one UTXO. `Init` runs once for each track of the
two-stage upgrade, main and staging: the Reserve logic's own policy mints the two init tokens,
`main` and `staging`, in one transaction that spends a one-shot seed UTXO, and `Init` burns the
token of its track.

The bridge's handling of Reserve transfers keeps its positive classification by Reserve-validator
input. Classification based on absent metadata is not reused.

The native-rewards feature remains disabled if the Cardano migration, destination, or bridge path is
missing or mismatched. A partially deployed system therefore fails closed rather than releasing or
settling reward NIGHT.

## Security Considerations

**Supply conservation.** Checked arithmetic, cumulative counters, positive release classification,
and Cardano stability bound the Reserve's movement. No transition mints NIGHT.

**No trust in Midnight on Cardano.** The Reserve contract accepts no statement about Midnight. A
compromise of Midnight consensus or its committee cannot release Reserve NIGHT on Cardano.

**Governance keys.** No transition changes the release rate. Until the freeze, holders of enough
Technical Authority and Council keys could install different Reserve logic through the two-stage
upgrade; the freeze within 90 days removes that path permanently. After it, no governance action
changes the Reserve logic, and none pauses or unpauses releases.

**Compromised keeper.** A submitter can delay or censor its own submissions but cannot change a
release amount, interval, or destination. Other keepers and permissionless submission provide a
fallback.

**Clock.** Rule 3 requires the lower bound of the transaction's validity interval to be no earlier
than the interval's end, so no release can be made before its interval ends; the width bound keeps
the transaction's time meaningful. Coverage depends on each Midnight branch having at most one block
per slot and on Midnight changing slot duration only as **Release schedule** requires; Midnight
clock drift ahead of Cardano's would delay claims, not unlock unbacked NIGHT.

**Replay and omission.** On Cardano, release rules 3 and 6 make every valid release the release of
the next interval, so none is repeated, skipped or taken out of order. On Midnight, the bridge
mirrors a release only under the conditions of **Midnight observation**, which cover a duplicate,
an out-of-order release and a gap. The Reserve logic carries the Midnight network identifier.

**Forks and stability.** The bridge acts on a release only once it is stable on Cardano
(**Midnight observation**). Exceptional rollback after mirroring is handled by the rewards MIP's
halt rules.

**Bridge misclassification.** A release is recognized only through the positive classification of
**Release destination and classification**. Missing metadata is never evidence.

**Bulk release.** No transition releases more than one interval, so the remaining Reserve cannot be
moved into `C.L` at once, where it would back nothing on Midnight and be guarded only by the
bridge's withdrawal policy.

**Operational depletion.** Keeper ADA and release lag are monitored. Exhausting ADA delays release
but cannot redirect or change rewards. The per-block draw floors a fraction of `B_o`, so it falls
to zero once `B_o * R` is below one STAR; about `1/R` STAR of released NIGHT then stays undrawn.

## Implementation

The expected components are:

- **Cardano Reserve contracts:** scheduled release with compiled constants, exact release delta,
  continuing state, positive destination classification, pause, migration, freeze, and the funding
  pool (Appendix B). The reserve-contracts spike (`midnightntwrk/midnight-reserve-contracts`, branch
  `block-rewards-validators`) already keeps the release factor and interval as compile-time
  constants.
- **Midnight runtime/node:** the bridge's Reserve-transfer handler, extended with release
  recomputation and the observation record; public APIs.
- **Release keeper:** interval tracking, funded submission, confirmation tracking, retries, and no
  custody of Reserve NIGHT.
- **Indexer and explorer:** release, observation, and freeze history.
- **Operations:** dashboards, alerts, runbooks, ADA funding, incident response, and audit evidence
  retention.

No implementation code belongs in the MIP repository. Component repositories link their changes to
the assigned MIP number.

## Testing

Testing includes:

- golden vectors for the release factor derivation, release amounts over many intervals,
  denomination, rates, and cumulative arithmetic;
- property tests for coverage under every pattern of eligible, ineligible and missed slots, and for
  every slot duration that divides the release interval;
- differential release reconstruction by an implementation outside the runtime;
- on Cardano, a release before its interval has ended, a release that skips an interval, and a
  release of a wrong amount, each refused by the release rules; on Midnight, a duplicate and an
  out-of-order release, each rejected, a gap, which stops later mirroring, a wrong amount, and a
  transaction that fails classification (**Midnight observation**); and wrong-network releases;
- exhaustion of `curve_remaining`, overflow, and boundary rounding;
- Cardano forks before stability;
- wrong script, asset, datum, destination, metadata, or Reserve input;
- a release whose first three outputs are in another order, or with a second output at the
  destination or at the forever address;
- one other token in the NIGHT input, the NIGHT output, the state output or the destination output
  of a release;
- validity intervals that are too wide or start before the interval ends, which Cardano must reject;
- attempts to release more than one interval, or the whole Reserve, which Cardano must reject;
- keeper censorship, outage, catch-up of many intervals, fee exhaustion, and competing
  permissionless submissions;
- pause, resume, Cardano contract migration, the freeze transaction, and an upgrade, a pause and an
  unpause attempted after it, each of which must fail;
- a pause or an unpause without the `auth` withdrawal, or without the `mitigation_auth` withdrawal
  once it is set, each of which must fail;
- an `Init` whose NIGHT reference input holds another amount or one other token, and an `Init` run a
  second time on one track, each of which must fail;
- the bridge mirroring each release exactly once, and never a release it cannot recompute; and
- end-to-end release, stable observation, native settlement, and claim.

## Open Questions

These questions need a decision from the Foundation, governance, or counsel rather than further
specification. Each names who decides and what it blocks.

### 1. Who may change the Reserve contract's parameters and logic

*Resolved by the current MiCA white paper.* The edition notified on 2026-07-28 says the Reserve
contract's parameters "may not be amended except via the applicable governance mechanics for the
Midnight network" (section H.5), keeps "the base distribution rate is a system constant", and lists
"monetary-policy parameters" among the elements outside the federated governance committee's current
scope, for a future decentralized on-chain governance system (section G.3). This MIP therefore
adopts option (b) of the earlier draft: the monetary parameters are constants, and no governance
action changes them; only the emergency pause remains, and only until the freeze. Logic upgrades
before the freeze fix defects only.

### 2. Which MiCA document is normative

*Resolved, pending confirmation.* **Normative sources and units** cites the edition notified on
2026-07-28 by date and SHA-256 digest. The Foundation must confirm the digest against its filed
copy and supply a stable URL. Decides: Foundation and counsel. Blocks: `Proposed`.

### 3. Undrawn release

While permissioned producers or missed slots account for a large share of slots, a similar share of
each release is undrawn when it is released, and sits in Midnight's `block_reward_pool` unassigned.
The difference is consumed over time, but it can be large early on. Options: (a) accept it and
disclose that it is protocol-locked until settled (proposed); (b) release a fraction of the curve's
maximum, which reduces the difference but gives up coverage (**Release schedule**), so claims wait
whenever earnings outrun release, and the rewards MIP halts settlement when coverage fails; or (c)
activate scheduled release only once reward-eligible producers hold most slots, which moves the
anchor time, where reward calculation also starts, so rewards start later too. The residual of about
`1/R` STAR that is released but never drawn stays protocol-locked, and no event unlocks it. Decides:
Foundation, economics owner, and counsel. Blocks: `Proposed`.

### 4. Release interval and precision

`release_interval_ms` trades Cardano transaction cost against claim latency: a shorter interval
costs more ADA per year, a longer one delays claims. The denominator `release_factor_d` sets how
closely `f` follows `R_a * release_interval_ms / ms_per_year` and how large the on-chain product
becomes. The decision must fix both before the Reserve logic is built (Implementation Plan, step 1),
because they are compiled constants, together with a measured script cost for the release
transaction. Decides: authors, with the Cardano contract maintainers. Blocks: `Proposed`.

### 5. Released NIGHT in the ICS and bridge accounting

A release moves Reserve NIGHT into the protocol-locked destination, the illiquid circulation supply
(ICS) validator (see **Mainnet reference values**). If the existing NIGHT bridge redeems
Midnight-to-Cardano transfers from the ICS, released NIGHT is what backs reward NIGHT that a holder
later moves to Cardano. This MIP names the destination but not how the ICS validator and the bridge
account for released NIGHT: whether it is pooled with NIGHT locked by ordinary bridge transfers,
whether undrawn release can be used for such redemptions before it is earned, and whether any ICS or
bridge invariant must change to admit it. Decides: authors, with the bridge and ICS contract
maintainers. Blocks: `Proposed`.

## References (Optional)

- [NIGHT MiCA White Paper, notified 2026-07-28](https://45047878.fs1.hubspotusercontent-na1.net/hubfs/45047878/NIGHT%20MiCA%20White%20Paper.pdf),
  SHA-256 `519e002f38574fa455cf9e763bd88abee4b50598ae6c0769484a2fcf0312258d`
- [Midnight Tokenomics and Incentives Whitepaper, version 1.81 (May 2026)](https://45047878.fs1.hubspotusercontent-na1.net/hubfs/45047878/Midnight-Tokenomics-And-Incentives-Whitepaper.pdf),
  SHA-256 `04dfcc111ff81ba13354c90c04bb7114a79ab1f681dd89c077f825dd6436a97e`
- [MPS-0019: Block Production Rewards in NIGHT](../mps/mps-0019-block-production-rewards-night.md)
- [MIP-0001: Midnight Improvement Proposal Process](./mip-0001-mip-process.md)
- [MIP-0024: Block Production Rewards Payout on Cardano](./mip-0024-block-production-rewards.md)
- [Working draft: Native NIGHT Block Production Rewards: Accrual and
  Claims](./mip-xxxx-native-night-block-rewards.md)
- [Midnight reserve contracts, mainnet address report](https://github.com/midnightntwrk/midnight-reserve-contracts/blob/6310b16cad5bc5431a2dee9887545e1cf6ee4f79/release/mainnet/address-report.md)
- [Midnight node mainnet Reserve genesis configuration](https://github.com/midnightntwrk/midnight-node/blob/main/res/mainnet/reserve-config.json)

## Appendix A: Coverage derivation

This appendix derives the coverage statement of **Release schedule** from its four conditions.
Nothing here is normative.

Within an interval the slot duration is constant and the interval holds at most `K =
release_interval_ms / slot_duration_ms` slots, a whole number. For that interval's `R` and `K`, `K *
R = R_a * release_interval_ms / ms_per_year <= f`. Take `f <= 1`; otherwise the first release is the
whole of `curve_remaining` and there is nothing to show. Suppose that on a branch, at the start of
an interval, Midnight's outstanding Reserve `B_o` satisfies `B_o >= curve_remaining`, where
`curve_remaining` is the value after the releases for all earlier intervals. Each eligible block
draws `floor(B * R) <= B * R` from the balance `B` before it, and the branch has at most `K` blocks
in the interval, so at the end of the interval

```
B_o' >= B_o * (1 - R)^K >= B_o * (1 - K * R) >= curve_remaining * (1 - f) >= curve_remaining - release_delta
```

which is `curve_remaining` after that interval's release. Both start at `initial_reward_reserve`, so
by induction, on every branch, `B_o` at the end of an interval is at least `curve_remaining` after
that interval's release. The cumulative draw is `initial_reward_reserve - B_o` and the cumulative
release is `initial_reward_reserve - curve_remaining`, which gives the statement. A late release
changes no amount, only the time from which the statement holds. The bound uses `K * R`, which does
not depend on the slot duration, rather than `1 - (1 - R)^K`, which does, so it holds for every slot
duration that condition 3 allows.

## Appendix B: The funding pool

This appendix describes the funding pool. Nothing here is normative, and no release rule depends on
it.

The reward-release flow has its own Cardano funding-pool UTXO, whose validator pays fees up to a
governed `max_fee` only for valid Reserve release transactions. An empty funding pool stalls funded
submissions and loses no NIGHT; monitoring and permissionless self-funded submission provide
recovery paths.

## Acknowledgements

This draft incorporates analysis from MPS-0019, the native-rewards working draft, the scope and
readiness assessment, the MPS critique, the current Midnight ledger and node architecture, and the
published MiCA and tokenomics papers. Named acknowledgements must be confirmed with contributors
before submission.

## Copyright Waiver

All contributions (code and text) submitted in this MIP must be licensed under the Apache License,
Version 2.0. Submission requires agreement to the Midnight Foundation Contributor License Agreement
[Link to CLA], which includes the assignment of copyright for contributions to the Foundation.
