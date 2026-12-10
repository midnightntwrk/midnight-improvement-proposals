---
MIP: "xxxx" # to be assigned
Title: Post-Quantum Consensus and Governance Keys
Authors:
  - Quantova Inc (quantova-inc)
Status: Draft
Category: Core
Created: 2026-11-29
Requires: none
Replaces: none
MPS: MPS-0051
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

The ledger signature work in [MPS-0051](/mps/mps-0051-post-quantum-spending-authorization.md) and
the ML-DSA-65 signature MIP stops at the keys that move funds. This MIP moves the keys that run the
network. Block authoring, finality, the bridge, committee registration and governance all
authenticate with sr25519, ed25519 or ECDSA keys that are on chain the moment their holder
registers or first signs, and a recovered one of them forges blocks, finality votes, bridge
commitments or runtime actions rather than a single account. Every one of those keys is a signature
key and moves to ML-DSA-65 under [FIPS 204](https://csrc.nist.gov/pubs/fips/204/final), under the
scheme versioning and dual authorisation window of the post quantum migration path. The one part of
block authoring that is not a signature, the BABE VRF, has no standardised post quantum replacement
and stays out of scope here, tracked with the proof system under the migration path rather than
settled with a weak claim.

## Motivation

A ledger that accepts post quantum spending signatures while the network that orders and finalises
its blocks still runs on sr25519 and ed25519 has moved the lock and left the door. A recovered
authoring key forges blocks in a validator's slots, a recovered GRANDPA key forges that validator's
finality votes, a recovered BEEFY key forges the MMR commitments the bridge trusts, and a recovered
governance key acts as that body in the runtime. None of these is a theft of one account. Each is a
compromise of the mechanism the whole chain depends on, and each key is public from the point of
registration, so the exposure is live the day a quantum computer exists, not the day the holder next
transacts.

## Specification

### Scope

The keys below are signature keys and are in scope. They come from the runtime in `midnight-node`.

- Block authoring. The `aura` authoring signature, and the `babe` authoring signature where BABE is
  used, both sr25519.
- Finality. The `grandpa` session key, ed25519.
- Bridge. The `beefy` session key, ECDSA over secp256k1, which signs the MMR commitments the bridge
  verifies.
- Committee registration. The sidechain key, ECDSA over secp256k1, that a stake pool signs its
  session key set with.
- Governance. The accounts that act through the runtime, signing with sr25519, ed25519 or ECDSA.

Out of scope here, and tracked with the proof system under the migration path, are the BABE VRF,
which has no standardised post quantum replacement, and the stake pool key held on Cardano, which
moves under Cardano's own migration rather than this one.

### Scheme and identification

Each signature key in scope gains an ML-DSA-65 form. The scheme is identified by an explicit version
on the key and on every message it signs, the same versioning the migration path defines for the
ledger, so a session key, a committee registration or a governance action names the scheme it uses
and a signature made under one scheme cannot be verified under another. Session keys are set and
rotated through the existing session mechanism, with the ML-DSA-65 key as an added key type rather
than a replacement of the field in place.

### Transition

Each key type runs the dual authorisation window of the migration path. During the window a block,
a finality vote, a bridge commitment, a registration or a governance action verifies under either
the classical key or the ML-DSA-65 key, so validators and governance bodies rotate within the
window. At a named protocol version the classical key is retired for that role and only the
ML-DSA-65 key is accepted, so the window cannot be held open to force a classical downgrade.

## Rationale

ML-DSA-65 is chosen for every key in scope because it is the scheme the ledger is already moving to,
and one scheme across spending, consensus and governance keeps a validator and a governance body on
a single verification path and a single conformance vector set rather than several. It is
standardised under FIPS 204 and its verification is cheap enough for the authoring and finality
paths, measured at about 44 microseconds, against a public key of 1952 bytes and a signature of 3309
bytes.

The BABE VRF is kept out rather than carried because there is no standardised post quantum VRF, and
authoring that depends on a VRF cannot move until that is settled. Treating it as part of the proof
system frontier under the migration path keeps this MIP to the keys that have a ready replacement,
rather than blocking them on the one that does not. AURA authoring, which does not use a VRF, moves
fully within this MIP.

The stake pool key on Cardano is kept out for the same reason of ownership. Midnight does not set
Cardano's signature scheme, so that key follows Cardano's own post quantum migration, and only the
sidechain side of a committee registration moves here.

## Backwards Compatibility Assessment

Each key type's move is a hard fork, because the runtime begins to accept a session key, a
registration or a governance signature it did not accept before and, at the close of the window,
stops accepting the classical one for that role. The dual authorisation window means validators and
governance bodies rotate within it rather than at a single instant. A validator that has not added
an ML-DSA-65 session key by the close of its window stops authoring or finalising, which is the same
liveness condition that any session key rotation already carries. Historical blocks and commitments
keep their original verification rule and are not re-verified under the new scheme.

## Security Considerations

The exposure these keys carry is immediate rather than deferred, since each is public from
registration, which is why the path moves them beside the spending keys rather than after them. The
dual authorisation window is the main new surface, and it is a downgrade surface, so each window
closes at a named protocol version after which a block, vote, commitment or action offering only a
classical key is invalid for that role.

A recovered BEEFY key is the sharpest case, because the bridge verifies MMR commitments off chain and
a counterparty following only the classical scheme during the window would accept a forged
commitment. The window on the bridge role therefore closes on the same schedule the bridge
counterparties can meet, and the bridge verification requires the ML-DSA-65 commitment once it does.

## Path to Active

### Acceptance Criteria

- Each session key type, `aura`, `grandpa` and `beefy`, accepts an ML-DSA-65 key under a dual
  authorisation window and the window closes at a named protocol version.
- Committee registration and governance actions verify under ML-DSA-65 with the scheme version on
  the signature.
- A validator authors and finalises, and the bridge verifies a commitment, under ML-DSA-65 across
  the activation.

### Implementation Plan

- The node and runtime maintainers add the ML-DSA-65 key type to the session, committee and
  governance paths and the per role dual authorisation windows, against the conformance vectors
  fixed for the ledger scheme.
- Quantova provides the conformance vectors and the measured verification cost for the authoring,
  finality and bridge paths, and maintains the consensus key problem statement this MIP answers.
- The BABE VRF and the Cardano side of committee registration are tracked under the migration path
  and Cardano's own migration respectively, and are not scheduled here.

## Implementation

The consensus and governance keys reuse the ML-DSA-65 scheme, the versioning and the conformance
vectors of the ledger signature work, so the added surface is the key type on the session, committee
and governance paths and the per role windows, not a second signature implementation. ML-DSA-65
verification at about 44 microseconds is small beside the work the authoring and finality paths
already do per block. The sidechain registration and governance signatures verify off the hot path
and carry no per block cost.
