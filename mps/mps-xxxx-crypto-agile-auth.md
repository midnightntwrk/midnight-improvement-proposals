---
MPS: "0058"
Title: Crypto-agile authentication and persisted state in Compact
Authors:
  - Karmel Elshinnawi (Karmoola)
Status: Draft
Category: Core
Created: 17-Dec-2026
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

## **Abstract**

Compact contracts written today bind themselves to specific cryptographic schemes: elliptic-curve operations for in-circuit authentication and field-native hashes (Poseidon over the BLS12-381 scalar field) for values that are persisted on chain. When the network changes a scheme, for post-quantum migration or for a new proof system, every such contract must be rewritten, re-audited and redeployed, and persisted state built on the old hash becomes expensive or impossible to verify under the new prover.

This MPS states the problem of scheme lock-in at the contract level and asks for a way for Midnight to promise partners that their contracts will not need to be rewritten when the network's cryptography changes. It is solution-agnostic. It does not propose a specific signature scheme, hash or prover, and it does not depend on any other MPS or MIP.

## **Vision**

We'd like to assure dApp builders that their contracts will not need to be rewritten when schemes change. A partner deploys a contract on Midnight in 2027 and is still running the same contract, unchanged, after the network has moved to post-quantum signatures and a different proof system. Authentication inside the contract goes through a network-defined primitive whose underlying scheme the network can change by upgrade. Values the contract persists are hashed with a scheme that stays cheap to verify across provers. Users rotate to a successor key before their current scheme is deprecated, not after it is broken.

## **Problem**

**What exists.** Compact already separates `transientHash` and `transientCommit` (Poseidon, cheap in circuit, may change between versions) from `persistentHash` and `persistentCommit` (SHA-256, stable for stored values). That split is the right idea, but it stops at hashing. There is no equivalent for authentication. A contract that needs to check who is acting has two options: hash a secret key and compare (which works only for the contract's own users) or use the curve operations in the standard library (`ecMul`, `ecMulGenerator`, `ecAdd`, `hashToCurve`) to verify a signature or derive a public key inside the circuit. Signature verification primitives proposed or added so far (MPS-0010 ECDSA, MPS-0009 RSA, MPS-0011 native crypto primitives, MIP-0003 ECDSA support) each expose one named scheme directly to the contract.

- **Lock-in at the contract level.** Once a contract verifies a specific scheme in its circuit, the scheme is part of the contract. Changing it means a new circuit, a new verifier key, a new audit and a redeployment, plus migration of any state and any user keys tied to the old scheme. Every elliptic-curve scheme in use today is broken by a sufficiently large quantum computer, so every contract that does curve-based authentication in circuit is a contract that will have to be rewritten.
- **Lock-in in persisted state.** Poseidon over BLS12-381 is cheap today because the current prover (Halo2 with KZG over BLS12-381) works natively in that field. A post-quantum prover will most likely be lattice or hash based and work over a small field, around 64 bits. Verifying a 255-bit Poseidon hash there means emulating large-field arithmetic in circuit, at many times the cost. Hashes used only transiently can simply be swapped at an upgrade. Hashes that were persisted (commitments, Merkle roots, nullifiers, identifiers) must stay verifiable forever, so every contract that persisted them pays the emulation cost on every proof, or must migrate all of its state.
- Even where a contract could accept a new scheme, there is no network-level way for a key to name its successor ahead of time. If rotation only becomes possible after the old scheme is deprecated, an attacker who has broken the old scheme can register the successor instead of the legitimate owner. Rotation has to be set up while the current key is still sound.
- Today the cost falls on application developers and their users at the moment of migration, which is also the moment of highest risk. The network has no primitive it can point developers to instead, so the guidance "do not lock in a scheme" cannot be followed.

## **Use Cases**

**Tokenized deposits that outlive a scheme change.** A bank issues tokenized deposits on Midnight. The contract checks an authorized signer on every mint and redemption. When the network moves to post-quantum signatures, the bank expects the contract, its audit and its deposit records to carry over without a redeployment or a state migration.

## **Goals**

1. **Scheme-agnostic authentication in Compact.** A contract can verify that a message was authorized by a key without naming the signature scheme in its own code or circuit. The network, not the contract, selects the scheme, and can change it by upgrade. One illustration: a `transientVerifySignature` builtin, named by analogy with `transientHash`, meaning the implementation may change between network versions and callers must not persist assumptions about it.
2. **Persisted values that stay cheap across provers.** The standard library and documentation make it clear which hashes and commitments are safe to persist, and discourage persisting outputs of field-native hashes or curve points. A contract that follows the guidance has no state that becomes expensive to verify when the prover changes.
3. **Successor keys registered while the current key is sound.** A key can name its successor under a different scheme before the current scheme is deprecated. When the network switches, the successor takes over, and a successor cannot be registered by anyone who did not control the key while it was still secure.
4. The compiler, standard library and examples push users toward the agile primitives by default.
5. **Existing contracts keep working.** Nothing in the solution breaks deployed contracts. Contracts that already lock in a scheme continue to run; they simply do not get the durability guarantee.

## **Related Proposals**

| Proposal | Relationship |
| --- | --- |
| [MPS-0010 ECDSA/secp256k1 signature verification](https://github.com/midnightntwrk/midnight-improvement-proposals/blob/main/mps/mps-0010-sig-verify-ecdsa.md) | Adds a single named scheme to Compact; an example of the lock-in this MPS describes |
| [MPS-0011 Native crypto primitives](https://github.com/midnightntwrk/midnight-improvement-proposals/blob/main/mps/mps-0011-native-crypto-prims.md) | Keccak-256 and ECDSA recovery for stablecoin minting; same pattern |
| MPS-0009 RSA signatures | Same pattern |
| [MIP-0003 ECDSA support](https://github.com/midnightntwrk/midnight-improvement-proposals/blob/main/mips/mip-0003-ecdsa-support.md) | Implementation of MPS-0010 |
| [MIP-0013 Multi-key account authorization](https://github.com/midnightntwrk/midnight-improvement-proposals/blob/main/mips/mip-0013-account-authorisation.md) | Touches key management at the account level; a possible home for successor keys |
| [MIP-0022 Account recovery](https://github.com/midnightntwrk/midnight-improvement-proposals/blob/main/mips/mip-0022-account-recovery.md) | Closest existing mechanism to key succession |
| [MPS-0027 Domain separation](https://github.com/midnightntwrk/midnight-improvement-proposals/blob/main/mps/mps-0027-domain-separation.md) | Hashing hygiene; complementary |
| ML-DSA-87 signature support (PR #466) | Adds a post-quantum scheme beside Schnorr and ECDSA; complementary, no dependency |
| MPS-0051 Post-quantum spending authorization | Adds a scheme for spends; complementary |

## **Copyright**

This MPS is licensed under CC-BY-4.0.
