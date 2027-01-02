---
MPS: xxxx
Title: Confidential Token Streaming
Authors: Neeraj Choubisa <Kali-Decoder>
Status: Draft
Category: Standards
Created: 30-DEC-2026
Requires: none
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

Many payments are earned over time rather than owed at a single moment: tokens vest over years, grants are paid across a project, and salaries accrue through a month. Token streaming serves this pattern. Value accrues to a recipient as time passes, the recipient collects what has been earned, and the payer can end future accrual without taking back the past.

On transparent chains, streaming exposes who pays whom, how much, at what rate and since when. Midnight has the privacy primitives to avoid this, but no shared definition of a stream. Each application must decide for itself how value is held for two parties with opposing interests, how elapsed time is established, what observers learn from repeated activity, and what evidence each party can produce. Wallets and payment tools cannot support streams consistently, and errors in these decisions can cost recipients money they have already earned.

This MPS describes that gap, the constraints that make it difficult on Midnight, and the goals an acceptable solution should meet. It does not propose a design.

## Vision

A person can be paid as they earn, privately. They can see what they have earned and how much of it is funded, collect the funded portion without the payer's cooperation, and prove it to someone they choose. A payer can commit to a payment over time, end it fairly, and account for it. Observers do not learn the parties or the terms, and any information that remains visible is stated plainly.

A stream created in one application can be recognised by another wallet or tool that supports the same standard.

## Problem

**Midnight has no shared way to represent value that one party has earned over time while the remainder still depends on the future.**

### An earned entitlement is different from existing primitives

A transfer moves value once. A spending permission lets someone draw on another party's funds, within limits, until it is withdrawn. A stream sits between them: the past portion belongs to the recipient, and the future portion can still be changed.

Existing proposals cover neighbouring needs:

| Proposal | What it covers | What remains open |
|---|---|---|
| [MIP-0012](/mips/mip-0012-native-asset-custody.md) | Contract custody of assets on behalf of one account | Custody shared by two parties with different rights |
| [MIP-0033](/mips/mip-0033-scoped-grants.md) | Scoped spending permission that the account owner can revoke | Value the payer can no longer revoke because it has been earned |
| [MPS-0043](/mps/mps-0043-selective-disclosure.md) | Disclosure of specific shielded data to a chosen party | What a stream record needs to prove |
| [MPS-0055](/mps/mps-0055-high-volume-income-distributions.md) | Settling many fixed obligations within a payment window | Obligations that grow with time |
| [MPS-0056](/mps/mps-0056-confidential-contract-notifications.md) | Confidentially informing a party about contract activity | What a stream participant needs to be told |

An earlier proposal for [Private Mandates (PR #251)](https://github.com/midnightntwrk/midnight-improvement-proposals/pull/251), closed without being merged, addressed private, revocable authority for agents. It did not address earned value. [MIP-0004](/mips/mip-0004-fungible-token-standard-with-utxo.md) mentions streaming payments as a motivation but does not define them.

### Constraints that make this difficult

**1. Two parties depend on the same funds.** The recipient needs access to the earned portion and the payer needs access to the unearned portion. Spending a contract-held shielded coin requires its private description. Under MIP-0012, the description of the change left by a partial spend is returned privately to the caller, and the contract cannot verify that an encrypted record of a deposited coin matches that coin [[3]](#references). If these properties carry over to a shared arrangement, one party could withhold information the other needs to reach their funds.

**2. Time has to be established without exposing the terms.** Compact contracts can compare block time with a supplied value, but the documented operations do not return the current time as a value [[2]](#references). MIP-0033 records that the value supplied to such a comparison is disclosed, and that the block time a node uses to admit a transaction runs ahead of the wall clock, by 8 to 10 seconds in its local-network measurements [[4]](#references). The choice of time also has financial consequences: a party who can select a favourable time may claim too much, or reduce what the other has earned.

**3. Repeated activity reveals patterns.** Hiding amounts and parties does not hide that something happened. MIP-0012 documents that the contract address, number of events and their timing remain visible [[3]](#references). A stream may produce many related events, so regular activity can suggest a payment schedule even when each amount is hidden.

**4. Changes can conflict.** A recipient may collect at the same moment that a payer ends the stream. Both actions may have been prepared against the same earlier state, and a transaction that depends on state another transaction has since changed can be rejected, as [MPS-0046](/mps/mps-0046-non-contentive-message-numbering.md) describes. [MPS-0057](/mps/mps-0057-inclusion-time-multiply-divide.md) describes the related difficulty of computing products and quotients, such as interest accrual, against live state. Without defined behaviour, applications can disagree about what was earned, or a recipient's valid request can fail with no clear next step.

**5. Funding is easy to misunderstand.** A recipient may see value accruing without knowing whether funds exist to pay it. The same confidentiality that protects the payer can hide a shortfall.

**6. Evidence has competing audiences.** A recipient, payer, accountant and auditor each need different facts. MPS-0043 records that a shielded wallet's viewing key covers the whole wallet and cannot be narrowed to one counterparty or period, so sharing it reveals far more than one stream.

### Impact

- **Recipients** cannot compare the guarantees of two applications that both describe themselves as streaming.
- **Payers** must choose between public terms and application-specific private designs.
- **Developers** must solve custody, time, conflict and disclosure problems repeatedly, each with its own security risk.
- **Wallets and accounting tools** need a separate integration for every application.

Streaming is an established pattern elsewhere. ERC-1620 proposed a money streaming standard for Ethereum in 2018 [[1]](#references). Sablier brought fixed-term streams into use in 2019, and Superfluid introduced open-ended streams in 2020 [[5]](#references). Those systems demonstrate the payment pattern; they do not resolve the constraints above.

## Use Cases

**Token vesting.** A project commits tokens to a contributor over several years, with nothing available before an initial date. The contributor needs assurance that vested tokens cannot be withdrawn by the project. The project needs to recover the unvested portion if the contributor leaves. Today, public terms expose the contributor's compensation, while a private arrangement needs a custom design.

**Grant funding.** A treasury funds a team over one quarter and may end the grant early. The team needs to keep what it earned before that point, and the treasury needs a record it can reconcile. Today, the parties either rely on manual instalments or define their own rules for early termination.

**Confidential payroll.** An employer pays staff as they work and funds the arrangement one pay period at a time. Employees should not have salaries exposed to colleagues or the public, and need evidence of income for a lender or tax adviser. Today, no shared format lets a wallet show earned pay or produce that evidence.

Subscriptions, agent budgets and income distributions are related. They are in scope only where value becomes irrevocably earned over time. Cases that need only a revocable spending limit, or a single payment date, are addressed by the proposals listed above.

## Goals

In priority order, an acceptable solution should achieve the following.

1. **Protect earned value.** No action or inaction by the payer can reduce, block or reclaim funded value that has already been earned. The recipient can collect it without the payer's cooperation.
2. **Protect unearned value.** The recipient cannot collect more than has been earned. If a stream ends early, the payer can recover the unearned portion without the recipient's cooperation.
3. **Keep terms confidential.** For shielded assets, observers do not learn the parties, asset, amounts or rate by default. Every remaining disclosure is documented for each operation, including timing and frequency.
4. **Make funding clear.** Before relying on a stream, and at any time during it, a recipient can determine what is funded and what is only promised.
5. **Agree across implementations.** At least two independent implementations can recognise the same stream and, given the same terms and history, calculate the same earned amount, including at start and end dates, after rounding, and when actions conflict.
6. **Support limited evidence.** A participant can prove facts about one stream and one period to a chosen reader without disclosing unrelated activity.

## Expected Outcomes

- Recipients can understand and verify their guarantees before accepting a stream.
- Payers can make commitments over time without publishing compensation or treasury terms.
- Developers can reuse reviewed behaviour instead of designing custody and accrual rules independently.
- Wallets, payroll tools and accounting tools can support many applications through one integration.
- Users receive an accurate statement of what is private and what is still visible.

## Open Questions

1. **Shared custody.** Can both parties always reach their share of shielded funds, even if the other withholds information or disappears?
2. **Time.** How precise must elapsed time be, how much of it can be disclosed, and which party should bear any rounding difference?
3. **Activity leakage.** What can an observer infer from repeated events, and what level of leakage is acceptable for payroll and vesting?
4. **Funding.** Should a first standard require full funding, or also represent unfunded promises? If both, how is the difference made unmistakable?
5. **Asset types.** Should the initial scope cover shielded assets only, or unshielded assets too? If both, what confidentiality can a stream of unshielded assets honestly claim?
6. **Conflicting actions.** What should happen when collection and termination are submitted at nearly the same time?
7. **Pausing.** Is pausing a necessary part of a stream, or can ending one and starting another meet the same need?
8. **Recovery and transfer.** What happens if a recipient loses access, and should a right to future or earned value be transferable?
9. **Evidence.** What minimum facts do a recipient, payer and auditor each need, and which belong to the work on MPS-0043?
10. **Scale and fees.** How many simultaneous streams must be practical for one payer, and who pays the cost of collection?

## Recommended MIPs

These are suggested areas of work. None has been drafted.

- **Confidential token streaming.** Defines a stream's observable behaviour, the rights of each party, and outcomes when it changes or ends. Addresses goals 1 to 5.
- **Stream evidence and disclosure.** Defines the facts a participant can prove about a stream and period, aligned with work arising from MPS-0043. Addresses goal 6.
- **Stream discovery for wallets and tools.** Defines how participants learn of a stream and recognise its state, aligned with work arising from MPS-0056. Supports goal 5.

## References

1. [ERC-1620: Money Streaming](https://eips.ethereum.org/EIPS/eip-1620), Ethereum Improvement Proposals, 2018.
2. [Compact ledger data types: block time operations](https://docs.midnight.network/compact/ledger-adt), Midnight documentation.
3. [MIP-0012: Contract Custody of Midnight-Native Assets](/mips/mip-0012-native-asset-custody.md), sections 6.2 and 6.3, Rationale R7, Security Considerations S3 and S4.
4. [MIP-0033: Scoped Grants and dApp Connection for Custody Accounts](/mips/mip-0033-scoped-grants.md), sections 5.1 and 6.6.
5. [What Is Crypto Streaming and How Do Real-Time Payments Work?](https://financefeeds.com/what-is-crypto-streaming/), FinanceFeeds.

## Acknowledgements

None at draft stage.

## Copyright

This MPS is licensed under CC-BY-4.0.
