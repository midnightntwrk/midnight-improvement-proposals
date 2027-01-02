---
MIP: "0034"
Title: Post-Quantum Consensus Randomness
Authors:
  - Quantova Inc (quantova-inc)
Status: Draft
Category: Core
Created: 2026-12-05
Requires: MIP-0010
Replaces: none
MPS: none
License: Apache-2.0
---

##   Abstract

Block production under BABE selects slot leaders from an epoch randomness value and an elliptic curve verifiable random function. The elliptic curve is broken by a quantum adversary, so the randomness that orders consensus is a quantum exposure in its own right, separate from the signatures that authenticate blocks. This MIP proposes to derive the epoch randomness from the hash of the finality certificate rather than from a per authority elliptic curve function. The certificate binds the committee post quantum attestation signatures, so the beacon inherits its bias resistance from the honest supermajority the chain already assumes, adds no new key material, and stays a fixed thirty two byte output as the validator set grows. The residual is a bounded last actor bias of the same class as a hash chain reveal, stated and bounded below the Byzantine threshold. A running implementation of this construction and reproducible throughput and finality benchmarks are referenced as evidence that the approach holds the compute budget.

##   Motivation

The post quantum consensus and governance keys proposal moves the consensus signatures to module lattice schemes but defers the BABE randomness, because a standardised post quantum verifiable random function does not exist. The randomness layer remains a quantum exposure after the signatures are migrated. A quantum adversary that recovers an authority verifiable random function key can predict or bias leader selection without touching a single signature.

A fix for the randomness has to meet three constraints that a naive swap does not. It has to remove the elliptic curve. It has to avoid forcing a second large key system into the hot path of block production, which is the concern that a post quantum migration grows key sizes without bound. And it has to leave finality where it is, because Midnight finality is a timed property that the ecosystem depends on.

A beacon that derives randomness from material the consensus already produces meets all three. It removes the curve, it introduces no new key, and it does not add a delay.

##   Specification

The epoch randomness advances on the digest of the finality certificate rather than on a verifiable random function output.

Each block is finalised by a certificate that aggregates the committee attestation signatures under the post quantum signature scheme defined in the consensus keys proposal. Let the certificate digest be a domain separated hash of the aggregated attestation over the finalised block. The beacon state for the next epoch is a domain separated hash of the current beacon state and the certificate digests folded over the epoch. The epoch randomness used for leader selection is read from this beacon state with its own domain tag.

Three properties are required of the construction and hold for this one.

The output is a fixed thirty two byte value. It is a hash of one certificate chain rather than a set of per authority proofs, so it does not grow when validators join. The randomness state is flat in the validator count.

The beacon introduces no key material of its own. It reads the attestation signatures that the committee already produces to finalise a block, so the randomness is a by product of consensus rather than a second credential system with keys to size, store and rotate.

The derivation is domain separated at every step, so a value read for leader selection can never be replayed as a value for another purpose.

The construction is defined against the attestation certificate so that it is independent of the choice of post quantum signature scheme. Any scheme the consensus keys proposal settles on carries the beacon unchanged.

##   Rationale

A post quantum verifiable random function is the direct analogue of the elliptic curve function BABE uses today, and it was the first option considered. It is rejected because no post quantum verifiable random function is standardised, lattice constructions are large and slow, and selecting an unstandardised primitive for a consensus critical path is the kind of decision that a problem statement rather than a proposal should gate.

A verifiable delay function removes the last actor bias entirely and is the cleanest theoretical answer. It is rejected because it adds a fixed delay to finality, and holding finality flat is a stated constraint.

A hash chain reveal beacon, in the style of a RANDAO, is the closest relative of this proposal and carries the same last actor residual. The certificate beacon is preferred because it reuses the attestation already required for finality and so adds nothing to the wire, where a reveal scheme adds a separate commit and reveal round.

The certificate beacon is chosen because it is the only option that removes the curve, adds no key, and adds no delay at once, and because its bias resistance reduces to an assumption the chain already makes.

The key sizing concern that motivates the search resolves to the signature scheme alone, and the beacon does not make it worse. The randomness adds no bytes of key or signature. The post quantum attestation signature is larger than the classical one it replaces, which is a provisioned bandwidth cost rather than a latency cost, and the verification of that signature is measured below.

##   Backwards Compatibility Assessment

The change replaces the source of epoch randomness in block production and is a consensus change that takes effect at a fork boundary. Any component that reads epoch randomness reads the same thirty two byte interface, so the surface for consumers is unchanged, while the value is derived differently from the fork height. The migration aligns with the AURA to BABE migration and the post quantum consensus keys migration and is expected to land in the same staged sequence rather than as an independent flag.

##   Security Considerations

The bias resistance of the beacon reduces to the honest supermajority assumption of the consensus. The certificate digest binds the committee attestation signatures, which a proposer cannot forge or predict without the committee secret keys, so a proposer cannot precompute certificate digests for candidate blocks and cannot grind the beacon offline.

The residual is a bounded last actor bias. A proposer can propose or withhold its own block and certificate across the slots it controls, and each withheld slot is a detectable missed finalisation. This is the same fundamental class as the last revealer bias of a hash chain reveal scheme, and it is bounded below the Byzantine threshold the consensus already tolerates. The complete removal of the residual requires a verifiable delay function, which adds a fixed finality delay, or a post quantum threshold beacon, which has no standard today. This proposal keeps finality flat and accepts the bounded sub threshold residual, and states it rather than hiding it.

Grinding across the beacon fold is prevented by domain separation and by the dependence of each step on signatures the proposer does not control. Liveness is unaffected, because the beacon reads the certificate that finality already produces and introduces no additional round.

##   Implementation

The change touches the BABE epoch randomness source in the node and the runtime, specifically the point that seeds the epoch descriptor, and the certificate digest already computed on the finality path. No new key type, keystore entry or session key is added. The attestation scheme is the one defined by the post quantum consensus keys proposal.

A working implementation of a certificate derived beacon runs in the Quantova consensus today, where the epoch randomness advances on the digest of a committee certificate that binds module lattice attestation signatures. It is offered as a reference that the construction is implementable and holds the compute budget, not as a drop in for the Midnight runtime, which differs in its block production pipeline.

##   Testing

The construction is tested at two levels, the randomness properties and the cost.

The randomness properties are tested by showing that the beacon output is a deterministic function of the certificate chain, that a proposer cannot produce a target output without the committee signatures, that distinct certificates yield distinct outputs, and that the output size is independent of the committee size. A runnable reference of the beacon over real ML-DSA-65 committees is bundled with this MIP under reference, and it checks each of these properties with npm test.

The cost is measured by public reproducible benchmarks. At a settlement sized message the module lattice signature ML-DSA-65 verifies in 0.064 milliseconds against 0.089 milliseconds for RSA-2048 at the same workload, so post quantum verification is faster than the classical signature it replaces rather than a tax, with a public key of 1952 bytes and a signature of 3309 bytes against 64 bytes for the classical curve. A throughput and finality harness that checks every parallel result against the sequential state root before it reports measures sustained execution throughput of about forty four thousand transactions a second on a single node and sub second finality across a real validator committee that builds, attests, aggregates and verifies a real certificate, with finality flat in the validator count because a fixed sampled committee carries it. The compute bound is serial state access rather than the post quantum cryptography. The benchmarks reproduce with a single command and are linked in the pull request that carries this MIP.

##   Copyright Waiver

All contributions (code and text) submitted in this MIP are licensed under the Apache License, Version 2.0. Submission agrees to the Midnight Foundation Contributor License Agreement, which includes the assignment of copyright for the contributions to the Foundation.
