---
MIP: "xxxx" # to be assigned
Title: Post-Quantum Signature Verification in Compact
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

A Compact contract that authorises a party by signature verifies that signature inside its circuit,
and every scheme it can verify today is classical, Schnorr on JubJub
([MIP-0013](/mips/mip-0013-account-authorisation.md)) and ECDSA
([MIP-0030](/mips/mip-0030-ecdsa-account-authorisation.md)). Once the ledger accepts ML-DSA-65 keys
under [MPS-0051](/mps/mps-0051-post-quantum-spending-authorization.md), a holder can own unshielded
funds under a post quantum key but cannot be a signer on a custody contract, and a contract cannot
check a credential from an issuer that has moved to a post quantum scheme. This MIP adds a post
quantum signature verification primitive to the Compact circuit library, verifiable in circuit as
one library call in the same way ECDSA verification is requested in
[MPS-0010](/mps/mps-0010-sig-verify-ecdsa.md), for ML-DSA-65 under
[FIPS 204](https://csrc.nist.gov/pubs/fips/204/final) and SLH-DSA under
[FIPS 205](https://csrc.nist.gov/pubs/fips/205/final). It names the one gadget the circuit library is
missing for ML-DSA, a SHAKE output, and it makes the measured circuit cost an acceptance criterion
rather than an assumption.

## Motivation

The application layer is where a post quantum ledger key stops being useful if nothing else moves. A
treasury that holds funds in a MIP-0013 account and wants ML-DSA signers has no way to add one today,
so a signer would have to keep a classical key, which is the key the migration is retiring.
Credential and oracle contracts have the same gap on the issuer side. NIST IR 8547 deprecates the
quantum vulnerable signatures at 112 bit security after 2030 and disallows them after 2035, so
issuers that follow it will sign with ML-DSA or SLH-DSA, and a Compact contract that can verify only
Schnorr and ECDSA will not be able to check what they sign.

## Specification

### Primitive

The circuit library gains a verification call for each post quantum scheme, taking a public key, a
message and a signature and constraining the circuit to accept only a valid triple, the same shape
as the existing Schnorr and ECDSA verification. The scheme is named by an explicit version, the same
versioning the migration path defines, so a contract states which scheme it verifies and a proof
made for one scheme cannot be reused for another.

### ML-DSA-65

ML-DSA-65 verification works over a 6 by 5 matrix of degree 256 polynomials in the prime field of
modulus 8380417, which the circuit library can carry as field arithmetic, and it expands the matrix
from a seed with SHAKE128 and hashes the message with SHAKE256. The Keccak chip in `midnight-zk`
already exposes a fixed length Keccak and SHA3 digest but no SHAKE output of arbitrary length, which
is the one primitive ML-DSA needs and the circuit library does not have. This MIP adds a SHAKE128 and
SHAKE256 output gadget on the existing Keccak chip, then the ML-DSA-65 verifier on top of it.

### SLH-DSA

SLH-DSA with SHA2 verifies using only SHA-256 and SHA-512, which the circuit library already has, so
the SLH-DSA verifier needs no new hash gadget. It is offered beside ML-DSA-65 as the hash based
option for a contract that wants a verification resting only on hash security, at a higher gate count.

### Cost

An ML-DSA-65 verification and an SLH-DSA-SHA2 verification have no published circuit size, proving
time or memory on Midnight's proof system today, and a contract author cannot plan without them. This
MIP makes those three numbers, for each scheme, a published result that lands with the verifier, so
the primitive ships with its cost rather than ahead of it.

## Rationale

ML-DSA-65 is the primary scheme because it is the one the ledger and the consensus keys are moving
to, which keeps a contract, a wallet and a validator on a single scheme and a single conformance
vector set. The cost of that choice is the SHAKE gadget, which the circuit library has to gain in any
case for any ML-DSA work in circuit, so adding it here is not specific to this MIP.

SLH-DSA is offered alongside rather than instead because it verifies on the hash gadgets that already
exist and rests only on hash security, which suits a contract author who wants that assumption, while
its gate count is higher. Giving both, named by version, lets a contract choose and lets a later
scheme be added the same way.

The alternative of waiting until a contract needs post quantum verification was rejected because the
ledger keys move under MPS-0051 first, so the gap opens the moment a user holds a post quantum key,
before any new contract is written.

## Backwards Compatibility Assessment

The primitive is additive. Existing contracts that verify Schnorr or ECDSA are unchanged, and a
contract gains post quantum verification only by calling the new primitive. The SHAKE gadget and the
verifiers are new circuit library components and do not alter the proof system or the existing
gadgets. A contract compiled before this MIP keeps its circuit and its verifying key.

## Security Considerations

The verifier is a circuit, so its security is the circuit correctly constraining a valid signature
and nothing else, and the conformance vectors for each scheme are the check on that, the same vectors
the ledger scheme uses extended with reject cases that a sound verifier must refuse. The SHAKE gadget
is the new component with the most reach, since a wrong squeeze length or padding would make the
verifier accept outside the scheme, so it is validated against the FIPS 202 SHAKE test vectors before
the ML-DSA verifier is built on it.

## Path to Active

### Acceptance Criteria

- The circuit library exposes a SHAKE128 and SHAKE256 output gadget that passes the FIPS 202 test
  vectors in circuit.
- The circuit library exposes an ML-DSA-65 verification call and an SLH-DSA verification call that
  accept valid signatures and reject the conformance reject cases in circuit.
- The circuit size, proving time and memory of each verification are measured on Midnight's proof
  system and published with the primitive.

### Implementation Plan

- Quantova provides the SHAKE gadget against the FIPS 202 vectors, the ML-DSA-65 and SLH-DSA
  verifiers, the conformance vectors with reject cases, and the measured circuit cost of each.
- The Compact and `midnight-zk` maintainers review and integrate the gadget and the verifiers into
  the circuit library and the Compact standard library.
- The scheme versioning matches the ledger scheme under the migration path, so a contract names the
  scheme it verifies.

## Implementation

ML-DSA-65 verification reduces to the SHAKE calls that expand the matrix and hash the message, the
field arithmetic over modulus 8380417, and the norm and consistency checks, built on the SHAKE gadget
this MIP adds to the existing Keccak chip. SLH-DSA-SHA2 verification, on the order of two thousand
SHA-256 compressions for the small parameter set, builds on the SHA-256 and SHA-512 gadgets the
circuit library already has. The measured circuit cost of each lands with the verifier, so the
numbers MPS reports as unknown today are supplied by the time the primitive is accepted.
