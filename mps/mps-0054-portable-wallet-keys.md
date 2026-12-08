---
MPS: "0054"
Title: Portable Wallet Keys for Native-Curve Contract Signatures
Authors:
  - Adam Cazes (adamcazes)
Status: Proposed
Category: Standards
Created: 05-DEC-2026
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

Compact contracts can verify a Schnorr signature on Jubjub, the curve embedded in Midnight's proof system, with native field arithmetic. The standard library exports `jubjubSchnorrVerify`, [MIP-0013](https://github.com/midnightntwrk/midnight-improvement-proposals/blob/main/mips/mip-0013-account-authorisation.md) makes Schnorr on Jubjub its base scheme, and [MPS-0052](https://github.com/midnightntwrk/midnight-improvement-proposals/blob/main/mps/mps-0052-non-native-signature-cost.md) measures one account operation at 26,922 rows under that scheme, against 61,912 with a secp256k1 signature and 163,482 with a P-256 WebAuthn signature.

A wallet that restores from a recovery phrase has no specified key for such signatures. Its key hierarchy defines secp256k1 keys, a Dust key and shielded keys. [MIP-0017](https://github.com/midnightntwrk/midnight-improvement-proposals/blob/main/mips/mip-0017-shielded-spend-auth/mip-0017-shielded-spend-auth.md) proposes a Jubjub key from the same seed, for shielded spends. Every contract-verified Jubjub key found in public code is created outside the hierarchy: sampled at random, taken from a passkey, or derived by a path one wallet chose for itself.

Nothing therefore makes two wallets restored from the same phrase arrive at the same key, and the DApp Connector API cannot return its public key or a signature. A right that a contract ties to such a key, such as a seat in a shared treasury or a membership, is backed up and recovered by rules private to one product. This MPS describes that gap and the alternatives that narrow it. It proposes no derivation or signature format.

## Vision

A user restores a recovery phrase in any conforming wallet and gets the same contract signing key, with the same public key, as in the wallet that first created it. A contract author names one signature convention, and every conforming wallet can produce signatures for it. The secret stays with the user's other keys, separate from the keys that spend, view or pay fees, and the wallet shows the user what is being signed. Mobile apps, hardware devices and custody systems can implement the same key from a written specification and test vectors, without depending on one SDK.

## Problem

Statuses are as of 5 December 2026.

### What is specified today

- **Key hierarchy.** The wallet [key management specification](https://github.com/midnightntwrk/midnight-wallet/blob/e7e51673afb0c3453d4b315812c4b7d2b73af671/docs/spec/Specification.md#key-management) derives keys at `m / 44' / 2400' / account' / role / index`. [MIP-0003](https://github.com/midnightntwrk/midnight-improvement-proposals/blob/main/mips/mip-0003-ecdsa-support.md) (Accepted) lists the roles: 0 and 1 for unshielded keys (Schnorr on secp256k1), 2 for Dust, 3 for shielded keys, and 4 for ECDSA on secp256k1. The wallet SDK (`@midnightntwrk/wallet-sdk-hd` 4.0.0) names those five roles and no other.
- **Jubjub scalars in the wallet.** The specification derives one: the output encryption secret key of the shielded role, sampled from the role seed with the separator `midnight:esk`. Shared with a trusted indexing service, "it acts as a viewing key". MIP-0017 (Proposed) adds a second, a spending key for shielded coins, sampled with the separator `midnight:osk[v2]`: "The seed is the existing Zswap HD role seed, not a newly specified wallet root derivation." Neither is meant for signatures that a contract verifies, and reusing either would mix contract approvals with viewing or spending authority.
- **Message signing.** [MIP-0031](https://github.com/midnightntwrk/midnight-improvement-proposals/blob/main/mips/mip-0031-message-signing/mip-0031-message-signing.md) (Proposed) specifies `signData` for the unshielded key, with exactly two schemes: `schnorr_bip340` and `ecdsa_secp256k1_sha256`. It foresees a later MIP "adding a third signature scheme, for instance".
- **Derived secrets.** [MIP-0015](https://github.com/midnightntwrk/midnight-improvement-proposals/blob/main/mips/mip-0015-wallet-derived-deterministic-secrets.md) (Proposed) lets a DApp ask the wallet for a deterministic secret. The secret is returned to the DApp, and the proposal lists "A general-purpose signing or encryption oracle" among its non-goals.
- **Verification in circuits.** The standard library's `jubjubSchnorrVerify` computes its challenge with `transientHash`, a function its documentation describes as "not guaranteed to persist between upgrades". MIP-0013 (Proposed) specifies Schnorr on Jubjub with a challenge from `persistentHash`, calls that "a deliberate rejection of the cheaper, circuit-optimised `transientHash` (Poseidon-family), whose output the toolchain does not guarantee across upgrades", and specifies the signer. Its keys belong to custody accounts: "Device keys are never derived from one another or from a shared seed." [MIP-0033](https://github.com/midnightntwrk/midnight-improvement-proposals/blob/main/mips/mip-0033-scoped-grants.md) (Proposed) names a wire scheme `schnorr_jubjub` for grantee keys, which "MUST be generated per connection".
- **An earlier decision.** [ADR-0017](https://github.com/midnightntwrk/midnight-architecture/blob/f91dcb499d034db4d955ed44f05afb889dd21401/adrs/0017-signature-scheme.md) (2024, in a repository that is now archived) chose BIP-340 Schnorr on secp256k1 as Midnight's general signature scheme. It weighted hardware wallet support as important and said of in-circuit efficiency: "This is weighted as a less important consideration, as there are no immediate plans to verify in circuit". Such plans now exist in the standard library, MIP-0013 and MIP-0033. This MPS does not ask to change that scheme.

### What is not specified

For a wallet that holds a recovery phrase and wants a key whose signatures a contract verifies on Jubjub, no document fixes:

1. Where the key comes from: a role, a separator on an existing role seed, or another construction, and whether one key serves an account, a contract or a purpose.
2. How seed bytes become a scalar modulo the order of Jubjub's prime-order subgroup: the input width, the byte order, the reduction and the zero case. The wallet specification's [scalar sampling](https://github.com/midnightntwrk/midnight-wallet/blob/e7e51673afb0c3453d4b315812c4b7d2b73af671/docs/spec/Specification.md#scalar-sampling) rule and MIP-0017 are precedents. Code in use applies other rules (see the table below).
3. How the public key is encoded and validated. Published encodings already differ: MIP-0017 compresses the point to 32 bytes, and MIP-0033 writes two affine coordinates.
4. Which signature convention applies and how nonces are produced. The conventions in use differ in the challenge hash, in what the challenge binds, in how it becomes a scalar, in the shape of the signature and in the checks on points.
5. How a DApp or a contract client asks for the public key and for a signature, and what the user is shown before approving. The DApp Connector API's `signData` accepts only `keyType: 'unshielded'`.

### Conventions in use

| Where | The key comes from | Challenge |
|---|---|---|
| Compact standard library and runtime (`jubjubSchnorrVerify`, `sampleJubjubSchnorrSk`, `jubjubSchnorrSign`) | a random sample | `transientHash`, reduced by a cast |
| MIP-0013, the Passport reference signer and Lace | a random sample, or in Lace a passkey secret reduced modulo the order | `persistentHash`, with a nonce ground until the hash is below the order |
| MIP-0033 `schnorr_jubjub`, off-chain form | one key per connection | a key-prefixed hash, reduced modulo the order |
| `midnight-did`, package `jubjub-schnorr` | SHA-256 of 32 random bytes, reduced modulo the order | its own challenge circuit, reduced to 248 bits |
| Gero Wallet's draft vault (the author's wallet) | the recovery phrase, by a path of its own | `transientHash`, reduced modulo the order |

Only the last derives the key from the recovery phrase, and by a rule that no other wallet shares. The standard library form is also still moving: an open pull request ([Compact 940](https://github.com/LFDT-Minokawa/compact/pull/940)) changes the type of the signature's response field and marks that as a breaking change.

### Consequences

- **Recovery is private to each product.** Nothing makes two wallets restored from the same phrase derive the same key, and no standard lets a second wallet find a key that the first one created. Keys sampled at random are outside the phrase altogether and need a backup of their own. The `midnight-did` key guide states the result for a DID controller: "If both secrets are lost, the DID remains resolvable but no update, rotation, service change, verification-method change, or deactivation can be performed".
- **Native-curve approvals are tied to one product.** Each signer registers a key of their own, so differing derivations would not by themselves stop three people from using three wallets. What stops them is that no other wallet holds a Jubjub signing key or offers a way to ask it for a signature.
- **Key separation is left to each wallet.** MIP-0003 gave ECDSA a role of its own because "A single secret key must never be used to produce both Schnorr and ECDSA signatures." The same discipline is needed here for other reasons: the wallet's existing Jubjub scalar can be shared as a viewing key, and MIP-0017's scalar authorises spends. Each wallet has to work out for itself that a contract signing key must be neither.
- **Each product carries its own cryptographic review.** Biased reduction of keys and nonces, zero keys and zero nonces, points outside the prime-order subgroup, non-canonical encodings, malleable signatures and nonce reuse are reviewed once per product instead of once for the ecosystem. The shared code shows how easily they are missed: toolchain 0.35.0 made `jubjubSchnorrVerify` reject the identity point as a public key, and the pull request above fixes a response field for which, in its words, "`response + k * order` verified for every `k` from 0 through 7".
- **Signer vendors have no target for this key.** MIP-0013 specifies a signer for the device keys of custody accounts. No document specifies a key derived from a recovery phrase, so a mobile app, a hardware device or a custody system that holds the phrase has nothing to build against and no test vectors.

### Evidence and its limits

- **One wallet derives such a key from the phrase.** Gero Wallet's draft shared-vault feature needed owner approval keys that a Compact circuit verifies. It derives them at `m/1854'/2400'/network'/role'/index'`, maps the BIP-32 child key to a Jubjub scalar with a wide hash, and signs with the standard library's challenge. Its source describes the path as "A GeroVault convention, documented as such; not a Midnight standard". Another wallet that restores the same phrase will not find these keys.
- **Midnight's identity stack expects wallets to hold such keys.** The DID binding specification in `midnight-verifiable-credentials` says: "A wallet or hardware-backed implementation SHOULD retain the scalar inside its signing boundary". The same document says the binding does not define key custody. In `midnight-did` the controller secret is 32 random bytes in private state, and its backlog has an open item: "Decide the production recovery story for lost controller secrets."
- **Lace holds a Jubjub key for custody accounts, by design not from the phrase.** Its source says: "The key is an independent scalar, never derived from a seed shared with any other device."
- **Limits.** The one wallet found that derives such a key from the recovery phrase is the author's, on an unmerged branch. No public request for this from a second team was found. Private repositories and closed-source wallets were not searched.

### Alternatives that narrow the gap

1. **Caller identity.** Since toolchain 0.35.0 a circuit can read `kernel.caller()`, the subject of [MPS-0029](https://github.com/midnightntwrk/midnight-improvement-proposals/blob/main/mps/mps-0029-compact-caller-identity.md). For a user's call it would tie an action to the unshielded address, with no signature in the circuit. The release notes say it cannot be used that way yet: "Until the ledger is changed to allow setting the top-level caller, you should read `kernel.caller()` only where you know that the call comes from a contract." Once it can, it gives one caller per call, so approvals from several people cannot be collected off-chain and submitted together.
2. **A derived secret mapped to a scalar.** With MIP-0015, "any conforming wallet reproduces the identical secret from the same seed, domain, and context". A contract library could fix how that secret becomes a Jubjub scalar, and the key would be portable. The page would hold the secret, and with it lasting authority: "Only the final `length`-byte secret crosses the connector boundary." MIP-0015 is Proposed, the DApp Connector API does not include it, and no library fixes the mapping.
3. **The wallet's secp256k1 keys, verified in-circuit.** The role 4 ECDSA key comes from the phrase by a shared rule, and the standard library has a verifier for that curve (`secp256k1EcdsaVerify`). OpenZeppelin's [`Secp256k1EcdsaMultisig`](https://github.com/OpenZeppelin/compact-contracts/blob/a33034ccdd4b2f0495afa7ea475039e26a2b54e0/contracts/src/multisig/Secp256k1EcdsaMultisig.compact) verifies secp256k1 ECDSA approvals in-circuit, and its source reports 57,341, 92,974 and 131,913 rows for the approval check at thresholds 1, 2 and 3. That is the cost MPS-0052 describes, and MPS-0052's first goal is to remove it: such an authorisation "should stay in the same proving domain (`k`) as its Jubjub-authorised equivalent, or within an agreed bounded factor". If that goal is met, the cost argument here weakens. The signing surface would still need work: MIP-0033 calls connector `signData` "a blind 32-byte signing surface".
4. **Custody accounts.** MIP-0013 and [MIP-0022](https://github.com/midnightntwrk/midnight-improvement-proposals/blob/main/mips/mip-0022-account-recovery.md) remove the phrase deliberately. MIP-0022: "The seed phrase is the single most common cause of both loss and theft in self-custody, and an account that never mints one cannot leak one." This MPS does not question that design. It concerns wallets that do hold a phrase, which includes every wallet built on the key hierarchy above. MIP-0022 keeps the two cases apart in the same way when it discusses MIP-0015's choice of seed-based derivation over a passkey secret: "For a wallet that already has a seed, that reasoning is sound and MIP-0015 is the right construction."

MPS-0052 describes the trade-off from the other side: "A product can either hold a software Jubjub key itself, which gives up the key-custody guarantees these signers provide, or verify `k1` or `r1` in-circuit and pay for it." This MPS does not dispute that. A key derived from a recovery phrase is a software key and no substitute for a passkey, a secure enclave or an HSM. For a wallet whose spending keys already come from that phrase, it has the same custody as the keys beside it.

One case is left without a standard answer: an approval that is signed inside the wallet, collected off-chain, submitted by another party, verified with native field arithmetic, and recoverable from the phrase.

### Lessons from other chains

- Zcash's [ZIP-32](https://zips.z.cash/zip-0032) later added hardened-only derivation, noting "we have seen no use cases for non-hardened derivation appear", and replaced ad-hoc key trees with a registry: ad-hoc derivation is "NOT RECOMMENDED for new protocols".
- [ZIP-216](https://zips.z.cash/zip-0216) records that the rules for encoding Jubjub points "required six specification revisions to get right".
- An Aleo wallet [library](https://github.com/demox-labs/aleo-hd-key) derived keys at a path of its own. Its README now calls that path "outdated (legacy)" and names a different standard path.

## Use Cases

- **A shared treasury.** Three officers of a company approve payments from a contract, each with their own wallet. Approvals are collected off-chain and one party submits them. With secp256k1 keys this needs no shared wallet, as OpenZeppelin's multisig shows, and it pays the proving cost MPS-0052 measures. To verify with native field arithmetic the keys must be on Jubjub, and then all three need the one product that holds such a key.
- **Recovery after a lost device.** An owner of that treasury loses a laptop and restores the phrase in a different wallet. The approval key is not there. The treasury is one signer short until the owner returns to the original software or the contract lets the key be replaced.
- **Membership and voting.** A contract registers each member's public key and counts signed votes in-circuit. A member who changes wallets cannot vote until they return to the first wallet or register again.
- **A DID controller.** The controller key of a Midnight DID is a Jubjub key made from random bytes in private state. No standard lets a wallet hold it or restore it from the phrase, and losing it leaves the DID unmanageable.
- **A DApp that wants an approval checked in-circuit.** `signData` returns a secp256k1 signature. For its ECDSA scheme, verification in a circuit costs what MPS-0052 measures. Its BIP-340 scheme has no verifier in the standard library. The DApp Connector API offers no native-curve signature.
- **A signer vendor.** A hardware wallet maker or a custody provider wants to support approvals for Midnight contracts from a recovery phrase it already holds. MIP-0013 gives it a signer for custody account device keys and nothing for this key.

## Goals

1. **Same phrase, same key.** Two independent wallet implementations derive identical public keys and verify each other's signatures against published test vectors.
2. **Separation.** The signing key shares no secret with spending, Dust, shielded, viewing or encryption keys, and learning one of them does not help to derive another.
3. **A convention both sides can cite.** Contract authors and wallets refer to the same named signature convention. It is verifiable in-circuit without foreign-field arithmetic, and its challenge has a definition that is stable across toolchain upgrades.
4. **No lasting secret reaches a page.** Signing happens where the user's other keys are held, and the user sees what they approve.
5. **Implementable anywhere.** The specification is complete at the byte level, with test vectors that include invalid keys and signatures, and can be implemented without the TypeScript SDK.
6. **Additive.** Existing roles, addresses and signatures do not change.

This MPS is resolved when the MIPs that meet these goals are Active, at least two independent wallets pass their test vectors, and at least one published contract library or standard verifies the resulting signatures. It should also be closed, with the reasoning recorded, if other mechanisms come to cover the use cases above.

## Expected Outcomes

- Users keep contract-bound rights when they change or restore wallets.
- Contracts with several signers work across wallets on the native curve, without the proving cost of a non-native signature.
- The ecosystem reviews one derivation and one signing convention, not one per product.
- Identity and credential libraries that expect a wallet-held Jubjub key get a wallet side to point to.
- Hardware and custody signers that hold a recovery phrase get a target to implement.

## Open Questions

1. Is this a new role in the existing hierarchy, a separator on an existing role seed (the approach of MIP-0017), a profile of MIP-0015's derivation used inside the wallet, or something else? The specification notes that the role and index levels "use public derivation for BIP-44 compatibility". Should this key use one-way derivation only?
2. Is there one key per account, per contract, or per contract and purpose? A public key, or a fixed commitment to it, that appears in the state of several contracts links them, and co-signers know each other's keys. Per-contract keys need a way to be found again after a restore.
3. Which signature convention should wallets support: the standard library's, MIP-0013's, both under distinct names, or one built on a version-pinned algebraic hash, which MIP-0013 anticipates as "a successor scheme"? ([MPS-0045](https://github.com/midnightntwrk/midnight-improvement-proposals/blob/main/mps/mps-0045-persistent-hash-to-field.md) is related.) If one key signs under two conventions, how are nonces kept apart?
4. Must nonce generation be specified so that constrained signers can be reviewed? MIP-0013 recommends deterministic derivation "hedged with randomness".
5. Is threshold signing in scope? MIP-0017 notes that a key created by distributed key generation "is not automatically recoverable from that wallet seed".
6. How are signed statements domain-separated from transactions, from other contracts and from other networks ([MIP-0021](https://github.com/midnightntwrk/midnight-improvement-proposals/blob/main/mips/mip-0021-domain-separation.md)), and how does a wallet show a statement made of field elements to a user?
7. Should key agreement on Jubjub (for example, delivery of confidential notes to a user's key) be covered by the same work or kept apart, given key separation?
8. May a seed-derived key be enrolled as a device of a MIP-0013 account, whose device keys are meant to be independent of any seed? If so, should it be marked as such?
9. How is a key at a fixed path replaced after a compromise?
10. What would a hardware signer need? Ledger's SDK lists the curve (`CX_CURVE_JUBJUB`) and a ZIP-32 Sapling derivation mode, and an open-source Ledger app for Zcash signs RedJubjub on the device. Those use Zcash's hash and encodings. Keystone's firmware notes say "we don't support signing Sapling Spends". No device was found that implements either Midnight convention. MIP-0017 says its own choice of Jubjub is "not a claim that Jubjub is intrinsically more secure or universally supported by secure elements".
11. If caller identity becomes usable for user calls and MPS-0052's goals are met, how much of this problem remains?

## Recommended MIPs

- **Wallet key for native-curve signing.** This MIP should define where the key comes from, how the scalar and the public key are produced, encoded and validated, and the test vectors. It addresses items 1 to 3 of "What is not specified" and goals 1, 2, 5 and 6.
- **Native-curve signatures in the wallet interface.** This MIP should define the named signature convention or conventions, how a DApp or a contract client requests the public key and a signature, and what the wallet must show. It addresses items 4 and 5 and goals 1, 3, 4, 5 and 6. MIP-0031 already foresees a MIP that adds a signature scheme.

## References (Optional)

Midnight proposals:

- [MIP-0003: ECDSA signature support](https://github.com/midnightntwrk/midnight-improvement-proposals/blob/main/mips/mip-0003-ecdsa-support.md)
- [MIP-0013: Multi-key Account Authorisation for Custody Contracts](https://github.com/midnightntwrk/midnight-improvement-proposals/blob/main/mips/mip-0013-account-authorisation.md)
- [MIP-0015: Wallet-derived deterministic secrets](https://github.com/midnightntwrk/midnight-improvement-proposals/blob/main/mips/mip-0015-wallet-derived-deterministic-secrets.md)
- [MIP-0017: Signature-Authorized Shielded Spends with VRF Nullifiers](https://github.com/midnightntwrk/midnight-improvement-proposals/blob/main/mips/mip-0017-shielded-spend-auth/mip-0017-shielded-spend-auth.md) and its [specification](https://github.com/midnightntwrk/midnight-improvement-proposals/blob/main/mips/mip-0017-shielded-spend-auth/specification.md)
- [MIP-0021: Domain-Separation Convention](https://github.com/midnightntwrk/midnight-improvement-proposals/blob/main/mips/mip-0021-domain-separation.md)
- [MIP-0022: Recovery Paths for Custody Accounts](https://github.com/midnightntwrk/midnight-improvement-proposals/blob/main/mips/mip-0022-account-recovery.md)
- [MIP-0031: Midnight Message Signing](https://github.com/midnightntwrk/midnight-improvement-proposals/blob/main/mips/mip-0031-message-signing/mip-0031-message-signing.md)
- [MIP-0033: Scoped Grants and dApp Connection for Custody Accounts](https://github.com/midnightntwrk/midnight-improvement-proposals/blob/main/mips/mip-0033-scoped-grants.md)
- [MPS-0029: Caller Identity Access in Compact Circuits](https://github.com/midnightntwrk/midnight-improvement-proposals/blob/main/mps/mps-0029-compact-caller-identity.md)
- [MPS-0045: Persistent Full-Range Hashing into the Native Field](https://github.com/midnightntwrk/midnight-improvement-proposals/blob/main/mps/mps-0045-persistent-hash-to-field.md)
- [MPS-0052: Proving Cost of Non-Native Signature Verification](https://github.com/midnightntwrk/midnight-improvement-proposals/blob/main/mps/mps-0052-non-native-signature-cost.md)

Midnight specifications and code:

- Wallet specification: [`docs/spec/Specification.md`](https://github.com/midnightntwrk/midnight-wallet/blob/e7e51673afb0c3453d4b315812c4b7d2b73af671/docs/spec/Specification.md) in `midnightntwrk/midnight-wallet`
- Wallet SDK roles: [`packages/hd/src/HDWallet.ts`](https://github.com/midnightntwrk/midnight-wallet/blob/e7e51673afb0c3453d4b315812c4b7d2b73af671/packages/hd/src/HDWallet.ts) in `midnightntwrk/midnight-wallet`
- DApp Connector API: [`src/api.ts`](https://github.com/midnightntwrk/midnight-dapp-connector-api/blob/7dfad9c17a6f6e64f187c9b46aa5aa7322d81039/src/api.ts) in `midnightntwrk/midnight-dapp-connector-api`
- ADR-0017, signature scheme: [`adrs/0017-signature-scheme.md`](https://github.com/midnightntwrk/midnight-architecture/blob/f91dcb499d034db4d955ed44f05afb889dd21401/adrs/0017-signature-scheme.md) in `midnightntwrk/midnight-architecture` (archived)
- Compact standard library: [`compiler/standard-library.compact`](https://github.com/LFDT-Minokawa/compact/blob/db08780d48c083a2feddd49eb37023ba82022914/compiler/standard-library.compact), its [`transientHash` documentation](https://github.com/LFDT-Minokawa/compact/blob/db08780d48c083a2feddd49eb37023ba82022914/doc/api/CompactStandardLibrary/exports.md), the runtime signer in [`runtime/src/utils.ts`](https://github.com/LFDT-Minokawa/compact/blob/db08780d48c083a2feddd49eb37023ba82022914/runtime/src/utils.ts) and the [toolchain 0.35.0 release notes](https://github.com/LFDT-Minokawa/compact/blob/db08780d48c083a2feddd49eb37023ba82022914/doc/release-notes/toolchain-0.35.0.md), in `LFDT-Minokawa/compact`
- Passport reference signer: [`contract/src/wallet/signer.ts`](https://github.com/midnightntwrk/passport/blob/0a99f782d7bc8a8e587012e987fea927b51d7126/contract/src/wallet/signer.ts) in `midnightntwrk/passport`
- Midnight DID: [`packages/jubjub-schnorr/src/signing.ts`](https://github.com/midnightntwrk/midnight-did/blob/e5b9209f3ac57f60497d0874e62afdae8cb7e411/packages/jubjub-schnorr/src/signing.ts), [`packages/api/src/private-state.ts`](https://github.com/midnightntwrk/midnight-did/blob/e5b9209f3ac57f60497d0874e62afdae8cb7e411/packages/api/src/private-state.ts), the [key model guide](https://github.com/midnightntwrk/midnight-did/blob/e5b9209f3ac57f60497d0874e62afdae8cb7e411/docs-site/guide/key-model.md) and the [production readiness backlog](https://github.com/midnightntwrk/midnight-did/blob/e5b9209f3ac57f60497d0874e62afdae8cb7e411/docs/production-readiness-backlog.md), in `midnightntwrk/midnight-did`
- DID binding specification: [`spec/midnight-did-binding.md`](https://github.com/midnightntwrk/midnight-verifiable-credentials/blob/937827f6d7bb3fa928a70ed81805bdecb77907b9/spec/midnight-did-binding.md) in `midnightntwrk/midnight-verifiable-credentials`

Other wallets and libraries:

- Lace custody account signer: [`packages/module/passport-account/src/acc/signer.ts`](https://github.com/input-output-hk/lace/blob/6d7ee91d513a6a4312360f365c9e7099050c5ef9/packages/module/passport-account/src/acc/signer.ts) and [`ceremony/passkey.ts`](https://github.com/input-output-hk/lace/blob/6d7ee91d513a6a4312360f365c9e7099050c5ef9/packages/module/passport-account/src/ceremony/passkey.ts) in `input-output-hk/lace`
- OpenZeppelin multisig: [`contracts/src/multisig/Secp256k1EcdsaMultisig.compact`](https://github.com/OpenZeppelin/compact-contracts/blob/a33034ccdd4b2f0495afa7ea475039e26a2b54e0/contracts/src/multisig/Secp256k1EcdsaMultisig.compact) in `OpenZeppelin/compact-contracts`
- Gero Wallet's draft vault key path: [`src/shared/gerovault/midnight/keys/paths.ts`](https://github.com/Gero-Labs/gerowallet/blob/e3e9b8e2f92d0929bf45dacbd5e12c02e21ab7f7/src/shared/gerovault/midnight/keys/paths.ts) in `Gero-Labs/gerowallet`

Outside Midnight:

- [ZIP-32: Shielded Hierarchical Deterministic Wallets](https://zips.z.cash/zip-0032)
- [ZIP-216: Require Canonical Jubjub Point Encodings](https://zips.z.cash/zip-0216)
- [Aleo HD key library](https://github.com/demox-labs/aleo-hd-key)
- Ledger SDK: [`include/ox_ec.h`](https://github.com/LedgerHQ/ledger-secure-sdk/blob/76e987b25b48b3642e79f3ddc0c65aded41c8ad2/include/ox_ec.h) and [`include/os_hdkey.h`](https://github.com/LedgerHQ/ledger-secure-sdk/blob/76e987b25b48b3642e79f3ddc0c65aded41c8ad2/include/os_hdkey.h)
- Zcash Sapling app for Ledger: [`app/rust/src/redjubjub.rs`](https://github.com/Zondax/ledger-zcash/blob/d8c549c55a2f9c8e13ae50eca3212301034c142d/app/rust/src/redjubjub.rs) in `Zondax/ledger-zcash`
- Keystone firmware, Zcash notes: [`rust/apps/zcash/src/README.md`](https://github.com/KeystoneHQ/keystone3-firmware/blob/bd06fe2e461a066c9f5861f5b182ed52aafa9130/rust/apps/zcash/src/README.md)

## Acknowledgements

This document builds on the published work it cites, in particular MIP-0013, MIP-0017, MIP-0033 and MPS-0052.

## Copyright

This MPS is licensed under CC-BY-4.0.
