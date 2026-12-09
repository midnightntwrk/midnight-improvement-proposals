---
MIP: xxxx
Title: Chain-enforced Keccak-256 and Ed25519 asset standard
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

A fungible balance, an NFT owner, a semi-fungible quantity, or a data commitment changes only when one Compact transition accepts both of these over the same intent:

1. a Keccak-256 preimage of that account's key commitment
2. an Ed25519 signature of that account

Either check alone is refused. The secret is a witness and is not written. The commitment rotates on every accepted spend.

The normative circuit is `qvitrn-hybrid-6` in [qvitrn-mode1](https://github.com/BikramBiswas786/qvitrn-mode1/blob/main/contracts/qvitrn-hybrid-6.compact). Midnight Preview address `58cd0ce8382a5deec409cd81c26ca4162ac7567d0b2fb4dc87ae9e0011c342df` (run 48310650017). The maintenance committee is empty, threshold 1, counter 1, and that lock landed before any `issue`. No register and no spend have been sent on that address. Compact 0.37.0 (language 0.29.0) checks Ed25519. It has no `mlDsa65Verify`. This standard does not check ML-DSA-65. The Compact proof is an elliptic-curve zk-SNARK, so a spend is not post-quantum end to end.

The account id is `accountOf(secret0)`, not a free-form name. `data-set` is minter-only and cannot overwrite an existing record. Every move (`transfer`, `nft-move`, `sft-move`, `data-move`) rejects the sender as recipient. After a spend, `cursor` stores the intent hash. `issue` and `transfer` require the fungible asset word and an empty token id, and they reject a `Uint<64>` wrap.

Withdrawn [#461](https://github.com/midnightntwrk/midnight-improvement-proposals/pull/461) was an application draft that named ML-DSA-65. It is not this specification. Its text is not repeated here.

This is not a registry. It does not specify the unshielded or shielded UTxO profiles. It is not mainnet. It moves no tNIGHT. The file name uses `xxxx` because an editor assigns the number.

## Motivation

A classical signature alone is not a post-quantum lock. A hash preimage that the circuit checks, and then replaces, still has to be opened after a quantum attacker recovers the Ed25519 key. The Preview deployments that used a free-form account name, a one-key maintenance committee, or a permissionless `data-set` are evidence of earlier profiles. They are not the rule a new deployment follows.

## Specification

Implementation code lives in [BikramBiswas786/qvitrn-mode1](https://github.com/BikramBiswas786/qvitrn-mode1). This pull request does not vendor circuits, scripts, or run logs.

### Encoding

`keccak256<T>` hashes the Compact field encoding of `T`. There is no extra length prefix.

| Type | Encoding |
|---|---|
| `Bytes<32>` | 32 raw bytes |
| `pad(32, s)` | UTF-8 of `s`, left-aligned, zero-filled to 32 bytes |
| `Uint<64>` | 8 bytes, little-endian |
| `Vector<N, Bytes<32>>` | the N blocks concatenated |
| `wordOf(n)` | `keccak256` of the 8-byte encoding of `n` |

`wordOf(25)` is `545bd83f11ea144bbad616cbd6b3b7bdc1bce29111f4d03e2c9b894750ed57ea`.

### Profiles

| Profile | Status | Rule that differs |
|---|---|---|
| hybrid-6 | Normative. Preview `58cd0ce8…`. Immutable lock. No spend yet. | Account id from `secret0`. Same-account refusal on every move. Cursor stores the intent. `data-set` is minter-only. Domains `qvitrn-hybrid-key6`, `qvitrn-hybrid-reg6`, `qvitrn-hybrid-6`. |
| hybrid-5 | Deployed Preview `8b6b569d…`. Legacy. Immutable lock. | Same account id. `nft-move`, `sft-move`, and `data-move` do not reject the same account. A self `sft-move` can increase the lot. Cursor stores the next key. Clients must refuse that call. The source is not edited, because the committee is empty. |
| hybrid-4s | Deployed. Legacy. | Account id from `secret0`. Same-account checks and an intent cursor. `data-set` is permissionless for an unset token. One-key committee. Not a new registration target. |
| hybrid-4 | Refused. Never deployed. | Caller-supplied `pkEncoded` is not proven equal to the Ed25519 point. `npm run hybrid4:deploy-gate` exits 2. The file is not part of this MIP. |
| hybrid-3 (Mode 1) | Deployed `f125cd8d…`. Historical baseline. | Free-form account name. No pinned preimage for the minter. No explicit overflow assert. Fungible ops do not constrain the asset word. Permissionless `data-set`. One-key committee. Source is not edited. Worked vector: [vectors-hybrid3.json](./mip-xxxx-post-quantum-hybrid-token/vectors-hybrid3.json). |
| Mode 2 | Deployed `7e676d25…`. Optional. | Same shape as Mode 1 under `persistentHash` (SHA-256). Not canonical. |
| Grade 2 | Deployed `8d15ef41…`. Not institutional. | One mint proof opens both officers' secrets. That is not dual control. Empty committee. |

`keyOf` for the published Mode 1 vector is `c734ab741ad984e219cdc421591e4ac82c10d9f1133167a6c0ff99c56ca139f1`. A different contract, account, or domain does not produce it.

### Register and spend

`accountOf(secret0)` is Keccak-256 of `qvitrn-account-seed4` and `secret0`, then Keccak-256 of `qvitrn-account4` and that seed. Register requires `accountOf(pqSecret())` to equal the account id. The constructor pins `minterAccount` to that id, so recovering the minter's Ed25519 key does not let another party register the minter.

`spend` opens the current commitment and a different next commitment, checks Ed25519 over the intent, then stores the next commitment. An empty or reused next commitment is refused. The intent binds the contract id, the account, the previous cursor, the operation, the amount word, and the next key.

Creating operations are `issue`, `nft-mint`, `sft-mint`, and `data-set`. Only the pinned minter account and the pinned minter key may call them. A second `data-set` of the same token id is refused.

### Maintenance authority

A conforming deployment sets the maintenance committee to an empty committee, or to length at least 3 and threshold at least 2, before any creating operation. A client refuses `issue`, `nft-mint`, `sft-mint`, and `data-set` otherwise. A one-key committee is not an immutable lock. A 2-of-2 committee is not a governed lock.

Midnight installs one Schnorr key at deploy. That key can replace verifier keys until it is replaced by a conforming committee. The already-deployed one-key addresses cannot be locked: their deploy keys were not saved. They are non-conforming. They are not redeployed by this draft.

### Institutional mint

A conforming institutional mint is two transactions. The first circuit's witness is one officer's secret. The second circuit's witness is the other officer's secret. Grade 2's single `mint` puts both secrets in one proof. That profile may stay as historical evidence. It is not the institutional rule.

### What this profile does not do

No allowance and no delegated spend. No issuer override of an account that does not move. No claim that the Ed25519 point or the Compact proof is post-quantum. A phone does not prove the spend. The Mode 1 spend prover key measured earlier is 553,678,623 bytes.

## Rationale

The account id is derived from the secret so a quantum recovery of the published Ed25519 point cannot front-run `register`, and so a free-form name cannot be squatted. The same-account checks exist because a self `sft-move` on hybrid-5 debits a lot and then credits the pre-debit balance of that same lot. Storing the intent hash in `cursor` binds the next signature to the previous intent. Those three rules are hybrid-6. They are not a silent edit of `8b6b569d…`.

## Path to Active

### Acceptance Criteria

- Two independent implementations of hybrid-6 `keyOf`, `accountOf`, and `intentOf` agree on the vectors in this directory and in qvitrn-mode1.
- Preview `58cd0ce8…` shows an empty committee (threshold 1, counter 1) and no `issue` has been sent. Deploy hash `4cb4b47cd2455a25ab7aba68c01fc3070e3d6a0e06b68eaad0d36e59aa3f0774`. Lock hash `7dc13e70a98873b18dc225283f197071066ad3ea8b45df1aecefaab2ebfb4e61`.
- The deployed source refuses `nft-move`, `sft-move`, and `data-move` to the same account inside the circuit. That is not a landed rejection: no hybrid-6 spend was submitted.
- No mainnet transaction has been sent. Mainnet waits on an accepted MIP and a separate authorization.

### Implementation Plan

The reference source, the tests, and the Preview evidence index are in qvitrn-mode1. Hybrid-6 is Preview `58cd0ce8382a5deec409cd81c26ca4162ac7567d0b2fb4dc87ae9e0011c342df`, locked empty before issue. Register and issue 25 are indexed (run 48319799409). A self-move is refused by the circuit; that refusal is a local circuit result, not a landed rejection. Historical Preview transactions stay in that repo's evidence index. `check-evidence` on the 9 December 2026 tree, after register and issue, prints found 111, missing 0, other-contract 0, unlisted 0. Before those two calls the line was found 109. The 8 December reviewer tag printed found 92.

## Backwards Compatibility Assessment

Hybrid-3, Mode 2, hybrid-4s, Grade 2, and hybrid-5 stay readable. Their source and their indexed transactions are not rewritten. A hybrid-6 key domain does not open a hybrid-5 spend. The account id formula is unchanged, so the same `secret0` is the same account id, on a new address.

## Security Considerations

- Not post-quantum end to end.
- Not a third-party audit. An independent review dated 8 December 2026 is recorded in qvitrn-mode1 at `docs/review/island-ghost-2026-12-08.md`. This draft applies that review's normative recommendations. It does not adopt the review as an audit opinion.
- Hybrid-5 `8b6b569d…` still lacks the same-account checks. A client must refuse `nft-move`, `sft-move`, and `data-move` when the recipient bytes equal the sender.
- Grade 2 one proof is not dual control.
- A one-key maintenance committee can replace verifier keys and remove the hash lock.
- Preprod is not ready. Mainnet is not authorized.

## Implementation

[BikramBiswas786/qvitrn-mode1](https://github.com/BikramBiswas786/qvitrn-mode1). Normative source: `contracts/qvitrn-hybrid-6.compact`. Historical source for the indexed Mode 1 address: `contracts/qvitrn-hybrid-3.compact`. The refused hybrid-4 draft stays in that repository behind a deploy gate. It is not in this directory.

## Testing

```sh
git clone https://github.com/BikramBiswas786/qvitrn-mode1.git && cd qvitrn-mode1
npm install
npm test
npm run keyof
npm run check-evidence
```

`npm test` includes `scripts/hybrid6-source.test.mjs`. `npm run test:circuits` needs Compact 0.37.0 and is separate. Nothing in those commands sends a transaction. The worked Mode 1 vector is [vectors-hybrid3.json](./mip-xxxx-post-quantum-hybrid-token/vectors-hybrid3.json). Grade 2 vectors are [vectors-grade2.json](./mip-xxxx-post-quantum-hybrid-token/vectors-grade2.json).

## References

- Compact language 0.29.0, compiler 0.37.0, for the normative source. Mode 1's indexed deploy used Compact 0.36.1 (language 0.28.0). The 0.37.0 compile of that file matches the stored Mode 1 verifier keys.
- FIPS 204 for ML-DSA-65 sizes. Those sizes are not a circuit check.
- Midnight Preview indexer `https://indexer.preview.midnight.network/api/v4/graphql`.

## Copyright Waiver

Copyright and related rights waived via [CC0](https://creativecommons.org/publicdomain/zero/1.0/).
