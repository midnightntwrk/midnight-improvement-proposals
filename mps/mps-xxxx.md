---
MPS: "xxxx"
Title: Operational Parameters for Block Capacity
Authors:
Status: Draft
Category: Core
Created: 10-Dec-2026
Requires: MPS-0044
Replaces: none
MIP: none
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

This problem statement focuses on block capacity: the parameters that bound how much traffic fits in a block.
Other areas of the chain's operation are set by parameters in the same way and need similar problem statements of their own; they are not covered here.

Midnight's block capacity is set by five declared parameters, split between the Substrate runtime and the ledger.
Each parameter is a guard, against failures such as blocks that overrun the slot, blocks too large to propagate, unbounded state growth and cheap denial of service, so capacity cannot be raised without spending margins nobody has measured.

A transaction's cost is measured on five dimensions, so capacity depends on the transaction: for the best-characterized mainnet transaction, a shielded transfer called the reference shape here, the parameters at the time of writing admit about 26 transactions a block.
The node and the ledger each judge block fullness, and their judgments can differ. Only the ledger's sets the fee price.
The ledger doesn't count the flat per-transaction charge, so to the fee controller a full block of the reference shape looks less than half full.
Fees therefore stay flat even when the node is already rejecting transactions for lack of space.

Reaching the throughput target of 1,000 ZK-verified transactions a second (MPS-0044) means loosening these parameters, though loosening them alone does not reach it.
Doing that safely needs two things we don't have yet: a measured block cost at the reference hardware floor, the minimum machine the node asks of a validator, and an explicit rule for how the node's and the ledger's measures of a full block must relate.

These parameters were set for the cryptography Midnight uses at the time of writing.
After they were set, a migration to post-quantum cryptography was proposed (MPS-0050, MPS-0051).
The schemes proposed at the time of writing have larger keys and signatures, so the same transactions would need more bytes to store and to send.
How much more is not yet known for proofs.

## Vision

Every parameter that bounds block capacity has a recorded purpose, a basis for its value, and a stated reason for how it is changed.
Capacity is published per dimension, and throughput per named transaction shape; every change to either comes with a prediction that is checked afterwards.
The declared cost of a transaction has a known relationship to the time a validator at the reference hardware floor takes to author and to import it, and any margin over that time is chosen deliberately and written down.
When the node has no room left in a block, the ledger's reading of that block's fullness is the one the design intends.
A change of signature scheme, encryption scheme or proof system can be sized against the limits before it is adopted.

## Problem

Midnight can change its block capacity, but not with confidence: there is no way to predict what a given change will do, or to work back from a desired outcome to the changes that would produce it.

Capacity is set by five parameters, and each one is a guard: against blocks that overrun the slot, blocks too large to propagate, unbounded state growth, cheap denial of service, or user traffic crowding out operational calls.
For one of them, the flat per-transaction charge, the purpose is assumed, not recorded.
Raising capacity means loosening them, and each loosening claims that its guard still holds on the reference hardware floor: that a full block still fits the slot, still reaches every validator in time, and still leaves state growth bounded.

Prediction is harder still because the ledger's block limits are coupled.
They are the normalization constants of the whole system: a transaction's cost is expressed as five fractions, one per dimension of those limits, and admission, fees and the fee controller's measure of fullness are all computed from those fractions.
A change to any one of them can therefore land on all three.

One cost escapes this normalization: the flat per-transaction charge.
The node adds it after the fractions are taken, so admission counts it but fees and fullness never see it, and the effect of a change on admission diverges from its effect on fees.

The parameters also predate the plan to move to post-quantum cryptography.
The first problem statements for that move, MPS-0050 and MPS-0051, were written in October 2026, after every value in this document was set.
The move changes the bytes a block carries and the state a validator stores, which are the quantities the parameters bound (see "Post-quantum cryptography" below).
Being able to model these values correctly before the migration is part of the problem.

The problem is not the current values but the lack of a way to reason about changing them, which makes adapting the network to current needs slow and risky.

### What bounds a block

Five parameters decide how much traffic fits in a Midnight block.
They live in two places and change by two routes.

The units used in this document:

- **Weight** is the node's measure of a transaction's *declared* cost. Following Substrate, it is written as time on reference hardware: 1 unit = 1 ps. The block budget of 2e12 is therefore 2 s of weight; the flat charge of 20e9 is 20 ms of weight.
- **Weight vs. time.** "X of weight" is always declared cost. It matches real execution time only when it was derived from benchmarked compute (see "What a transaction costs"). A time written *without* "of weight" is execution time, measured or modeled.
- **Per-transaction charges** are also given as a share of the 1.5 s of weight available to user traffic. That share determines how many transactions fit in a block.
- **Fullness** is a percentage of the ledger's block limits.
- **Price changes** are a percentage of the current price, per block.
- **Sizes** are in bytes (B). KB and MB are decimal; KiB and MiB are binary.

| Parameter | Value | What user traffic gets | Guards against | Changed by |
|---|---|---|---|---|
| Block budget | 2 s of weight a block (`node:runtime/src/lib.rs:315`) | 1.5 s of weight | Blocks that take longer to author and import than the slot allows | Runtime upgrade |
| Traffic share | 75% of weight and length to normal transactions (`node:runtime/src/lib.rs:308`) | | User traffic crowding out operational transactions | Runtime upgrade |
| Block length | 1 MiB (`node:runtime/src/lib.rs:320`) | 768 KiB | Blocks too large to propagate to every validator in time | Runtime upgrade |
| Ledger block limits | compute 2 s, read 2 s, bytes 1 MB, persistent writes 50 KB, churn 50 MB (`node:res/mainnet/ledger-parameters-config.json:155`) | The whole limit; the node's ceiling stops user traffic first | Blocks that overrun the slot or are too large to propagate, state growth, temporary disk use, and denial of service by fee | Federated authority motion, `send_mn_system_transaction` with `OverwriteParameters` |
| Flat per-transaction charge | 20 ms of weight a transaction, the mainnet value (`node:pallets/midnight/src/lib.rs:110`; Appendix F) | 1.3% of the 1.5 s of weight each; on its own it caps a block at 75 transactions | Not recorded; predates the ledger's cost | Federated authority motion, `set_tx_size_weight` |

The ledger block limits count as one parameter here but hold five limits, one per dimension of the ledger's cost.
User transactions are Substrate's Normal class; the 75% of the budget and of the length open to them is called the Normal ceiling below: 1.5 s of weight and 768 KiB.
The ledger charges compute at a quarter of single-threaded time, so its 2 s compute limit admits 8 s of single-threaded verification, and is not the same quantity as the node's 2 s.
A further charge, `ExtrinsicBaseWeight` (`sdk:substrate/frame/support/src/weights/extrinsic_weights.rs:55`) at 0.11 ms of weight, 0.007% of the user ceiling, is inherited from frame.

Two of the five change without a runtime upgrade, both by federated authority motion: the flat charge directly (`node:pallets/midnight/src/lib.rs:439`), the ledger limits through a ledger system transaction (`OverwriteParameters`, `node:pallets/midnight-system/src/lib.rs:177`).
Three need a release and a runtime upgrade.
No reason is recorded for either route; the two parameters with the widest effect on admission and fees are the two that change by motion alone.
Any process for changing capacity has to carry the evidence that route does not require.

### What the guards are for

These values are guards, and the specification says what they answer to.
The ledger cost model specification (`ledger:spec/cost-model.md:12`, Kerber, August 2025) states the tension directly:

> The ledger must charge for transactions to deter denial of service attacks.
> There is a tension that encourages these prices to be as accurate as possible: a practical desire to keep transaction fees low; a security requirement to not under-charge.

Each dimension of the limit protects something specific, and the protections are independent:

> No matter how much we save on compute time, if our consensus cannot broadcast the transaction to all participants in time, it is irrelevant, and vice-versa.

**Time.**
The 2 s budget is the execution time a block may take on reference hardware, once for its author and again for every validator that imports it, within a 6 s slot (`node:runtime/src/lib.rs:314`).
The cost model charges validation compute at a quarter of single-threaded time, on the assumption that a validator verifies on four cores at once (a `parallelism_factor` of 4, called the quarter factor below); what that assumes about hardware is taken up below.
A validator slower than the reference the costs assume sees blocks take longer than declared.
If enough validators fall behind, blocks miss their slots.

**Read.**
The ledger's read limit (`read_time`) bounds the time a block spends fetching the state it needs from disk: 2 s a block.
Like compute, it guards against a block that overruns the slot.

**Broadcast.**
The ledger's byte limit (`block_usage`) and the node's block length bound how many bytes a block carries, and so how long it takes to reach every validator.
Post-quantum signatures and keys are larger than those in use at the time of writing, so the same number of transactions takes more of these bytes.

**State.**
The ledger's persistent-write limit (`bytes_written`) bounds ledger state growth at 50,000 B a block: with 14,400 blocks a day, at most 720 MB a day.
It does not bound runtime storage outside the ledger or block history.
How much a post-quantum transaction writes to ledger state is unknown.

**Churn.**
The ledger's churn limit (`bytes_churned`) bounds the bytes a block writes that do not stay, storage allocated and then freed or overwritten, at 50 MB a block.
It guards temporary disk use, which the specification places "on the order of days, rather than seconds".

**Denial of service.**
Fees exist so that "an attacker has to pay as much as a regular user".
The specification names two attacks.
The direct attack saturates the cheapest dimension "until price adjustment causes the attacker to run out of funds".
The out-pricing attack saturates the most expensive dimension to push regular users out.
The defense in both cases is the fee controller raising the price as blocks fill.
That defense only works if the controller sees the blocks filling.

**The reserve.**
25% of every block is held back from user traffic for the Operational class (`node:docs/weights.md:24`): governance calls such as federated authority motions, including the two that change these parameters.
The inherents every block carries (timestamp, cNIGHT observation, committee management, federated authority observation) are Mandatory: they take their space ahead of every class and do not use the reserve.

**The flat charge.**
Its purpose is not recorded.
The cost model explicitly skips "lightweight consistency checks that are deemed to be negligible", and the specification anticipates that the node will account for "work done outside of the ledger": decoding, storage, events, everything Substrate does around the ledger call.
This document assumes that is its purpose: a fixed allowance for the node's own work on each transaction.
What is missing is confirmation, and a measurement of the work it covers, so that its size can be set and later re-checked.

### What a transaction costs

The throughput target is 1,000 ZK-verified transactions a second (MPS-0044).
The parameters in this document are set per block, in bytes and in time on reference hardware.
Between the two sits the transaction, which has no fixed cost: a shielded transfer, an unshielded transfer and a contract call differ in what they carry and in which dimension of the ledger's cost they exercise most.
So capacity is stated here per dimension, as the limits are, and throughput only for a named shape.

| Transaction kind                                                           | Carries                                                                                                    | Binding dimension                                                                                               | Basis                                                           |
|----------------------------------------------------------------------------|------------------------------------------------------------------------------------------------------------|-----------------------------------------------------------------------------------------------------------------|-----------------------------------------------------------------|
| Shielded transfer, reference shape: one input, two outputs, one Dust spend | 4 proofs, 18,518 B                                                                                         | Bytes; writes next, within about a factor of two; compute below, by an order of magnitude on verification alone | Decoded from the March 2026 mainnet sample (Appendix A); cost model read from source |
| Shielded transfer, other input and output counts                           | One proof per input, output and Dust spend                                                                 | Bytes, while the shape stays above about 4.5 KB; Dust-heavy shapes approach the write limit                     | Same per-item charges, scaled                                   |
| Unshielded transfer                                                        | No proofs                                                                                                  | Persistent writes: about 968 B for one input and two outputs, close to the ledger charge of the reference shape | Cost model read from source, not run                            |
| Contract call                                                              | One proof per call, plus execution; observed September 2026 as one call plus one Dust spend, 8.3 to 9.4 KB | Depends on the contract: execution is charged per instruction, plus reads and writes to contract state          | Indexer decode; compute and writes not computed                 |
| Mixed intents                                                              | The sum of the parts                                                                                       | Sum per dimension, then the largest                                                                             | Cost model structure                                            |

The target counts ZK-verified transactions only; unshielded transfers carry no proof and are outside it, but they consume the same block through a different dimension, so capacity has to hold for both at once.
An unshielded transfer carries one signature for each input; under MPS-0051 each input would grow by 3,636 to 7,123 bytes with ML-DSA; 5,165 bytes under ML-DSA-65, the current best estimate.

Mainnet traffic has no stable shape.
Two samples six months apart:

| Sample            | Composition                                               | Size             |
|-------------------|-----------------------------------------------------------|------------------|
| March 2026        | One Zswap input, two outputs, one Dust spend: four proofs | 18,518 B         |
| September 2026    | One contract call plus one Dust spend, no shielded coins  | 8,284 to 9,444 B |

This document therefore works one shape through in full, the shielded transfer from the March 2026 sample, called the reference shape below, because it is the best-characterized transaction on record, and states every result for that shape only.
Of its 18,518 bytes, 17,344 are BLS12-381 field elements and curve points: its proofs and commitments, called proof material below (Appendix A).
These are proofs under the proof system in use at the time of writing, Plonk with KZG commitments over BLS12-381.
A post-quantum proof system would replace them, and its proof size is unknown, though most probably larger, so every figure for the reference shape below holds only for Plonk with KZG commitments.

The ledger costs a transaction on five dimensions; admission and fullness take the largest.
Validation compute is the sum of one verification per proof plus small fixed terms (`ledger:ledger/src/structure.rs:1956`): for this shape, 14.7 ms of single-threaded time, charged at a quarter as 3.7 ms (Appendix A).
The ledger adds the cost of applying the transaction in the same dimension (`ledger:ledger/src/structure.rs:2363`); that part was not computed for this shape, and on the one load where it was sampled it was the larger part (Appendix D).
The node then adds a flat charge per transaction outside the ledger.

| Bound                               | Limit per block | This shape uses, per transaction  | Transactions a block | Basis                       |
|-------------------------------------|-----------------|-----------------------------------|----------------------|-----------------------------|
| Ledger bytes                        | 1,000,000 B     | 18,518 B                          | 54                   | Measured (Appendix A)       |
| Ledger persistent writes            | 50,000 B        | about 420 B                       | roughly 120          | Cost model read from source; depends on the shape's composition |
| Ledger churn                        | 50,000,000 B    | tens of KB                        | over 1,000           | Cost model read from source |
| Ledger compute                      | 2 s, at a quarter of single-threaded time | at least 3.7 ms charged: verification only, application not computed | at most about 540 | Cost model constants |
| Ledger read                         | 2 s             | not computed                      |                      |                             |
| Node weight, Normal ceiling         | 1.5 s of weight | 57.1 ms of weight                 | 26                   | Verified                    |
| Node length, Normal ceiling         | 786,432 B       | 18,529 B                          | 42                   | Verified                    |

The figures read from the cost model are good to within the margin that matters here: bytes bind for this shape with room to spare over writes, and churn never comes close; compute is a lower bound, since the cost of applying the transaction was not computed, and it would bind only at ten times the verification charge; read was not computed.
The same transaction is 18,518 B serialized, 18,451 B as the ledger counts block usage (Appendix A) and 18,529 B as an extrinsic.
The tables price the ledger's charge on the serialized length; using the ledger's count changes no transaction count here and moves the weight and fullness figures by less than half a percent.

Admission is the smallest of these: 26 transactions a block, 4.3 a second.
The node's ceiling admits half of what the ledger's byte limit would: three quarters of the budget is open to user traffic, and within it the flat charge takes a third of each transaction:

| Term | Weight per transaction | Share of total | Share of the 1.5 s ceiling |
|---|---|---|---|
| Ledger cost, bytes, at 2 µs of weight a byte | 37.0 ms | 64.8% | 2.47% |
| Flat charge | 20.0 ms | 35.0% | 1.33% |
| `ExtrinsicBaseWeight` | 0.1 ms | 0.2% | 0.007% |
| **Total declared** | **57.1 ms** | | **3.81%** |

The weight in that table is not a measurement of time.
The ledger's part of it is the transaction's largest normalized dimension multiplied by the 2 s block budget (`node:ledger/src/ledger_9/mod.rs:1565`), so for a byte-bound transaction it is a byte count rescaled so that a byte-full ledger block equals the budget, and labeled in picoseconds.
It is execution time only when compute is the binding dimension.
`ExtrinsicBaseWeight` is the one term in the total that is a benchmarked execution time; the flat charge is a constant set by hand at about 1% of the block budget (`node:pallets/midnight/src/lib.rs:109`).

### Two readings of a full block

The node decides a block is full when it builds it.
Substrate's block builder takes candidates from the pool in priority order, asks the runtime for each one's weight and length, and adds it if both running totals stay under their ceilings: 1.5 s of weight, which is 75% of the 2 s budget, and 786,432 B (768 KiB), which is 75% of the block length (`node:runtime/src/lib.rs:315`, `node:runtime/src/lib.rs:320`).
The weight it totals is `get_tx_weight`, the ledger's cost for the transaction scaled to weight plus the flat charge (`node:pallets/midnight/src/lib.rs:635`), with the base extrinsic weight added by Substrate.

The second reading is taken after the block is applied: the node's ledger integration computes it from the ledger's costs and limits and reports it to the ledger, whose fee controller acts on it. This document calls it the ledger's reading.
It sums the five-dimension costs of the block's transactions into one five-dimension total (`node:ledger/src/ledger_9/api/ledger.rs:164`), divides each dimension by its block limit, and takes the largest fraction as the block's fullness (`node:ledger/helpers/src/ledger_9/mod.rs:201`).
That fraction is what the fee controller sees.
The price adjustment function is neutral at a fullness of 50%: below it the price falls toward its floor, above it the price rises (`ledger:base-crypto/src/cost_model.rs:825`).
On ledger 9 the floor is a ledger parameter, `min_block_price` (`ledger:ledger/src/semantics.rs:1708`), changed by the same `OverwriteParameters` route as the block limits; it equals the genesis price, so the price moves off it only when blocks read more than half full.
The fee also carries a price factor per dimension, rebalanced each block toward the dimensions running fuller; the specification treats this as secondary to the overall price, and it does not change which way a full block moves the price.
The same normalized costs, priced in DUST, are what each transaction pays (`ledger:base-crypto/src/cost_model.rs:408`).

The two readings start from the same per-transaction costs and differ in three ways.

| Difference                 | Node                                                  | Ledger                                      | Effect                                                                                                                                                   |
|----------------------------|-------------------------------------------------------|---------------------------------------------|----------------------------------------------------------------------------------------------------------------------------------------------------------|
| Charges outside the ledger | Counts the flat charge and the base extrinsic weight  | Never sees them                             | A third of the reference shape's weight, and more for smaller transactions, is invisible to fullness and to fees                                         |
| Ceiling                    | Stops at 75% of the budget                            | Reports against 100% of each limit          | A block full of uniform user traffic reads at most 75% to the ledger, even with the outside charges removed                                              |
| Order of the maximum       | Takes each transaction's largest dimension, then sums | Sums each dimension, then takes the largest | Equal for a block of one transaction kind; for a mixed block the ledger's reading is lower, since a sum of maxima is never less than the maximum of sums |

For the reference shape, uniform blocks:

| Block                                    | Transactions | Node reading               | Ledger reading | Price change next block |
|------------------------------------------|--------------|----------------------------|----------------|---------------------|
| Full, as configured                      | 26           | 100% of the Normal ceiling | 48.1%          | −0.074%             |
| Full, flat charge removed                | 40           | 100%                       | 74.1%          | +1.050%             |
| Full, reference shape scaled to 50,000 B | 12           | 100%                       | 60.0%          | +0.405%             |

A negative move applies only above the price floor; on ledger 9 the floor equals the genesis price, so there a full block of the reference shape leaves the price where it is.

The first and second rows are the same chain at capacity; only the flat charge differs, and the fee controller goes from resting to climbing about 1% a block.
That a full block of the reference shape reads 48.1%, 1.9 percentage points under the controller's 50% neutral point, follows from the size of its transactions and the size of the flat charge; it is a consequence of those two values, not a setting.
The smaller a transaction, the larger the share of its weight the outside charges take and the emptier a block of them looks to the ledger, which is the wrong direction for a fee defense against a flood of cheap transactions.

The specification put the reconciliation on the node.
The cost model specification requires the node's reported fullness to be "at least the maximum of the dimensions" of the ledger's sum, and allows the node to raise it "to account for work done outside of the ledger" (`ledger:spec/cost-model.md:130`).
The node reports the minimum the specification permits and does not use the room it leaves for work outside the ledger.
The only check runs one way.
The ledger rejects a single transaction that exceeds a block limit on its own (`ledger:ledger/src/structure.rs:1929`), and guards the block total against overfill: depending on the ledger version, it rejects the transaction that would cross a limit (`ledger:ledger/src/semantics.rs:1663`), or clamps the reading to 100% and logs `Fatal: Ledger block limit exceeded (Substrate-Ledger weight mismatch?)` (`node:ledger/helpers/src/ledger_9/mod.rs:219`).
A block that underfills the ledger's reading is silent.
The reading's semantics are marked as unconfirmed in the code (`node:ledger/helpers/src/ledger_9/mod.rs:198`):

> TODO: Confirm that "max of all dimensions" is the correct semantic for overall fullness.
> This was inferred from ledger API usage patterns but not explicitly documented.

The specification does suggest that reading, on a premise: that the node selects transactions by filling the same one-dimensional measure it reports ("the proxy suggested is the maximum of all (normalized) ledger dimensions", `ledger:spec/cost-model.md:130`).
The node instead fills the block budget with weight that includes charges the ledger never sees, and stops at three quarters, so the measure it reports and the measure it packs by are not the same, and a block the node cannot add to does not read as full.

### What removing the flat charge would and would not do

Zero is the bounding case, not a proposal: on the assumption that the charge stands for the node's own work on each transaction, the value it could fall to is that work, once measured.
Setting the flat charge to zero is one root call, a federated authority motion, with no runtime upgrade.
At the reference shape it takes a full block from 26 to 40 transactions and its reading from 48.1% to 74.1%, the first two rows of the table above; at 50,000 B, from 12 to 14 transactions and from 60.0% to 70.0%.

With the flat charge gone, a full block of uniform traffic reads close to the traffic share, about three quarters, less what the last transaction that does not fit leaves unused.
Remove the remaining Substrate-side charges too, and the block budget and the fullness denominator become the same quantity, so the reading approaches 75% by construction.
The fee price would climb about 1% a block, compounding, for as long as blocks stayed full.

The time side is not settled.
The flat charge has been removed once, by governance on a single-region test network of 4 vCPU validators, which then carried blocks of up to the high thirties of small transfers for four hours, bound by persistent writes rather than time (Appendix D).
That is one load on one class of host, not the reference shape at the floor, so it shows the change can be made, not what it costs.
If a block of this shape takes a validator less time to author and import than the 1.49 s of weight it declares, the charge is margin and the chain has been running at two thirds of its capacity.
If the ledger's byte-based charge understates the time a block of this shape takes, the charge is covering real work, and removing it lets 40 transactions of that work into a block budget sized for 26.
The measurements on record, set out below, point in opposite directions: verification runs above its charge, authorship below the declared weight, and none was made on a host at the reference hardware floor.

### Every loosening moves risk somewhere

None of these parameters can be raised without spending a guard; two of them move more than they name, and one buys less than it names.

| Lever                       | What it buys                           | What it spends                                                                                                                                             |
|-----------------------------|----------------------------------------|------------------------------------------------------------------------------------------------------------------------------------------------------------|
| Flat charge lowered, to 0 at the limit | 26 → at most 40 transactions a block at the reference shape | Whatever allowance it provides for the node's own work. Also moves what a full block reads as to the fee controller, from under half to about three quarters at the reference shape |
| `block_usage` limit doubled | Halves the per-byte ledger charge      | Cuts the byte part of every fee in half, and the fullness reading with it while bytes bind, because the limit is the denominator of both                  |
| Block budget raised         | Less than it appears: the ledger's part of each transaction's weight scales with the budget, so only the flat charge is diluted. Doubling it takes the reference shape from 26 to 31 transactions a block | Longer declared block time on hardware the declared costs have not been measured against, in a fixed 6 s slot                                  |
| Block length raised         | More bytes a block                     | Propagation time to the slowest validator                                                                                                                  |
| Traffic share raised        | More of the block for users            | The operational reserve                                                                                                                                    |

### What the model does not see of the node

The ledger cost model was built from measurement.
Its constants come from benchmarks (`ledger:generate-cost-model/README.md`), and the ledger repository already holds a later set, `rel-1.1-advisory` (`ledger:ledger/params/rel-1.1-advisory.json`), with a proof verification constant 12% below the deployed one.
What has not moved is the node's configuration, and what has never been measured is the node around the model.
The deployed limits differ from the specification's proposal, and the change has no recorded basis.

Three things stand between the model and the node as it runs:

- **What has been measured against what is declared.**

  | Work                                 | Measured (illustrative)                                      | Modeled                | Declared (weight)                         |
  |--------------------------------------|--------------------------------------------------------------|-------------------------|-------------------------------------------|
  | Proof verification, per transaction  | Tens of ms, several times the charge (Appendix B)            | 14.7 ms single-threaded | 3.7 ms, charged at a quarter              |
  | Block authorship, per transaction    | Roughly 25 to 50 ms across two test-network runs (Appendix C) |                         | 57.1 ms, of which 37.0 ms is the ledger's |

  These figures are examples, not constants.
  They come from a test network and a single-machine mock network, each node on 4 vCPU, and they moved by a factor of two between runs with the build (a verification cache halves authorship cost) and the transaction mix (proofs per transaction).
  Measured verification runs several times the charge; authorship is the same order as the declared weight, but nothing connects the two.
  None of this was measured at the reference hardware floor; without a measurement on a defined host and a defined load, there is nothing to set the declared costs against.
- **Work outside the ledger.**
  Unmeasured; the flat charge may be its accounting (see "The flat charge" under "What the guards are for").
- **The hardware assumption.**
  The node carries a reference hardware floor (`node:node/src/midnight_reference_hardware.json`): Substrate machine-benchmark minimums, taken as the scores of one host (`node:scripts/benchmark/generate-reference-hardware.sh`).
  Neither repository names the machine its figures came from: the ledger's cost constants were benchmarked on a dedicated machine set up for the purpose (`ledger:generate-cost-model/README.md`), and the floor's scores are those of one unnamed host.
  To verify the declared costs, an easily accessible machine will have to be picked and used as the reference.

  | Benchmark                                         | Minimum                                  | Checked at startup |
  |---------------------------------------------------|------------------------------------------|--------------------|
  | BLAKE2b-256 hashing, one thread                   | 1,024 MiB/s                              | Yes                |
  | BLAKE2b-256 hashing, eight threads, per-thread average | 374.59 MiB/s                        | No                 |
  | sr25519 signature verification, one thread        | 0.634 MiB/s (about 20,800 signatures/s)  | Yes                |
  | Memory copy                                       | 16,220 MiB/s                             | Yes                |
  | Disk, sequential write                            | 5,519 MiB/s                              | Yes                |
  | Disk, random write                                | 1,946 MiB/s                              | Yes                |

  The floor names no CPU, core count or memory size, only these scores.
  A validator below it is warned at startup and runs anyway (`node:node/src/service.rs:817`).
  The eight-thread score is not checked at all: it is marked validator-only, and the node runs the check as a non-validator (`check_hardware(&hwbench, false)`; `sdk:substrate/client/sysinfo/src/sysinfo.rs:719`).
  By that score, the floor's eight threads deliver about 2.9 times one thread's hashing throughput.
  Validation compute is charged at a quarter of single-threaded time, a factor the specification ties to a mandated minimum core count; the floor states no core count, and its one parallel score is unchecked and below four.
  Whether the node's authorship and import paths validate on more than one core is not shown either: the measurements on record are per-transaction times, which a four-way speedup across transactions would not appear in.
  No measurement connects the floor to the declared costs: nothing shows that a host at the floor authors or imports a full block within its declared weight.
  The compute constants and the signature benchmark above were measured for the cryptography in use at the time of writing; they would have to be measured again for post-quantum schemes.

### Post-quantum cryptography

Post-quantum cryptography is cryptography expected to stay secure against an attacker with a large quantum computer.
Such a computer could break the elliptic-curve schemes behind Midnight's signatures, its note encryption and its proof system.
Hash functions and symmetric encryption are not broken in the same way (MPS-0050).
Midnight plans to replace the affected schemes in stages.

| Area | At the time of writing | Proposed replacement | Size | Verification time |
|---|---|---|---|---|
| Unshielded spending | BIP340 Schnorr signature over secp256k1: 32 B key, 64 B signature | ML-DSA or SLH-DSA (MPS-0051) | 3,636 to 7,123 B more for each input under ML-DSA (5,165 B under ML-DSA-65); 7,792 to 17,024 B more under SLH-DSA | 33.4 µs under BIP340; 35.8 to 95.9 µs under ML-DSA (58.6 µs under ML-DSA-65); 502 µs to 1.79 ms under SLH-DSA |
| Zero-knowledge proofs | Plonk with KZG commitments over BLS12-381 | Not chosen; a hash-based or a lattice-based system | Unknown; most probably larger | Unknown |
| Shielded note encryption | Diffie-Hellman key exchange | Not chosen (MPS-0050) | Unknown | Unknown |
| Finality votes | ed25519: 64 B a signature | ML-DSA or SLH-DSA, not chosen | 3,309 B a signature under ML-DSA-65 | Unknown |

The figures are from the proposals, not from this document's measurements.
Where a range is given across ML-DSA parameter sets, this document takes ML-DSA-65, the set the finality row uses, as the current best estimate.
This is not a decision on a scheme; the figure is used to illustrate the scale of the impact.
The times in MPS-0051 are decode plus verify for one input on one core of an Apple M4, not on the reference hardware.
The rows for proofs and finality votes come from proposals that were open pull requests at the time of writing.
The reference shape is 94% proof material, so the unknown proof size is the largest unknown for capacity.

## Use Cases

These use cases are changes to capacity, and decisions about it, that the project will have to make or to judge.
Each one shows what is needed to make the change responsibly: a prediction before it, a measurement that the guard still holds, and a check afterwards.
MPS-0044's target of 1,000 ZK-verified transactions a second is used here as a figure to measure against, not as a plan.
At the reference shape, under the cryptography in use at the time of writing, it is 6,000 transactions a block against 26.
Every post-quantum scheme with a published size is larger than the one it replaces, so the distance to the target will most probably grow; by how much is not yet known for proofs.
The user-facing scenarios that motivate the target, a decentralized exchange under load and cross-chain settlement, are in MPS-0044 and are not repeated here.

**UC1: Assessing a proposed increase**

* **Scenario:** A proposal asks for ten times the capacity described here: 43 transactions a second, 260 transactions a block at the reference shape.
* **Limitation:** 260 transactions of that shape are 4.8 MB, so the block length and the ledger byte limit must each rise about sixfold, and the write limit about threefold.
  Each of those spends a guard.
  A 4.8 MB block is past the 2 MB at which MPS-0026 reports forking, so the network has to be shown to carry it.
  The flat charge is the harder constraint: 260 transactions fit the 1.5 s of weight only if each declares under 5.8 ms in total, against a flat charge of 20 ms at the time of writing.
  The charge cannot simply be lowered to fit, because it is assumed to stand for the node's own work on each transaction, which has not been measured; and a block budget that held 260 of them at 20 ms each would exceed the 6 s slot.
  Lowering the flat charge below that work leaves it unaccounted, and moves a full block's reading toward three quarters, so fees climb.
  And at tens of milliseconds a transaction, authoring 260 takes longer than the 6 s slot at every figure on record (Appendix C).
  The parameters can be set to admit the step; the node as measured cannot author it in the slot.
  Under post-quantum signatures the same step is larger: 260 one-input unshielded transfers would carry 0.9 to 1.9 MB of additional signature and key bytes under ML-DSA (MPS-0051); 1.3 MB under ML-DSA-65, the current best estimate.
* **Why it matters:** A tenfold increase is a small part of the distance to the target, and it already depends on the network and the node as much as on the parameters.
  Each loosening is only as safe as a measurement showing its guard still holds.
  Parameters set without that measurement can admit more than the node can honor.

**UC2: Carrying a proof-system change into the parameters**

* **Scenario:** A MIP under MPS-0044 lands.
  A newer proof system cuts a proof from 9.2 KB to 5.6 KB and verification from 5.8 ms to 4.4 ms in one measured circuit (Appendix E).
  Batch verification amortizes the per-proof constant.
  Distributed verification takes proofs off the block leader.
* **Limitation:** Smaller proofs lower the byte charge on their own, since declared cost follows encoded size: if its proof material shrank by the same 39%, the reference shape would fall to about 11.7 KB and admission would rise from 26 to 34 transactions a block with no parameter touched.
  The gain shrinks as the flat charge comes to dominate: at 20.1 ms of weight with the base extrinsic weight, the charges outside the ledger alone cap a block at 74 transactions whatever the proofs cost, and with it at zero, the bounding case, the same proof-size cut would take admission from 40 to 63 transactions a block.
  Faster verification changes admission not at all, because compute does not bind for this shape.
  Distributed verification would remove the basis of the quarter factor on compute, and nothing says what should replace it.
  This case assumes proofs get smaller.
  A post-quantum proof system will most probably make them larger: the candidates, hash-based and lattice-based, generally produce larger proofs than Plonk with KZG commitments, and no figure is published for Midnight's circuits.
  If proof material doubled, the reference shape would be about 35.9 KB and admission would fall from 26 to 16 transactions a block with no parameter touched.
* **Why it matters:** The flat charge is a floor that proof-side work cannot lower, and the limits decide how much of each improvement reaches users.
  A change to the proof system therefore needs the parameters reviewed with it, in either direction: to pass a saving on to users, or to keep the guards when proofs grow.

**UC3: Stating what a throughput test measures**

* **Scenario:** MPS-0044's expected outcome is more than 1,000 transactions a second sustained on a geographically distributed test network: 6,000 transactions a block at the reference shape.
* **Limitation:** That is 111 MB a block, 111 times the ledger's byte limit and 55 times the size at which MPS-0026 reports forking; about 50 times its write limit; at least 22 s of charged compute, on verification alone, against the ledger's 2 s compute limit; and 343 s of weight against the node's 1.5 s ceiling, of which 120 s is the flat charge alone.
  At the same per-transaction cost, 6,000 transactions take minutes to author against the 6 s slot, so parameters alone cannot reach the test, and whatever work closes the gap will change what the parameters need to be.
  These multiples are for the cryptography in use at the time of writing.
  Under post-quantum schemes they will most probably grow: each doubling of proof material adds 104 MB to the block, and 6,000 one-input unshielded transfers would carry 22 to 43 MB of additional ML-DSA signature and key bytes; 31 MB under ML-DSA-65, the current best estimate.
  Every parameter in this document has to be set before the test can run, and the settings decide what the test measures.
  A test network configured by dividing the ledger limits and zeroing the flat charge measures a fee regime and a safety margin mainnet does not have.
* **Why it matters:** A throughput test is a parameter configuration.
  If the configuration and its differences from mainnet are not stated, the result cannot be carried to mainnet.
  The multiples above are a distance, not a schedule: they show that the target is not reached by changing parameters.

**UC4: Holding throughput under excess demand**

* **Scenario:** MPS-0044's second expected outcome: observed throughput must not decrease as demand exceeds capacity.
* **Limitation:** The fee controller is the mechanism the design provides for excess demand: it is meant to raise the price until demand matches capacity, and it reads fullness from the ledger's five dimensions only.
  The flat charge is invisible to it.
  A block the node cannot add to reads 48% full to the controller at the reference shape, under its neutral point, and smaller transactions read emptier still, so the price holds or falls while the chain turns traffic away.
  Raising capacity through the ledger limits with the flat charge in place widens the gap: doubling the byte limit admits roughly half as many transactions again, until writes begin to bind, and a full block's reading falls to around a third, because the flat charge takes a growing share of each transaction's weight.
  Under exactly the condition the outcome tests, the controller moves against the direction the specification relies on.
  Larger post-quantum transactions do not repair this: at twice the proof material a full block reads 57% and the price climbs, but the block holds 16 transactions, each paying about twice the byte fee.
* **Why it matters:** The outcome cannot be met by capacity alone.
  It requires the fullness definition and the limits to be set together, which nothing does at the time of writing.

**UC5: Saying what the target means**

* **Scenario:** MPS-0044 lists as open whether the target should be stated in transactions or in bytes, and for which transaction mix.
* **Limitation:** In transactions, the same block budget admits 12, 26 or 40 transactions a block of the reference composition, depending on its size and on the flat charge.
  Per dimension, the same budget is one number each, and any transaction kind can be placed against it once its cost is computed.
  The two mainnet samples in this document, six months apart and of different kinds, show what a defined mix would face: it would have to be revisited as traffic changes, while per-dimension limits would not.
  A target in transactions also changes meaning when the cryptography changes: the same number of transactions is more bytes under post-quantum signatures (MPS-0051), while a per-dimension limit stays comparable.
  Which form the target takes, per dimension or transactions of a defined mix, is unresolved.
* **Why it matters:** A target that cannot be stated in the parameters' units cannot be turned into parameter values, and values without a target cannot be judged.

**UC6: Moving to post-quantum cryptography**

* **Scenario:** Midnight replaces its signatures, note encryption and proof system with post-quantum schemes, in stages (MPS-0050, MPS-0051).
* **Limitation:** Each stage changes the size of a transaction.
  For unshielded inputs the growth is published: 3,636 to 7,123 bytes for each input under ML-DSA; 5,165 bytes under ML-DSA-65, the current best estimate.
  For proofs it is unknown, though most probably larger; for shielded note encryption it is unknown.
  What can be said is arithmetic on an assumption: if proof material grows and nothing else changes, the reference shape gives the following.

  | Proof material | Transaction size | Transactions a block | Full block reads | Block at 6,000 transactions |
  |---|---|---|---|---|
  | At the time of writing | 18,518 B | 26 | 48.1% | 111 MB |
  | Doubled | 35,862 B | 16 | 57.4% | 215 MB |
  | Five times | 87,894 B | 7 | 61.5% | 527 MB |
  | Ten times | 174,614 B | 4 | 69.8% | 1,048 MB |

  Which row applies is not known until a proof system is chosen.
* **Why it matters:** The migration changes capacity whether or not any parameter is changed.
  Without a model, its effect on storage and on data transfer is found only after it ships.

## Goals

The goals are ordered by dependency.
G1 to G3 are the records, measurements and rules the later goals build on; G4 to G8 are what becomes possible once they exist.

| #   | Goal                                                                                                                                                                                                                                                                                                                                                                              | Measured by                                                                                                                                                                             | At the time of writing                                                                                                                                                                                                                                                                         | Priority |
|-----|-----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|-----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|----------|
| G1  | Every parameter that bounds capacity has a written purpose, a basis for its value that is measured where the value bounds a resource and written down where it is a choice, and a recorded reason for the route by which it changes. The basis states the cryptography the value was set for.                                                                                                                                              | Count of parameters with all three on record, the five ledger limits counted separately.                                                                                                                                           | Purpose recorded for all but the flat charge; no value has a recorded basis: the 2 s budget, the 1 MiB length and the 75% share are the system as it operates at the time of writing, the ledger limits differ from the specification's proposal without explanation, and the flat charge is set by hand at about 1% of the block budget; measured basis for none of the resource limits; change routes unexplained; every value was set for the cryptography in use at the time of writing, before the post-quantum proposals. | Critical |
| G2  | The time a validator at the reference hardware floor takes to author and to import a block is measured against the weight that block declares, for named transaction shapes and for a full block of each, together with the node's own work per transaction outside the ledger. For each ledger limit, what it is measured against is stated: time on that host for compute and read, propagation across the network for bytes, and a stated growth allowance for persistent writes and churn. The floor is defined well enough to build a host to it, and the quarter factor applied to compute has a measured basis on that host. The measurement is repeated on every release that touches the ledger, the proof system or the node's transaction path, and is made for each post-quantum scheme proposed for adoption, before it is adopted. | A published figure per shape and per limit, with its method, host, load and date, and the release it was taken on; for a proposed scheme, the figures on record before the decision.                                                                                        | Ledger constants benchmarked, and re-run once without the result reaching the node; the node's own work unmeasured; no measurement connects the hardware floor to the declared costs; the floor names no core count and its parallel score is unchecked; post-quantum signatures timed on one core of an Apple M4 (MPS-0051), not at the floor; nothing measured for proofs or note encryption.                                                                                         | Critical |
| G3  | The relationship between each ledger block limit and what G2 measures for it is known and written down, with any margin chosen deliberately. The reading the ledger should give of a block the node cannot add to is written down as a rule, for uniform and for mixed blocks, including how the node's own charges are to be treated, and the chain meets that rule.               | Per limit, the stated relationship and margin; per transaction kind and for a mixed block, the gap between the ledger's reading of a node-full block and the reading the rule gives. | Limits set without measurement against the node; no rule written, and the premise the specification suggests is one the node does not meet; the flat charge is counted by the node and unseen by fees and fullness; a full block of the reference shape reads 48% to the ledger.                                                                                                                      | Critical |
| G4  | Capacity is published per dimension, per block, and throughput for named transaction shapes, and the published figures match admission on a live network within a stated tolerance. During the migration, each named shape is published in its current and its post-quantum form.                                                                                                                                                                                               | The published statement and a recorded check against a live network.                                                                                                                    | No published figure; 26 transactions a block for the reference shape was derived here from source and from one transaction priced through the runtime; no post-quantum shape is characterized, and only the growth of an unshielded input is published.                                                                                                                                                                                        | High     |
| G5  | Every change to a capacity parameter carries a prediction of its effect on admission, fees and block time, and of what it asks of a validator in work per slot, bytes to propagate and state to hold, and the prediction is checked against observation afterwards. A desired change in capacity can be worked back to the parameter changes that would produce it. The same prediction is made for a change of signature scheme, encryption scheme or proof system, before it is adopted.                                                                                                               | Prediction and check on record for each change of parameter or scheme, and the size of the miss.                                                                                                               | None on record for any parameter change, including the genesis values; none for any proposed scheme.                                                                                                                                                                                                                  | High     |
| G6  | Every route by which a capacity parameter changes carries the evidence a change to that parameter needs, whatever the route itself requires.                                                                                                                                                                                           | The evidence attached to each change on record.                                                                                             | The two parameters with the widest effect on admission and fees change by motion alone; no evidence required.                                                                                                                                   | Medium   |
| G7  | A test-network configuration states its differences from mainnet, the cryptography in use, and the fee regime and safety margin under test, so that results carry over.                                                                                                                                                                                                                                     | The enumerated differences for each test configuration.                                                                                                                                 | No test configuration published so far states its differences from mainnet or the regime under test.                                                                                                                                                                          | Medium   |
| G8  | Documentation matches code for every capacity parameter, and the semantics the code relies on are specified rather than inferred.                                                                                                                                                                                                                                                 | Count of known discrepancies.                                                                                                                                                           | One: `node:docs/weights.md:36` builds its block-weight example on a constant the code does not have. The fullness premise is covered by G3.                                                                                 | Low      |

These goals name no value for any parameter; values belong in a MIP with the measurements behind them.
They do not ask for capacity to rise.
They ask for the conditions under which it can be raised on purpose.

This MPS is resolved when G1 to G3 hold for a current release, capacity is published as G4 describes, at least one capacity change has been made with the prediction and check G5 describes, and at least one proposed post-quantum scheme has been sized against the limits before its adoption.
G6 to G8 are not conditions for resolution.

## Expected Outcomes

**Capacity can be raised deliberately.**
A proposal to raise capacity states which parameters move, by how much, what the measured margin was before and after, what the change does to fees, and what it asks of a validator: the work per slot, the bytes to propagate, the state growth to hold, and whether a host at the reference floor still keeps up.
A desired capacity can be worked back to the parameter changes that would produce it and what each would spend, or shown to be out of reach of parameters.

**Every value can be explained.**
Anyone proposing a change can find what a parameter is for, what its value rests on, which cryptography it was set for and why it changes by the route it does.

**The target becomes a set of concrete distances.**
With capacity stated per dimension, the target can be set against it as a multiple over each bound: at the reference shape and under the cryptography in use at the time of writing, 111 times the ledger's byte limit, about 50 times its write limit, at least 11 times its compute limit and about 230 times the node's weight ceiling.
The multiples are restated for each post-quantum form once its sizes are measured.

**The fee response to a full block is a decision.**
What a full block reads to the fee controller is a written rule the chain meets, for mixed blocks as well as uniform ones, so whether the price rises while the node turns traffic away is chosen, not a by-product of constants set separately.

**Validators know what they are signing up to.**
A reference hardware floor defined well enough to build a host to, and connected to the declared costs by measurement, tells an operator whether a machine keeps up before it misses a slot.

**The flat charge has an answer.**
The node's own work on each transaction is measured, so it is known how much of the flat charge covers real work and how much is margin.

**Application teams can plan.**
A published capacity per dimension, and a throughput figure for named shapes, checked against a live network, replaces reading the runtime, the pallet and the ledger configuration together.
During the post-quantum migration each shape is published in its current and its post-quantum form, so a team sees what its transactions will cost before a stage ships.

**Test results carry over.**
A test network's configuration states its differences from mainnet, the cryptography in use and the fee regime under test, so a throughput result on it can be translated to mainnet rather than reported as if it were mainnet's.

**Changes are checkable.**
Each change of parameter or scheme carries a prediction and a check, whatever route it takes, so a wrong value or sizing is found by the miss rather than by an incident.

**The post-quantum migration can be sized in advance.**
For each proposed scheme, the bytes per transaction and the state written are known and the verification time is measured at the reference hardware floor, so its effect on capacity is placed against the limits before adoption, not found after it ships.

## Open Questions

**In what form can the target and the capacity be compared?**
UC5 sets out the problem: the target is in transactions, which have no fixed cost, while capacity is per dimension, the only shape-free statement of it.
Whether the target should be restated per dimension, as multiples over the limits at the time of writing, or kept in transactions with a defined mix, is unresolved.
This document does not choose; it shows why a choice is needed before any parameter can be set against the target.

**What does a contract call cost, per dimension?**
The transactions mainnet carried in September 2026 were contract calls, each with one Dust spend.
This document can state their byte charge and the flat charge on top, but not their execution or their writes, so it cannot say which dimension binds for them or how many fit a block.
Until a contract call's cost is computed per dimension, the target cannot be stated for the traffic the chain actually carries.

**How should a full block read against the fee controller's fullness target?**
The price adjustment function is neutral at a fullness of 50%; that is the controller's fullness target at the time of writing.
The node stops admitting user traffic at 75% of the block budget, and the ledger reports fullness against 100% of each limit, so a block the node cannot add to reads at most 75% to the controller when every charge is inside the normalization.
With the flat charge outside the normalization, as at the time of writing, a full block of the reference shape reads 48.1%, below the fullness target.
What a full block should read against the fullness target, and how that target, the reserve and the flat charge are set together, is for the rule in G3 to state.

**Should the operational reserve be a share or a fixed allowance?**
The reserve is 25% of the block budget and of the block length: 0.5 s of weight and 256 KiB (262,144 B) a block, for Operational-class calls that occur when governance acts.
Substrate's per-class limits are absolute values; only Midnight's use of `with_sensible_defaults` (`sdk:substrate/frame/system/src/limits.rs:392`) derives them from a ratio, so a fixed allowance is expressible with the existing mechanism.
As the budget grows toward the target, a share reserves more of every block for the same rare traffic, and it fixes the node's user ceiling at three quarters of what the ledger reads against, which is the relationship the previous question asks about.
Whether operational capacity should scale with the block, or be sized to what governance needs, is not recorded as a decision.

**Are the five dimensions independent enough for the maximum rule?**
Taking the largest normalized dimension as a transaction's cost, and as a block's fullness, assumes the dimensions do not stall one another.
The cost model specification notes one case where they do, synchronous reads that block compute, and counts those reads in both dimensions.
Whether other couplings exist on the node as it runs, and whether normalizing each limit correctly is enough when they do, has not been examined.

**What replaces the quarter factor if verification is distributed?**
The ledger charges compute at a quarter of single-threaded time, a factor the specification ties to a minimum core count on the validating host.
Distributed verification (MPS-0044) would take proofs off the block leader and remove that basis, and nothing says what should replace it.

**Does the per-account throttle have a role in capacity?**
The runtime carries a per-account throttle (`node:runtime/src/lib.rs:972`, `node:runtime/src/lib.rs:974`).
It keys on the signer of a signed extrinsic and skips anything unsigned (`node:pallets/throttle/src/check_throttle.rs:62`).
Midnight transactions are submitted through `send_mn_transaction` as unsigned extrinsics, so the traffic that fills blocks passes it untouched, and this document leaves it out of the parameter set.
Whether a per-sender bound on the unsigned path is wanted as capacity rises, and what it would key on, is open.

**Capacity is one area of the chain's operation set by parameters; which are the others, and how is a change to one of them checked for its effect on capacity?**
The chain has other operational characteristics set by parameters in the same way, and they need problem statements of their own; this document has not listed them.
Epoch length is one: 300 slots, written at genesis (`node:node/src/chain_spec/mod.rs:284`), it sets how often the block-producing committee rotates.
It touches capacity because a rotation block carries no user traffic: the session pallet declares the whole budget consumed (`sdk:substrate/frame/session/src/lib.rs:671`, `sdk:substrate/frame/system/src/extensions/check_weight.rs:173`), so rotation costs one block in 300, a third of one percent, and epoch length stays outside this document's parameter set.
What is open is which they are, and how a change made on their grounds is checked for what it does to capacity.

**What will a post-quantum transaction cost, per dimension?**
Signature and key sizes are published for ML-DSA and SLH-DSA (MPS-0051).
Proof size, proof verification time, note ciphertext size and state written are unknown, because no post-quantum proof system or note encryption scheme has been chosen.
Until they are known, no parameter value can be shown to hold after the migration.

## Recommended MIPs

Will be filled later.

## References

Code is cited as `repo:path:line`, at these revisions:

- `node`: https://github.com/midnightntwrk/midnight-node at `e5433fb4bc4ef84bb1db64423da41ccbaf31639b`.
- `ledger`: https://github.com/midnightntwrk/midnight-ledger at `6abe9b16f1a2a9965a3317729cd72fd1f7fbfc03` (tag `crate-ledger-9.1.0.0-rc.5`), the ledger 9 that `node` builds. `node` also builds ledger 8.1.2; the claims hold for both, and where they differ (the price floor, the overfill guard) the text says so. The reference sample (March 2026) was produced under ledger 8 (Appendix F).
- `sdk`: https://github.com/paritytech/polkadot-sdk at `660acefe66599a3e54363797007befcb01bd610b` (tag `polkadot-stable2606`), the revision `node` pins.

**Midnight Improvement Proposals** (`midnightntwrk/midnight-improvement-proposals`)

- MPS-0044, ZK-Proof Verification Throughput Bottleneck: the throughput target, its expected outcomes and its open question on target definition.
- MPS-0026, Consensus Censorship Resistance: the 2 MB forking observation.
- MPS-0050, Post-Quantum Confidentiality for Zswap: note encryption.
- MPS-0051, Post-Quantum Spending Authorization for Unshielded Outputs: key and signature sizes, verification times.
- Open pull requests 432 (post-quantum soundness of proofs) and 433 (post-quantum consensus, committee and governance keys): the proof system and finality rows.

**Measurements**

- Summarized in the appendix: the reference transaction shape (A), block import profiling (B), authorship cost per transaction (C), the flat charge removed on a test network (D), proof size under a newer proof system (E), and live chain readings (F).

**Live network data**

- Mainnet RPC, `https://rpc.mainnet.midnight.network` (since moved; see Appendix F): flat charge storage item at block 2,635,708 (18 September 2026); runtime version over the range of the reference sample (Appendix F); extrinsic sizes and pallet indices, blocks 2,690,905 to 2,692,905 (22 September 2026).
- Mainnet indexer, `https://indexer.mainnet.midnight.network/api/v4/graphql`: transaction composition of block 157,000 and of blocks 2,690,905 to 2,692,905; block timestamps.

## Appendix: Measurements on record

The figures below are examples, not constants.
They come from single runs on the hosts and loads described, and they move with hardware, node build and transaction mix.
This document uses them for orders of magnitude only; none of them was taken on a host at the reference hardware floor.

### A. The reference transaction shape

*Supports: the shape tables in "What a transaction costs"; 26 transactions a block.*

- **Sample:** mainnet blocks 157,000 to 158,000 (March 2026). Of 2,458 Midnight transactions, 1,838 have the same serialized length, 18,518 B. The indexer decodes them as one shielded input, two shielded outputs and one Dust spend: four proofs.
- **Content:** 93.7% of the transaction is proof material and commitments: 380 BLS12-381 field elements of 32 B and 108 curve points of 48 B, 17,344 B together. It does not compress.
- **Pricing:** the transaction was priced through the chain's own runtime interface. Block usage is its largest dimension: 18,451 counted bytes of the 1,000,000 B allowed. With the flat charge and the base extrinsic weight it declares about 57 ms of weight, so 26 transactions fit the 1.5 s Normal ceiling.
- **Compute:** each proof verification costs a constant 3.27 ms of single-threaded time plus 4.56 µs for each public input; a Zswap input has 68 public inputs, an output 77, a Dust spend 138 (`ledger:zswap/src/structure.rs:633`, `ledger:zswap/src/structure.rs:635`, `ledger:ledger/src/dust.rs:2159`). For the four proofs that is 14.7 ms, charged at a quarter as 3.7 ms. This is the validation part only; the cost of applying the transaction is charged in the same dimension and was not computed.
- **Caveat:** pricing against the chain confirms the block-usage dimension only. Writes, churn and compute come from the cost model for the decoded composition; read was not computed.

### B. Where the time goes in block import (7 August 2026)

*Supports: verification measured against the charge.*

- **Setup:** a three-validator mock network on one machine, each node limited to 4 vCPU and 8 GiB, on a node build with per-transaction timing instrumentation (midnight-node #2003). About one transaction a second for three hours.
- **Result:** the Midnight ledger took about 92% of block import time. Each transaction was validated, proofs included, at mempool admission (about 29 ms) and again before dispatch (about 22 ms), because the validation cache missed. Applying the transaction took about 13 ms.
- **Caveats:** a single run, and the transaction shape was not recorded. Timings ran 12–37% slower than earlier baselines, for reasons not established.

### C. Block authorship cost per transaction (29 July and 13 August 2026)

*Supports: "tens of milliseconds a transaction"; UC1 and UC3.*

- **Setup:** a performance test network of eight validators on 4 vCPU / 8 GiB cloud instances. Each run was an A/B between the node with and without a cache that skips re-verifying proofs (midnight-node #744).
- **29 July:** four regions, about 0.75 transactions a second. The load was a 50/50 mix of unshielded and shielded transfers, each spending one output and creating two. Authorship time rose about 39 ms per transaction in the block without the cache and about 26 ms with it.
- **13 August:** one region. About 51 ms a transaction without the cache and about 29 ms with it, fitted across blocks of up to 24 transactions, where the weight ceiling stopped them.
- **Reading:** authoring costs tens of milliseconds a transaction, and the figure moves by a factor of two with the build and the transaction mix. The cache is not in the mainnet node.
- **Caveats:** single runs. In August the control arm was a feature branch about a week behind the test arm.

### D. The flat charge removed on a test network (1 September 2026)

*Supports: the flat charge removed once, on a test network.*

- **Setup:** a governance call, `setTxSizeWeight({refTime: 0})`, removed the flat charge on a running performance test network, followed by four hours of load and bursts. One region, 4 vCPU validators, on a feature build carrying batch proof verification.
- **Load:** simple transfers of about 5 KB, each carrying about one Dust-spend proof.
- **Result:** full blocks rose from at most 28 transactions to a median of 29 transactions, p90 34 and maximum 38. Persistent writes were the binding dimension for every transaction sampled. No problems attributed to the larger blocks were reported.
- **Cost sampled:** across 5,698 transactions, the mean share of the ledger's block limits a transaction took was 2.06% for persistent writes, 0.65% for compute and 0.45% for bytes. The compute share is about 13 ms charged a transaction: 88% for applying the transaction, 11% for verifying its proof.
- **Ceiling:** at the mean write share, the 1.5 s Normal ceiling holds 36 transactions, so the fill under load reached the ceiling the parameters predict; blocks above 36 held lighter transactions. A separate paced fill test, median 31 and maximum 35, was limited by how fast the client submitted.
- **Caveats:** not the reference shape, and not the mainnet build.

### E. Proof size and verification under a newer proof system

*Supports: UC2.*

- **Setup:** one circuit (ECDSA over secp256k1 with Keccak, 66,796 rows), proved and verified under the ledger-9 proof system and under a newer midnight-zk version, with the circuit unchanged.
- **Result:** the proof shrank from 9.2 KB to 5.6 KB (39% smaller); verifying one proof went from 5.8 ms to 4.4 ms.
- **Caveat:** one circuit, not the Zswap or Dust circuits in a transfer; whether the 39% carries over is untested.

### F. Live chain readings

*Supports: the flat charge's mainnet value; the ledger version of the reference sample; the September transaction sizes.*

- **Flat charge:** the `ConfigurableTransactionSizeWeight` storage item was empty at block 2,635,708 (18 September 2026), so the runtime default of 20 ms of weight (20e9) applies.
- **Runtime version:** specVersion 22000 (ledger 8) across blocks 130,000 to 160,000, the range of the reference sample.
- **September traffic:** extrinsic sizes and composition for blocks 2,690,905 to 2,692,905 (22 September 2026), from the mainnet indexer: contract calls of one call plus one Dust spend, 8.3 to 9.4 KB.
- **To re-read:** `state_getStorage` at `twox128("Midnight") ++ twox128("ConfigurableTransactionSizeWeight")`; `state_getRuntimeVersion` at a block hash; the indexer's GraphQL `block` and `transactions` queries. The RPC endpoint the readings were taken from has since moved.

## Acknowledgements

Will be filled later.

## Copyright

This MPS is licensed under CC-BY-4.0.
