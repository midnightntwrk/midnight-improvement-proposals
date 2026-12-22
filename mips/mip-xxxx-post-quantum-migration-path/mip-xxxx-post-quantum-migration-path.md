---
MIP: "xxxx" # to be assigned
Title: Post-Quantum Migration Path
Authors:
  - Quantova Inc (quantova-inc)
Status: Draft
Category: Core
Created: 2026-11-29
Requires: none
Replaces: none
MPS: MPS-0050, MPS-0051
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

## Abstract

Moving Midnight to post quantum security is not one change but several, on
different layers, with replacements at different stages of maturity. A
standardised signature is ready today while a post quantum proof system that
matches Midnight's on chain verification cost is not, and the layers share
transaction formats, key derivation and the activation machinery of a hard fork.
This MIP sets one migration path across the four layers, spending authorisation,
consensus and bridge keys, application verification in Compact, and the proof
system. It orders the path by exposure and by maturity, fixes one crypto agility
mechanism so each primitive moves once to a post quantum scheme and can move again
later with no further format break, and names the problem statement that governs
each layer
([MPS-0050](/mps/mps-0050-post-quantum-confidentiality-zswap.md) and
[MPS-0051](/mps/mps-0051-post-quantum-spending-authorization.md) and the consensus,
soundness and Compact problem statements under review). KZG over BLS12-381 has no
drop in replacement today, so for the proof system this MIP fixes the mechanism
that will carry the chosen scheme and sets the terms for that choice rather than
making it now.

## Motivation

A migration that moves one primitive at a time, with a new address or transaction
format at each step, is slower and more error prone than one planned across the
whole stack, and the primitives do not fall independently. They share formats,
key derivation paths and the activation machinery of a hard fork, so the order in
which they move and the way each is identified on chain are decisions better made
together than four times over.

Two differences between the layers set the order of the path. The first is
exposure. A public key already on chain, an address key or a consensus session
key, is forgeable the moment a quantum computer exists with no action by the
holder, while a shielded ciphertext is a harvest now and decrypt later exposure
and a false proof can only be made after the fact. The second is maturity.
ML-DSA-65 under [FIPS 204](https://csrc.nist.gov/pubs/fips/204/final) is
standardised and ready for the signing and consensus layers, while KZG over
BLS12-381 and the Pedersen balance commitments have no standardised replacement. A
path that moves the ready layers first and sets the decision for the unsolved one,
rather than waiting for all four or shipping four unrelated changes, is the
subject of this MIP.

## Specification

### Scheme identification and agility

Every layer identifies its signature or commitment scheme by an explicit version,
never by field width. On the signing layers this is the enum extension that
[MIP-0003](/mips/mip-0003-ecdsa-support.md) used to add ECDSA beside Schnorr, and
that the ML-DSA-65 signature MIP uses to add a third variant. Addresses bind to
their scheme through a domain separator that follows
[MIP-0021](/mips/mip-0021-domain-separation.md), and every signed message and
ledger signature carries a scheme specific context string, so that a signature
made under one scheme can never be reinterpreted under another. On the proof
layer the same principle applies to the verifier key. A transaction names the
verifier key version it was proven under, and the ledger holds more than one
verifier key across a transition, so a new proof system can be introduced beside
the current one rather than in place of it.

This versioning is what lets each primitive move more than once. A later move
from ML-DSA-65 to another post quantum scheme, or from a first post quantum proof
system to a second, adds a version and does not break the format again.

### Ordering

The path activates in four stages, ordered by exposure and by the maturity of the
replacement.

1. Spending authorisation. ML-DSA-65 is added as a third signature scheme beside
   Schnorr and ECDSA, as specified in the ML-DSA-65 signature MIP that answers
   [MPS-0051](/mps/mps-0051-post-quantum-spending-authorization.md). This stage is
   first because the scheme is standardised and ready, and because an address
   whose key is already on chain is exposed the moment a quantum computer exists.
2. Consensus and bridge keys. The sr25519, ed25519 and ECDSA session keys move to
   ML-DSA-65, so that block production, finality and the bridge can no longer be
   forged. This stage follows the spending layer because it reuses the same
   scheme and verification path, and it is governed by the consensus key problem
   statement under review.
3. Application verification. Contracts that verify a classical signature inside
   Compact gain a post quantum verification primitive, so that application level
   authorisation can be written against ML-DSA without leaving the proof system.
   This stage is governed by the Compact verification problem statement under
   review.
4. Proof system. The Plonk and KZG proof system and the Pedersen balance check
   move to a post quantum proof system through the verifier key versioning above.
   This stage is last because, unlike the first three, it has no standardised
   drop in replacement, and it is the subject of the soundness problem statement
   under review and of the decision set out below.

### Transition window

Each of the first three stages runs a dual authorisation window. During the
window a transaction, a block or a contract call is accepted under either the
classical scheme or ML-DSA-65, so that wallets, validators and contracts can
migrate without a flag day. Once the window closes at a named protocol version,
the classical scheme is rejected on that layer, so the window cannot be used to
force a downgrade. The proof system stage runs the same dual verifier key window,
with the classical verifier key retired at a named version once the post quantum
verifier key is in place.

### The proof system decision

The proof system stage does not name a replacement, because none is a drop in for
KZG over BLS12-381. It fixes the shape of the decision instead. A post quantum
proof system for Midnight must keep succinct verification on chain, must not
reintroduce a discrete log assumption anywhere in binding, and must state its
setup assumption plainly, since a transparent system removes the KZG powers of
tau setup while a lattice system replaces it with a different one. The candidate
families are the transparent hash based systems in the FRI and STARK line and the
lattice based succinct systems, each measured against on chain verifier cost,
proof size and prover cost on Midnight circuits. The soundness problem statement
under review is where that measurement and that choice belong. This MIP commits
only to the migration mechanism that will carry the chosen system, not to the
system.

## Rationale

The agility mechanism is the core decision. Versioned schemes and versioned
verifier keys mean each primitive moves once now and can move again later at the
cost of a version, never another format break. This matters because the post
quantum field is still moving. ML-DSA-65 is standardised, but the proof system
choice is open, and a migration that could only run once would freeze Midnight on
its first choice. A one time swap is rejected for that reason.

The staged ordering follows from exposure and maturity. It is deliberate that the
three ready layers do not wait on the one unsolved layer. A single hard fork that
moved all four at once would do the opposite, holding funds and consensus
forgeable for as long as the proof system question stayed open.

A permanent hybrid, where the classical and post quantum schemes are accepted side
by side without end, is also rejected. A classical scheme that is still accepted
is still forgeable, so each window has to close for the migration to mean
anything.

## Backwards Compatibility Assessment

Each stage is a hard fork, because each adds a scheme the current ledger does not
accept and, at the close of its window, removes one it does. The dual
authorisation window on each layer means wallets, validators and contracts
migrate within the window rather than at a single instant, and an address, a
session key or a verifier key that has not moved by the close of its window stops
being accepted on that layer. Addresses gain a post quantum form that is larger
than the secp256k1 form, and verifier keys gain a version field. No stage changes
the meaning of an existing transaction that has already settled.

## Security Considerations

The dual authorisation window is the main attack surface the path introduces. A
window that accepts both a classical and a post quantum scheme on a layer is open
to a downgrade, so each window closes at a named protocol version, after which the
classical scheme is rejected on that layer and a transaction, block or proof that
offers only the classical scheme is invalid.

The quantum risk on the proof layer is to the binding of the commitments, and so
to soundness, which is value created rather than value stolen from a known key.
Confidentiality is a separate matter, the shielded note encryption held under
[MPS-0050](/mps/mps-0050-post-quantum-confidentiality-zswap.md), and is out of
scope here.

## Path to Active

### Acceptance Criteria

- The scheme identification and domain separation of this path, the signature
  enum version and the proof verifier key version, are implemented and a
  transaction, block or proof names the scheme or verifier key it uses.
- The spending layer accepts ML-DSA-65 under a dual authorisation window and the
  window closes at a named protocol version, per the ML-DSA-65 signature MIP that
  answers MPS-0051.
- The consensus and bridge session keys accept ML-DSA-65 under a dual
  authorisation window that closes at a named protocol version.
- A Compact contract can verify an ML-DSA-65 signature through a post quantum
  verification primitive.
- The proof system decision is reached through the soundness problem statement,
  and a post quantum verifier key is accepted beside the classical one through the
  verifier key version defined here.

### Implementation Plan

- The ledger, node and Compact maintainers implement the scheme and verifier key
  versioning and the per layer dual authorisation windows against the vectors and
  semantics fixed in each layer's MIP.
- Quantova provides and maintains the conformance vectors and the measured
  parameters for each layer, and the per layer problem statements that this path
  coordinates, in MPS-0051 for spending authorisation and in the consensus,
  Compact and soundness problem statements under review.
- The proof system measurement, candidate verifier cost, proof size and prover
  cost on Midnight circuits, is carried out under the soundness problem statement
  before the proof system stage is scheduled.

## Implementation

The three ready layers share one scheme, ML-DSA-65 under FIPS 204, with a public
key of 1952 bytes, a signature of 3309 bytes and verification measured at about 44
microseconds on an Apple M4, which is negligible beside the proof checking already
on the block and bytecode paths. The conformance vectors for
the spending layer are published with the ML-DSA-65 signature MIP, produced by
one Rust and one TypeScript implementation and reproduced byte for byte between
them. The consensus and Compact layers reuse that scheme and those vectors. The
proof system layer carries no parameters here, by design, until its decision is
reached under the soundness problem statement.
