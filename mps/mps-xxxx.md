---
MPS: X
Title: Shielded Representation and Custody Interoperability of XRPL Assets on Midnight
Authors:
  - Stephanie Mellott (@Island-Ghost)
Status: Draft
Category: Standards
Created: 30-Dec-2026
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

The XRP Ledger (XRPL) natively supports three distinct fungible asset classes: native XRP, Trust Line IOUs (such as regulated stablecoins), and Multi-Purpose Tokens (MPTs). Midnight has no shared standard for representing these asset classes as native shielded tokens, defining the custody and redemption invariants required to keep supply conserved across both ledgers, or setting expectations for the privacy boundary when funds cross from a fully public ledger into Midnight.

Without an agreed problem definition and shared standards, every team connecting XRPL to Midnight will invent incompatible token identifiers, handle XRPL-specific settlement and issuer hazards inconsistently, and expose users to fragmented liquidity, spoofed metadata, stranded redemptions, and unstated identity linkability.

This MPS defines the problem space for representing and moving XRPL assets on Midnight in a solution-agnostic manner. It does not prescribe a specific bridge contract, custody operator, signature scheme, or wallet integration. Instead, it frames the asset-model gaps, XRPL protocol hazards, custody trust questions, and privacy boundaries that subsequent MIPs should address cleanly and independently.

## Vision

Holders and issuers of XRP, XRPL Trust Line IOUs, and XRPL MPTs can transact those assets on Midnight as standard shielded native tokens (`MIP-0011`) with unambiguous provenance (`MIP-0018`), verifiable supply conservation, predictable redemption back to XRPL, and clear disclosure of both custody assumptions and public-ledger linkability. Wallets, Custody Accounts (`MIP-0012`), indexers, and applications recognize XRPL-backed assets consistently without per-application ticker heuristics or opaque custody rules.

## Problem

Midnight provides foundational primitives for shielded native tokens (`MIP-0011`), domain-separated identifiers (`MIP-0021`), on-chain token metadata (`MIP-0018`), and CAIP-2 network identification (`MIP-0008`). Bridging XRPL assets into Midnight exposes four concrete gaps that single-chain Midnight standards do not cover:

1. **No canonical mapping across XRPL's three asset primitives.**
   XRPL does not use a uniform token interface. Native XRP (integer drops, 6 decimal places), Trust Line IOUs (identified by `(issuer, currency)` with 3-character ASCII or 160-bit hex currency codes and decimal floating-point precision), and Multi-Purpose Tokens (identified by a 192-bit `MPTokenIssuanceID` with explicit `AssetScale` and issuance flags) differ in identifier structure, precision, and transfer rules. Without a shared representation convention, independent integrations produce incompatible Midnight token colors and inconsistent decimal scaling.

2. **XRPL settlement and issuer hazards break naive bridge assumptions.**
   XRPL payments and issued assets exhibit protocol behaviors that cause loss of funds or under-collateralization when ignored:
   - **Partial payments (`tfPartialPayment`):** A validated `tesSUCCESS` payment can deliver far less than `tx.Amount`; only `meta.delivered_amount` reflects actual credited value.
   - **Trust-line rippling (`tfSetNoRipple`):** If an omnibus XRPL vault holds trust lines to multiple issuers of the same currency code without `NoRipple` enabled on every line, third-party path payments can ripple through the vault and swap one issuer's IOU for another's without any vault signature, silently altering the asset mix backing Midnight supply.
   - **Transfer fees, freezes, and issuer clawback:** Trust Line IOUs and MPTs may enforce `TransferRate` / `TransferFee`, global or individual freezes, and issuer clawback (`lsfAllowTrustLineClawback`, `tfMPTCanClawback`). Notably, major regulated XRPL stablecoins (including Mainnet RLUSD) operate with clawback enabled, issuers can already modify transfer fees and freeze settings after launch, and planned XRPL mutable-MPT changes could allow post-issuance setting changes unless locked. Unlike public XRPL—where clawback targets a specific holder—a shielded Midnight pool is backed by an omnibus XRPL vault; if an issuer claws back custodied reserves while Midnight-side shielded tokens remain spendable, the resulting under-collateralization is unattributable to any individual shielded holder and socializes the shortfall across all holders unless explicitly bounded or prevented.
   - **Redemption failures, multi-signed transaction malleability, shielded refund asymmetry, and tag routing:** Outbound XRPL payouts can fail with `tec*` codes (for example, a normal trust-line IOU payment to an account lacking a trust line fails with `tecPATH_DRY`, which also has other causes so the code alone does not uniquely diagnose the failure, alongside `tecNO_AUTH`, `tecDST_TAG_NEEDED`, or insufficient reserve), and exchange or custodial deposits rely on `SourceTag` / `DestinationTag`. In addition, multi-signed XRPL transactions are malleable in hash when extra signatures are attached: a payout can finalize under a different transaction hash than the one being watched. Because Midnight callers are shielded, a contract cannot look up who initiated a failed redemption after the fact; recovery therefore requires a private refund claim established up front, paired with strict single-outcome mutual exclusion so that even under re-signed copies, late confirmations, or ambiguous XRPL history, either the XRPL payout succeeds or the Midnight refund claim opens—never both.

3. **Unresolved custody, event-reporting, governance, and provenance trust model.**
   Moving assets between XRPL and Midnight requires an XRPL custody mechanism, an event-reporting path that tells Midnight about XRPL deposits and payout outcomes, and a Midnight mint/burn authority. The ecosystem has not converged on the acceptable trust model—who controls the XRPL custody account, who (or what proof) reports XRPL state to Midnight, who holds emergency pause or mint-cap authority, how supply conservation is audited across both chains, and how wallets separate authentic XRPL-backed assets from spoofed `MIP-0018` metadata emitted by untrusted contracts.

4. **Public-to-private privacy boundary is easily misunderstood or oversold.**
   XRPL is completely public: sender accounts, destination accounts, amounts, tags, and memos are permanently visible on-chain. Fresh addresses alone do not break the link: because the deposit amount is public on XRPL and `MIP-0011` mint amounts are public on Midnight, a deposit can often be matched to its mint by amount and time (and similarly for withdrawals when the burn amount is public). When an XRPL deposit targets a long-lived Midnight account or a withdrawal publishes a destination XRPL address in Midnight public contract state, the link is even more direct. There is no shared baseline defining what unlinkability mitigations should be required versus explicitly disclosed.

## Use Cases

### 1. Confidential XRP and XRPL stablecoin payments
An individual or treasury holding XRP or an XRPL Trust Line stablecoin wants to execute shielded settlements on Midnight while retaining deterministic redemption back to XRPL liquidity venues. Today, no shared asset identifier, provenance check, or redemption safety guarantee exists across Midnight wallets and applications.

### 2. Regulated RWA and MPT workflows
An institution issuing regulated assets on XRPL as Multi-Purpose Tokens wants holders to use those assets inside Midnight applications while preserving visibility into issuer-level attributes (such as transferability, lock/freeze status, and clawback capability). Today, Midnight applications have no standard way to represent MPT identities or surface issuer risk flags.

### 3. Spoof-resistant multi-wallet asset discovery
Two independent Midnight wallets and an indexer want to display a user's XRPL-backed shielded balance with verified symbol, decimals, and origin network (`xrpl:0` vs. `xrpl:1`). Today, any contract can emit arbitrary `MIP-0018` metadata claiming to represent XRP or an XRPL stablecoin, leaving consumers with no standard provenance boundary.

### 4. Recoverable deposit rejections and failed redemptions
A user sends an XRPL deposit from an exchange account carrying a `SourceTag` with an invalid memo, or initiates a withdrawal to an XRPL address that lacks the required Trust Line (causing the trust-line payment to fail with `tecPATH_DRY`). Both failures require deterministic, non-duplicable recovery paths so funds are neither stranded permanently nor refunded twice.

## Goals

Solutions addressing this problem space should achieve the following outcomes:

1. **Unambiguous, collision-free asset identity:** Native XRP, Trust Line IOUs, and MPTs map deterministically to Midnight token identifiers across XRPL networks (`xrpl:0`, `xrpl:1`, etc.) with exact integer/decimal handling and zero cross-asset or cross-network collisions.
2. **Verifiable conservation and XRPL hazard safety:** Minted Midnight supply never exceeds verified XRPL vault holdings (`delivered_amount`), accounting for transfer fees, partial payments, vault trust-line `NoRipple` enforcement, cross-chain replay protection, and issuer freeze/clawback exposure. Any asset whose issuer can claw back—now or via a later settings change—is accepted only with a written rule, established before the first deposit, specifying who absorbs any resulting shortfall, and issuer settings are re-checked continuously while the asset is in use rather than only at registration.
3. **Explicit custody, event-reporting, and provenance boundaries:** Every design clearly specifies its trust assumptions, operator set, key-rotation lifecycle, pause semantics, and how consumers verify authentic provenance rather than trusting ticker strings. Every design explicitly names who (or what proof) reports XRPL deposits and payout outcomes to Midnight, holds any trusted reporter to the same security bar as the vault's signers, and defines what happens when reports are wrong or stop arriving—a missing report never counts as a failed payout.
4. **Single-outcome failure recovery with complete-history proof:** Deposit rejections/refunds and outbound XRPL redemption failures (`tec*`, pre-flight vs. settlement state changes, expiry, late confirmations, crash recovery) have deterministic, auditable recovery semantics, including private claim paths for shielded withdrawers. A refund opens only when validated, gap-free XRPL history proves that no payout for that withdrawal went through or still can—including re-signed multi-sig copies under different transaction hashes and retries. Once a refund opens, no new payout for that withdrawal may be signed; neither a missing transaction hash nor a gap in ledger history is proof of failure.
5. **Honest privacy-boundary guarantees and disclosures:** Standards distinguish clearly between what is shielded on Midnight and what remains public on XRPL, define practical linkability mitigations, and require transparent user disclosure where correlation remains.
6. **Decoupled standards:** Asset representation conventions remain independent of any single custody architecture so custody models can evolve over time (for example, from federated multisig to distributed MPC/TSS or ZK consensus proofs) without breaking downstream wallets and applications.

## Non-Goals

This MPS explicitly does **not**:
- Prescribe a specific bridge smart contract, committee threshold, MPC protocol, or custody operator.
- Define XRPL wallet connectors, mobile wallet signing flows, account-linking protocols, or Midnight Passport / zero-DUST UX (these are separate wallet and ecosystem tooling problem domains).
- Claim end-to-end anonymity across the public XRPL ledger; XRPL transactions remain publicly observable.
- Specify core cryptographic primitives or post-quantum note-encryption schemes (addressed independently by `MPS-0050`, `MPS-0051`, and `MPS-0058`).

## Expected Outcomes

Addressing this problem space enables:
- Consistent representation and spoof-resistant discovery of XRP, XRPL IOUs, and XRPL MPTs across Midnight wallets, Custody Accounts, indexers, and dApps.
- Shared security and operational criteria for auditing XRPL ↔ Midnight bridges before real value is custodied.
- Lower integration cost for XRPL issuers and liquidity venues onboarding to Midnight.
- An upgrade path where stronger custody and verification models can supersede earlier ones without breaking asset conventions.

## Open Questions

Community and editor input is needed on the following questions before normative MIPs are finalized:

1. **Trust and custody model:** Who should be eligible to operate an XRPL custody vault under an ecosystem standard (independent M-of-N multisig, distributed MPC/TSS, or future ZK light-client verification)? Who should hold emergency pause authority, and should pauses always remain fail-closed until quorum unpause?
2. **Bridge-bound colors vs. canonical asset registry:** Should a Midnight token color bind to a specific bridge contract address (isolating per-bridge custody risk at the cost of requiring a trusted bridge allowlist and splitting liquidity), or should Midnight pursue a canonical governed asset registry?
3. **Issuer clawback and freeze policy:** Should standards reject clawback-enabled XRPL IOUs and MPTs by default, or allow opt-in representations with mandatory on-chain provenance flags, automatic pause rules, and an explicit up-front shortfall/loss-allocation rule specifying who absorbs an unattributable vault clawback?
4. **Cross-chain privacy floor:** Should stealth or ephemeral deposit targets and fresh exit addresses be normative requirements, or recommended best practices paired with mandatory linkability disclosure?
5. **Cryptographic agility:** How should cross-chain asset identifiers and attestations align with Midnight's post-quantum and crypto-agility work (`MPS-0050`, `MPS-0058`) without creating premature dependencies on Draft MIPs?

## Recommended MIPs

Solutions should be split into focused, independent MIPs rather than combined into a single specification:

1. **Canonical XRPL Asset Representation & Metadata Provenance (Standards MIP):**
   Defines deterministic Midnight representation rules, decimal/scale normalization, CAIP-19 / domain-separated identity conventions, and `MIP-0018` metadata provenance verification for native XRP, XRPL Trust Line IOUs, and XRPL MPTs—independent of any specific custody operator.
2. **XRPL Custody, Settlement Finality & Redemption Safety (Standards / Ecosystem MIP):**
   Defines custody trust-model disclosures, partial-payment and issuer-clawback/freeze rules, supply-conservation invariants, and single-outcome deposit/withdrawal failure-recovery semantics for XRPL ↔ Midnight bridges.

## References

- `MPS-0001`: Midnight Problem Statement Process
- `MPS-0003` / `MIP-0008`: CAIP-2 Network Identifiers for Midnight
- `MPS-0006`: Institutional Custody for Native Shielded Assets (ZSwap)
- `MPS-0033` / `MIP-0023`: Cross-chain mNIGHT to cNIGHT conversion
- `MPS-0050`: Post-Quantum Confidentiality for Zswap
- `MPS-0058`: Crypto-agile authentication and persisted state in Compact
- `MIP-0011`: Native Shielded Token Standard
- `MIP-0012`: Contract Custody of Midnight-Native Assets
- `MIP-0018`: On-Chain Token Metadata Emission
- `MIP-0021`: Domain-Separation Convention
- XRPL Documentation: Partial Payments (`tfPartialPayment` / `delivered_amount`), `NoRipple` (`tfSetNoRipple`), Trust Line Freeze & Clawback, Transaction Malleability, `tecPATH_DRY`, and Multi-Purpose Tokens (`XLS-33`)

## Acknowledgements

Thank you to the Midnight community members, editors, and peer reviewers whose feedback helped scope this problem statement cleanly before solution standardization.

## Copyright

This MPS is licensed under CC-BY-4.0.
