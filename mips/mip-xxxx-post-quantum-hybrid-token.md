---
MIP: xxxx
Title: Post-quantum Hybrid Token Standard
Authors:
  - Bikram Biswas (BikramBiswas786)
Status: Draft
Category: Standards
Created: 2026-12-01
Requires: none
Replaces: none
MPS: none
License: Apache-2.0
---

<!--
 This file is part of midnight-improvement-proposals.
 Copyright (C) 2026 Midnight Foundation
 SPDX-License-Identifier: Apache-2.0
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

This MIP specifies a contract-profile fungible token, `qvitrn-token-1`, in which a balance moves only when an ML-DSA-65 signature and an Ed25519 signature both verify the same intent. Either signature alone is refused. A treasury desk spends when `threshold` distinct officers each produce that pair. A bearer spends with one hybrid key.

Compact 0.36.1 on ledger 9 can verify Ed25519. It cannot verify ML-DSA-65. The balance rule is an application conformance rule until a native `mlDsa65Verify` builtin exists. A one-shot Preview contract has checked one Ed25519 signature over a registry binding and stored a 32-byte commitment of an ML-DSA public key. It did not check that signature. This MIP does not claim otherwise.

This is not the token registry. It does not merge the open registry MPS. It does not specify the unshielded or shielded UTxO profiles. It is not mainnet. It moves no tNIGHT.

The file name uses `xxxx` because MIP-0001 requires an editor to assign the number.

## Motivation

Wallets and businesses need a token rule they can implement before the registry schema is settled. A classical signature alone is not a post-quantum spend rule. A post-quantum signature alone is not enough while Ed25519 is the algorithm Compact can check. Requiring both on the same bytes means a balance moves only if each algorithm accepts that intent.

Verifying ML-DSA-65 in user-level Compact is infeasible on Compact 0.36.1:

- Compact arithmetic is `+`, `-`, and `*`. The compiler rejects `^`. SHAKE256 needs XOR, AND, and rotation.
- An 8-bit constrained XOR (`a + b - 2·a·b` on witnessed bits) compiles with `proof: true` and a prover key of about 449 KB. One polynomial step modulo `q = 8380417` compiles too: 447 KB for 4 coefficients, 1.8 MB for 16. A 256-coefficient step projects to roughly 25–30 MB. Full ML-DSA-65 verify is hundreds of Keccak-f[1600] permutations plus the NTT product, UseHint, and the norm check. That does not fit a Preview proof.
- Existing native gadgets are already large. An Ed25519 registration circuit produced a 277 MB prover key and was killed for memory on a 4 GB host. Native `secp256k1EcdsaVerify` circuits are reported at 90–570 MB ([midnightntwrk/servicedesk#203](https://github.com/midnightntwrk/servicedesk/issues/203)).

A native ZKIR builtin, backed by a dedicated gadget in [midnight-zk](https://github.com/midnightntwrk/midnight-zk), is required before Preview or Mainnet can enforce ML-DSA-65 inside one spend proof. Until that ships, applications enforce the hybrid rule and the ledger enforces Ed25519.

A word phrase of 12 or more words is not an owner and not an asset id. The Midnight account that submits a transaction stays classical. That account is not the token holder.

## Specification

### Versioning

The standard id is `qvitrn-token-1`, version `1`. A behavior change requires a new version. Superseding this document requires another MIP.

### Algorithms

Both signatures are over the same message. ML-DSA-65 additionally binds a context string inside FIPS 204. Ed25519 does not.

| Algorithm | Public key | Signature | Context |
|---|---|---|---|
| ML-DSA-65 (FIPS 204) | 1952 bytes | 3309 bytes | 15-byte ASCII `qvitrn-token-1` |
| Ed25519 (RFC 8032, pure) | 32 bytes | 64 bytes | none |

The context bytes are `71 76 69 74 72 6e 2d 74 6f 6b 65 6e 2d 31`. An ML-DSA-65 signature made with the empty context does not verify. Ed25519 is pure Ed25519 over the raw message, not Ed25519ph.

### Message

The message is the ASCII domain `QVITRN-TOKEN-1`, a NUL byte (`00`), then the UTF-8 canonical JSON of the intent.

Canonical JSON:

- object keys sorted by UTF-16 code unit ascending
- no whitespace
- strings encoded as JSON strings
- numbers are safe integers only, decimal, no exponent, no leading zeros
- arrays keep order
- no floats, no `undefined`

### Identifiers

- Key id: `qvitrn:key:` plus the lowercase hex SHA-256 of the ML-DSA-65 public key.
- Desk id: `qvitrn:desk:` plus the lowercase hex SHA-256 of the UTF-8 canonical JSON of `{standard, threshold, officers}`, with officer key ids sorted.

### Identity

| Field | Rule |
|---|---|
| `name` | 1 to 32 visible ASCII characters, `/^[\x20-\x7e]{1,32}$/`, equal to its own trim |
| `ticker` | 1 to 12 characters, `/^[A-Z][A-Z0-9]{0,11}$/` |
| `decimals` | integer from 0 to 18 |

Commitments, for wallets that recompute them:

- `nameCommit = SHA-256(UTF-8("qvitrn/name@1:" || name))`
- `tickerCommit = SHA-256(UTF-8("qvitrn/ticker@1:" || ticker))`
- `decimalsPad` is 32 bytes: byte 0 is `01`, byte 31 is `decimals`, the rest are `00`

A logo is empty and is not part of the circuit binding. This MIP does not say where identity is stored.

### State

An opening state has `standard`, `version`, `kind = "balance"`, `chainId`, `contract`, `assetId`, `name`, `ticker`, `decimals`, `commitment`, `treasury`, `threshold`, `officers` (sorted), `supply = 0`, `balances = {}`, `nonces = {treasury: 0}`, `allowances = {}`.

`stateHash` is the lowercase hex SHA-256 of the UTF-8 canonical JSON of those fields, excluding `stateHash`. A zero balance is omitted. An allowance remainder of 0 is omitted. `threshold` is at least 1 and no greater than the number of distinct officers.

### Intents

Intents are `issue`, `transfer`, `approve`, `draw`, and `burn`. Every intent carries `standard`, `version`, `intent`, `chain_id`, `contract`, `asset_id`, `nonce`, `created_at`, `expires_at`, `previous_state_hash`, `from_key_id`, and `amount` (integer ≥ 1). `transfer`, `approve`, and `draw` also carry `to_key_id`. `draw` also carries `spender_key_id`.

Effects:

- `issue`: treasury only. Increases supply and the treasury balance.
- `transfer`: decreases `from`, increases `to`. `to` must differ from `from`.
- `approve`: sets `from`'s allowance to `to` to `amount`.
- `draw`: signed by `spender_key_id`, who must not be `from`. Decreases the allowance and `from`'s balance, increases `to`.
- `burn`: decreases `from`'s balance and supply.

The nonce checked is the spender's: `spender_key_id` for `draw`, otherwise `from_key_id`. A successful intent bumps that nonce. A new recipient nonce is initialized to 0.

### Authorization

The treasury spends only when at least `threshold` distinct officers each authorize the same intent. One officer cannot move the treasury when `threshold` is 2. A bearer spends with that one hybrid key. Each approval carries a key id, an ML-DSA-65 public key that hashes to that key id, and both signatures. Verification accepts the intent only when both checks succeed.

### Rejection order

1. `standard` — wrong standard or version
2. `intent` — unknown intent
3. `field` — a required string is missing
4. `amount` — not a safe integer ≥ 1
5. `nonce` — missing or negative; later, not the current nonce
6. `expired` — clock or window invalid (`now > expires_at` or `created_at > expires_at`)
7. `binding` — chain, contract, or asset does not match
8. `state` — `previous_state_hash` does not match
9. `signer`, `officer`, `duplicate`, `threshold`, `hybrid_signature` — authorization
10. `owner`, `balance`, `recipient`, `allowance`, `spender` — effect

A missing signature, a wrong length, a zeroed signature of the correct length, or a one-bit change in either signature is `hybrid_signature`. The state does not change.

### Conformance vector

[vectors.json](./mip-xxxx-post-quantum-hybrid-token/vectors.json) is a public vector. Seeds are labels, not wallets:

- ML-DSA-65 seed: `SHA-256(UTF-8 "qvitrn-token-1/conformance-pq")`
- Ed25519 seed: `SHA-256(UTF-8 "qvitrn-token-1/conformance-ed25519")`

An implementation passes only if it derives those public keys, rebuilds the canonical message, accepts both signatures, and rejects either signature alone, without trusting a `bothAccepted` flag in the file.

Published opening values:

| Field | Value |
|---|---|
| Key id | `qvitrn:key:a50786fe99087df2a516fd0b3f0a505b63baee6f7b8e1472f59ec104fa2504b7` |
| Desk id | `qvitrn:desk:c941d6833de23f59e8e7653bc1c7e796811a8821e91d5e3e38d137c955d92acd` |
| Opening state hash | `c9027167cba8de60aaf770b4fbeb18f43be10c795e811708dec481291f914511` |
| State hash after issue of 1 | `1862d5778dc62dc22520d3846425ef5a5c11c803276bf2bf580866e82b4eb425` |

### What the ledger checks today

The Preview profile is one circuit, `register`.

- It refuses a second call (`already registered`).
- It checks one Ed25519 signature over the registry binding.
- It stores `nameCommit`, `tickerCommit`, `decimalsPad`, `pqCommit`, and `binding`, each 32 bytes, and sets `checked`.
- `pqCommit` is SHA-256 of the ML-DSA-65 public key. The circuit does not verify an ML-DSA-65 signature.

`persistentHash` is not SHA-256. The binding in the indexed state is the ledger hash.

### Preview evidence

Network: Midnight Preview. Not mainnet. No tNIGHT was moved.

| Fact | Value |
|---|---|
| Contract | `5340d6a25e57f4fc8ef2aed88d0e051f562cb80447d5e0df9eb13492b2e5f790` |
| Deploy transaction | `cb47aba2cb25b2648dadf4640ba021fcbe22739502b22882e02df36602f5683a` (block 353968) |
| Register transaction | `36ec4e1d83cdaa1ca73ea9a72adf89156124c829700e1d77397f6c10bb19b49e` (block 354018) |
| Binding | `4b4ebca828ce6ee47d440680c71f82c28f7df6892c2f19f840e41a458ec86ee7` |
| Indexed `checked` | true |
| Name, ticker, decimals | `Q-VITRN Credit`, `QVCREDIT`, 6 |
| `pqCommit` | `8c3a80af6856cb232d5386c4f57812e285a51afd5900a113628bd577aacc47f5` |

The indexer at `https://indexer.preview.midnight.network/api/v4/graphql` returns that contract state. The state hex contains the binding. The recorded actions include `ContractDeploy` and `ContractCall`. A second `register` against that indexed state fails locally with `already registered`. That second call was not submitted.

Compiler: Compact 0.36.1, language 0.28.0, proof server 9.0.2. The Ed25519 proof was produced on that proof server.

### Native `mlDsa65Verify` builtin

This is the ledger change that would make the hybrid rule a consensus rule. It is not implemented. A local prover that adds the opcode is not Preview: Preview nodes verify against the released verifier.

Compact standard library:

```
export circuit mlDsa65Verify<N>(
  message: Bytes<N>,
  signature: Bytes<3309>,
  publicKey: Bytes<1952>,
  context: Bytes<15>
): Boolean;
```

Semantics:

- Algorithm: NIST FIPS 204 ML-DSA-65, pure mode.
- `publicKey`: canonical 1952-byte encoding.
- `signature`: canonical 3309-byte encoding.
- `context`: the 15-byte ASCII `qvitrn-token-1` for this standard. The verifier uses the FIPS 204 non-empty context construction, not the empty context.
- Returns true only if ML-DSA.Verify succeeds (hint unpacking, infinity-norm, hint weight, and challenge hash). Returns false otherwise. A contract that requires the signature uses `assert`.

Stack changes, none of which this MIP performs:

1. [midnight-zk](https://github.com/midnightntwrk/midnight-zk) — a gadget for SHAKE256 / Keccak-f[1600] and for arithmetic in `Z_q[X]/(X^256+1)`, `q = 8380417`, in the Plonk/KZG proof system.
2. [midnight-zkir](https://github.com/midnightntwrk/midnight-zkir) — a `ml_dsa_65_verify` instruction with a cost-model weight.
3. compactc — expose `mlDsa65Verify<N>` and lower it to that instruction.
4. Proof server and ledger verifier — ship keys so nodes validate the new constraint. This is a released proof server, not a private fork.

Optional later overload: `message: Bytes<32>` where the intent was first reduced with `persistentHash`, so the builtin does not absorb a variable-length message. This standard signs the raw domain-separated canonical bytes. A 32-byte overload would be a different message and needs its own vectors.

No prover-key cap is promised. Native secp256k1 verification is already 90–570 MB. A target of `k ≤ 16` on a 4–8 GB host is a goal for the implementation, not a guarantee of this MIP.

## Rationale

AND is the hybrid. OR would accept a signature from whichever algorithm an attacker can forge. Checking only Ed25519 would ignore the post-quantum key. Checking only ML-DSA-65 would claim a verifier Compact does not have.

The on-chain post-quantum check that Compact can run today is a commitment opening under `persistentHash`. A Compact 0.36.1 module that registers `persistentHash("qvitrn-rev-v1" || REV)` and spends only when that preimage opens and Ed25519 verifies the intent binding compiles with `proof: true`. Measured prover keys: register 11 MB, spend 289 MB. The spend size is the Ed25519 builtin, not the opening. This opening is not FIPS 204. An application that wants ML-DSA-65 still checks that signature before it builds the proof.

The registry is later. [PR 104](https://github.com/midnightntwrk/midnight-improvement-proposals/pull/104) remains the registry tracker. [MIP-0004](https://github.com/midnightntwrk/midnight-improvement-proposals/blob/main/mips/mip-0004-fungible-token-standard-with-utxo.md) and the native shielded and unshielded profiles are different standards. [MIP-0018](https://github.com/midnightntwrk/midnight-improvement-proposals/blob/main/mips/mip-0018-on-chain-token-metadata.md) is not changed here.

## Path to Active

Active as an application standard means two independent implementations pass the conformance vector, and public text still says the ledger does not verify ML-DSA-65. Active as a consensus rule requires a released proof server that implements `mlDsa65Verify`, and a contract that asserts it. That is a later change.

### Acceptance Criteria

- A second implementation derives the vector keys, accepts both signatures, and rejects either alone.
- The Preview contract above still shows `checked` and the published binding.
- No text in this MIP says that Preview or mainnet verifies ML-DSA-65.
- PR 104 is not merged as a side effect of this draft.
- `mlDsa65Verify` is specified, not claimed as shipped.

### Implementation Plan

Applications implement the hybrid check before they change a balance. The ledger change in this draft is the builtin request. The Preview circuit already deployed is evidence of the Ed25519 register profile, not of an ML-DSA spend check.

## Backwards Compatibility Assessment

No hard fork. Existing contracts are untouched. The one-shot Preview contract cannot be registered again. Nodes do not gain a primitive until the builtin is released. Adopting the builtin later is additive: the intent format stays, and a v2 circuit can assert `mlDsa65Verify` beside `ed25519Verify`.

## Security Considerations

The on-chain register is only as strong as Ed25519. An application that skips the hybrid check can move a balance with no ML-DSA-65 signature, because the ledger does not enforce that rule. The conformance vector exists so that skip is detectable. Do not treat `pqCommit` as a proof that an ML-DSA-65 signature was checked.

A local proof server that adds `mlDsa65Verify` produces proofs the released Preview verifier rejects. Shipping that server and calling the result Preview would be false.

ML-DSA-65 here is the NIST parameter set. The chain account remains classical. The context string stops a signature over this standard from verifying as a signature over another.

## Implementation

No Midnight node, ledger, or Compact standard-library change is included in this draft. The missing ledger piece is `mlDsa65Verify`, specified above.

## Testing

Re-run the conformance vector: derive both public keys from the published seeds, rebuild the canonical message, accept both signatures, reject a 64-byte zero Ed25519 signature, reject a 3309-byte zero ML-DSA-65 signature. Query the indexer for the contract above and require the state hex to contain the binding and the actions to include `ContractCall`. Confirm a second register against the indexed state fails with `already registered` without submitting it.

A user-side run of those checks against the Preview contract passed: 9 persona checks, the published vector accepted, either signature alone rejected, indexer state contains binding `4b4ebca828ce6ee47d440680c71f82c28f7df6892c2f19f840e41a458ec86ee7` and `pqCommit` `8c3a80af6856cb232d5386c4f57812e285a51afd5900a113628bd577aacc47f5`. The chain flag is false.

## References

- NIST FIPS 204, Module-Lattice-Based Digital Signature Standard (ML-DSA)
- RFC 8032, Edwards-Curve Digital Signature Algorithm (EdDSA)
- Preview indexer: `https://indexer.preview.midnight.network/api/v4/graphql`
- Registry MPS, unnumbered: https://github.com/midnightntwrk/midnight-improvement-proposals/pull/104
- midnight-zk: https://github.com/midnightntwrk/midnight-zk
- midnight-zkir: https://github.com/midnightntwrk/midnight-zkir
- Prover-key report: https://github.com/midnightntwrk/servicedesk/issues/203

## Acknowledgements

The priority of defining unshielded, shielded UTxO, and contract-based token standards before the registry schema is the reason this draft is limited to the contract profile.

## Copyright Waiver

All contributions submitted in this MIP are licensed under the Apache License, Version 2.0.
Submission agrees to the Midnight Foundation Contributor License Agreement, including assignment of copyright in these contributions to the Foundation.
The agreement is the Foundation's current CLA. This repository has no separate CLA file; the license of the contribution is Apache-2.0, as in `LICENSE`.
