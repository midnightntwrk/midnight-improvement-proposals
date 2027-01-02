---
MPS: X
Title: XRP Trustless Integration to Passport
Authors:
  - Stephanie Mellott (@Island-Ghost)
Status: Proposed
Category: Standards
Created: 31-Dec-2026
Requires: none
Replaces: none
MIP: none
---

<!--
 Copyright 2026 Midnight Foundation

 Licensed under the Apache License, Version 2.0 (the "License");
 you may not use this file except in compliance with the License.
 You may obtain a copy of the License at

     http://www.apache.org/licenses/LICENSE-2.0

 Unless required by applicable law or agreed to in writing, software
 distributed under the License is distributed on an "AS IS" BASIS,
 WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 See the License for the specific language governing permissions and
 limitations under the License.
-->

## Abstract

Millions of users and merchants already hold and settle native XRP (and XRPL-native stablecoins such as RLUSD) directly on the XRP Ledger (XRPL). Bringing XRPL users into Midnight Passport today is often assumed to require a custodial wrapped-asset bridge (such as locking XRP in a multisig vault to mint wrapped tokens on Midnight). For many real-world payment, identity, and compliance workflows—such as age-gated checkout, jurisdiction checks, KYC tier verification, and merchant authorization—locking user funds in a bridge introduces unnecessary custody risk, issuer freeze/clawback insolvency risk, and cross-chain operational overhead.

Midnight Passport is designed to serve as a user-centric identity, credential, and zero-knowledge authorization layer. As of December 2026, Midnight Passport's first SDK beta (`v0.1.0-beta.0`) covers accounts, sign-in, and spending limits; proofs of age, jurisdiction, or KYC tier are not part of it yet and depend on a later Passport version (planned for Passport v2) or another private credential standard (such as `MIP-0032`). Yet Midnight has no shared standard for **trustless, zero-custody XRP integration with Midnight Passport**, where native XRP settles directly on XRPL while Passport and Midnight zero-knowledge proofs shield sensitive identity and eligibility data, produce replay-resistant verification receipts, and abstract Midnight `DUST` transaction fees for XRPL users who do not hold `NIGHT`.

This MPS defines the problem space for trustless, zero-custody XRP integration with Midnight Passport in a solution-agnostic manner, cleanly separated from custodial wrapped-asset bridge standards.

## Vision

An XRP holder can sign in with Midnight Passport directly from their existing XRPL wallet experience, privately prove eligibility (such as age 18+/21+, non-blocked jurisdiction, KYC tier, or credential validity) using Midnight zero-knowledge proofs without exposing personal data to merchants or the public XRPL ledger, and settle native XRP (or XRPL-native assets like RLUSD) directly peer-to-merchant on XRPL—with **zero custody, zero wrapped tokens, and zero Midnight gas-token onboarding friction**.

Merchants, XRPL wallets, and Midnight Passport applications interoperate using shared verification receipts, canonical signing summaries, honest privacy-boundary disclosures, and transparent, capacity-bounded `DUST` fee sponsorship backed by registered `NIGHT` (held on Midnight or on Cardano).

## Problem

Connecting native XRP workflows to Midnight Passport without introducing a custodial bridge exposes five concrete gaps that existing single-chain Midnight standards do not address:

1. **Custodial bridge assumptions block low-risk XRP ↔ Passport adoption.**
   Treating wrapped tokens as the only way to connect XRP to Midnight forces every Passport integration—even simple checkout or compliance-gated payments—to inherit federated multisig custody risk, committee attestation trust, deposit/withdrawal edge correlation, and IOU issuer freeze/clawback insolvency hazards. Applications that only need Midnight's data-shielding ZK proofs and Passport login have no standardized zero-custody pattern.

2. **No standard binding or failure-handling model between Midnight eligibility receipts and native XRPL settlement.**
   Neither XRPL nor Midnight natively observes the other chain. When a user proves an eligibility policy (such as over-18, jurisdiction, or KYC tier) on Midnight and settles native XRP on XRPL, merchants and verifiers lack a standard way to bind a validated XRPL payment (or native XRPL escrow) to a finalized, replay-resistant Midnight proof receipt, define who confirms that an order is both proven and paid, or handle partial failures (such as a payment sent without a valid proof, paid late, paid short, or paid twice, where XRPL requires a new outbound payment to refund).

3. **No safe, structurally non-submittable XRPL ↔ Passport account-linking and signing-summary convention.**
   Linking an XRPL account with a Midnight Passport session—or requesting an XRPL signature inside a Passport-aware wallet—carries phishing and replay risks if signing payloads are mutable transactions or if human approval summaries are built from untrusted client JSON instead of decoded canonical XRPL binary transaction bytes.

4. **Midnight `DUST` fee friction blocks native XRP users from generating ZK proofs.**
   Even with zero wrapped tokens and native XRPL settlement, executing a Midnight eligibility proof transaction requires Midnight `DUST`. Everyday XRP holders do not hold `NIGHT` or `DUST`. Conversely, `DUST` capacity is strictly finite and generates over time from registered `NIGHT` (held on Midnight or on Cardano—with mainnet registrations today backed by `NIGHT` on Cardano); concurrent sponsorship must prevent one user from exhausting capacity or users from blocking each other. Without a standardized, abuse-resistant sponsorship and capacity-transparency model, integrations stall on UX friction or fail under concurrent load.

5. **Public-settlement vs. shielded-data privacy boundaries are easily conflated.**
   In a zero-custody architecture, XRP payment amounts, timestamps, and XRPL addresses remain publicly visible on XRPL, while Midnight ZK proofs shield personal identity, date of birth, and KYC attributes. Unlinkable proofs alone do not make purchases unlinkable: two shops can still match a customer by their payer XRPL address (often the largest linkability leak) or their Passport sign-in account (`MIP-0033` §10 leaves unlinkable sign-in to a later MIP). When a proof is a public transaction, anyone can also try to match it to an XRPL payment by time—and a shorter proof-to-payment window makes time-correlation easier, not harder. In addition, mobile users who delegate proof generation to a remote proof server (`MPS-0004`) expose their private witness inputs to that server unless explicitly disclosed and mitigated.

## Use Cases

### 1. Age- and jurisdiction-gated native XRP / RLUSD checkout
A user wants to purchase an age-restricted or jurisdiction-restricted product using native XRP or RLUSD from their XRPL wallet. They sign in with Midnight Passport, generate a private Midnight ZK proof confirming they satisfy the merchant's policy (for example, `18+` and non-sanctioned jurisdiction) without revealing their date of birth, name, or documents, and sign a native XRPL payment (or native XRPL escrow release) bound to the checkout receipt. Neither a bridge nor a third-party custodian ever holds user funds before settlement.

### 2. Order-scoped compliance without exposing raw identity attributes
A Midnight Passport holder shops at two independent XRP merchants in the same week. Both merchants require proof of KYC tier and valid non-expired credentials anchored to consensus time. Each checkout uses an order-scoped receipt commitment so replay of an old proof against a new order is cryptographically prevented and neither merchant ever receives personal identity documents, while users are clearly informed what remains linkable on XRPL or via Passport sign-in.

### 3. Credential issuer key rotation and expiry enforcement
A credential issuer rotates its signing key epoch or a user's credential expires. Subsequent checkout attempts using stale credentials or revoked key epochs must fail deterministically inside Midnight's ZK verification circuit without requiring the user to reveal raw credential fields publicly.

### 4. Frictionless mobile wallet UX with merchant- or operator-funded `DUST` sponsorship
A mobile XRPL wallet user (for example inside an XRPL xApp or Passport-enabled mobile flow) initiates a Passport ZK eligibility check without holding `NIGHT` or `DUST`. A capacity-bounded `DUST` sponsor—backed by registered `NIGHT` on Midnight or Cardano—pays the Midnight transaction fee without concurrent users blocking each other, transparently reporting remaining capacity. Where a phone cannot generate the ZK proof locally and delegates proving to a remote proof server, the user is told beforehand who operates that server and what data it can see.

## Goals

Solutions addressing this problem space should achieve the following outcomes:

1. **Zero-custody, bridge-free XRP integration:** Users retain full self-custody of native XRP (and XRPL-native assets such as RLUSD) in their own XRPL wallet; no bridge vault, wrapped token, or intermediary asset custody is required to use Midnight Passport and Midnight ZK proofs.
2. **Private, replay-safe eligibility proofs:** Eligibility verification (such as age thresholds anchored to consensus time, KYC tier, jurisdiction rules, credential expiry, and issuer key-epoch rotation) executes privately inside ZK without disclosing personal attributes, emitting order-scoped, replay-resistant proof receipts.
3. **Explicit cross-chain confirmation and partial-failure rules:** Every design names who confirms that an order is both proven and paid (verified via finalized Midnight state and validated XRPL `meta.delivered_amount`), and specifies what happens when that party is wrong or offline. It states whether the payer must be the same person who proved, enforces that one payment counts for one order, and defines what happens to funds when an order is paid without a valid proof, paid late, paid short, or paid twice—without publishing sensitive identity data on XRPL.
4. **Safe XRPL ↔ Passport linking and truthful signing:** A signature given to link an account can never move funds and cannot be used twice (structural non-submittability, not mere intent), and users see approval summaries reflecting what they are actually signing from the decoded canonical XRPL binary bytes.
5. **Accessible, abuse-resistant `DUST` sponsorship:** Users can generate proofs without holding `NIGHT` or `DUST`. One user cannot exhaust a sponsor's `DUST`, concurrent users do not block each other, and a sponsor surfaces when capacity is running low. `DUST` is finite and generated over time by registered `NIGHT`, held on Midnight or on Cardano.
6. **Honest privacy and proof-server disclosures:** Standards distinguish clearly between shielded identity/eligibility data on Midnight and linkable metadata (XRPL payer/payee addresses, amounts, timing, and Passport sign-in accounts). When a proof is generated on someone else's server rather than locally on the user's device, users are told before their data goes there who runs that server and what it can see.

## Non-Goals

This MPS explicitly does **not**:
- Define custodial bridges, multisig/MPC vaults, or wrapped XRPL token representations (`sXRP`, `sIOU`, `sMPT`) on Midnight (addressed separately in the XRPL shielded asset representation & custody interoperability MPS, PR #513).
- Claim that native XRPL settlement hides payment amounts, XRPL addresses, or cross-merchant payer linkability on the public XRPL ledger.
- Require XRP or any XRPL asset to generate Midnight `DUST` (`DUST` is generated only by registered `NIGHT` on Midnight or Cardano).
- Mandate a single mobile wallet vendor, proprietary xApp runtime, or specific KYC/credential issuer.

## Expected Outcomes

Addressing this problem space enables:
- A lower-risk onboarding path for XRP users and merchants into **Midnight Passport** (as Passport credential support matures alongside `MIP-0032` / Passport v2) without waiting for high-risk custodial bridge audits or wrapped-asset liquidity.
- Reusable, privacy-preserving eligibility and compliance primitives (18+/21+, jurisdiction, KYC tier) that pair Midnight's core strength—shielding sensitive data with zero-knowledge proofs—with XRPL's fast native settlement and escrows.
- Consistent security baselines for XRPL ↔ Passport account linking, decoded-byte signing summaries, remote proof-server disclosures, and finite-capacity `DUST` sponsorship.
- A clean separation between zero-custody Passport utility and optional custodial private-balance bridges developed independently on their own audit timelines.

## Open Questions

Community and editor input is needed on the following questions before normative MIPs are finalized:

1. **Receipt binding carrier on XRPL:** XRPL `DestinationTag` is a 32-bit routing field already depended on by exchanges and merchants, and `InvoiceID` is limited to `Payment` transactions; a standardized `Memo` carrying only an order-scoped, salted receipt commitment works across `Payment`, `Escrow`, and `Check` (with native XRPL escrow conditions as another zero-custody option). Because XRPL attaches no ledger-enforced validation semantics to memos, binding verification is necessarily off-chain against finalized Midnight state. What canonical `MemoType` namespace, entropy requirements, and size bounds should a normative MIP specify?
2. **Credential, issuer trust, and revocation registries:** How should Midnight Passport dApps and merchants discover trusted credential issuers, verify issuer key-epoch rotations, and handle unlinkable revocation (aligning with `MIP-0032` and upcoming Passport v2 credentials)? If XRPL's public Credentials feature is referenced at all, should standards restrict it strictly to optional issuer-account discovery—never storing user eligibility facts on public XRPL?
3. **Cross-chain linkability and expiry bounds:** Creating ephemeral XRPL receiving addresses incurs XRPL base reserves (currently 1 XRP on mainnet) and `AccountDelete` fees/lockups (`0.2 XRP` burn plus `Sequence + 255`), so per-order merchant addresses are likely advisory rather than normative unless XRPL's Sponsor amendment activates. Likewise, expressing proof-to-payment expiry in **XRPL ledgers (`LastLedgerSequence`)** avoids wall-clock ambiguity, while shorter windows tighten replay resistance at the cost of making time-correlation easier. What defaults and disclosures strike the right balance?
4. **Sustainable `DUST` sponsorship economics:** What standard headers, error codes, and capacity-telemetry fields should `DUST` sponsors expose so merchant-funded or ecosystem sponsor pools backed by Cardano or Midnight `NIGHT` can interoperate reliably under finite `DUST` generation?
5. **Passport connector scope:** Should XRPL structural non-submittable linking and decoded-byte approval summaries be specified as an XRPL-specific profile under a generic multi-chain Midnight Passport connector MIP, or as an independent XRPL extension?

## Recommended MIPs

Solutions should be split into focused, independent MIPs:

1. **Zero-Custody XRPL Settlement & Midnight Passport Eligibility Receipt Standard (Standards MIP):**
   Defines private Midnight ZK eligibility proof requirements (policy commitments, consensus-time / `LastLedgerSequence` bounds, issuer key-epoch rotation, unlinkable revocation alignment with `MIP-0032`), explicit dual-chain confirmation & partial-failure rules, and canonical binding between finalized Midnight proof receipts and validated native XRPL settlement (`delivered_amount` / native XRPL escrow).
2. **Midnight Passport XRPL Wallet Connector & Non-Submittable Account Linking (Ecosystem / Standards MIP):**
   Defines an XRPL profile with structurally non-submittable XRPL ↔ Passport link challenges, single-use nonce verification, canonical human-readable approval summaries rendered strictly from decoded XRPL binary transaction bytes, and must-accept / must-reject test vectors.
3. **Scoped, Capacity-Transparent `DUST` Fee Sponsorship for Passport Cross-Chain Flows (Ecosystem / Libraries & Tooling MIP):**
   Defines allowlisted contract/circuit policy checks, concurrent UTXO coordination, rate-limiting/budget enforcement, and capacity telemetry for sponsoring Passport ZK proof transactions on behalf of non-`NIGHT` users.

## References

- `MPS-0001`: Midnight Problem Statement Process
- `MPS-0003` / `MIP-0008`: CAIP-2 Network Identifiers for Midnight
- `MPS-0004`: Trusted Proof Serving
- `MPS-0043`: Selective Disclosure
- `MPS-0049`: Soulbound Shielded Attestations
- `MPS-0058`: Crypto-agile authentication and persisted state in Compact
- `MIP-0021`: Domain-Separation Convention
- `MIP-0032`: Private Credential Registry
- `MIP-0033`: Midnight Passport Scoped Authorization / Grants
- Midnight Docs: Managing `DUST` (including `DUST` generated from registered `NIGHT` on Cardano and Ledger 9)
- Related Draft MPS (PR #513): *Shielded Representation and Custody Interoperability of XRPL Assets on Midnight* (separate custodial wrapped-asset track)
- XRPL Documentation: Native Payments (`meta.delivered_amount`), Escrows, `LastLedgerSequence`, Reserves & `AccountDelete`, Sponsor Amendment, Bouncing/Refund Payments, and Canonical Binary Codec

## Acknowledgements

Thank you to the Midnight community members, Passport reviewers, XRPL builders (`@Beo-Halfhand`, `@CorvusZK-1`, `@terramike`, `@zbits33-alt`), and teammates whose security and protocol feedback shaped this zero-custody problem statement.

## Copyright

This MPS is licensed under CC-BY-4.0.
