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

Q-VITRN is a versioned hybrid token and asset authorization standard. A Keccak profile checks a secret preimage and a classical Ed25519 signature in one Compact circuit. The secret is a witness and is not written. The Compact proof is an elliptic-curve zk-SNARK. Compact 0.37.0 (language 0.29.0) checks Ed25519. It has no `mlDsa65Verify` and no lattice verifier. This draft does not check ML-DSA-65 and does not specify Pretzel. A spend is not post-quantum end to end.

Profiles are separate. One profile owns one contract, one evidence set, and one claim. A result on one profile does not make another profile ready. Mode 2 is the REV-shaped profile: Compact `persistentHash`, not Keccak, and not an upgrade of Mode 1. Mode 1, Mode 2, Grade 2, hybrid-4, hybrid-4s, hybrid-5, and hybrid-6 stay as they are. They are not edited to add a later feature.

Hybrid-7 is the verifier-agility profile. It is not an edit of hybrid-6. Token-1 is the local fungible profile. NFT, SFT, and ET are local companion profiles. None of those three, and not token-1, has a Preview transaction. Hybrid-7 Preview evidence is not token-1 evidence.

Status is Draft. This pull request is open. It is not an accepted MIP. It is not Preprod, not an institutional pilot, and not mainnet. The file name uses `xxxx` because an editor assigns the number.

Withdrawn [#461](https://github.com/midnightntwrk/midnight-improvement-proposals/pull/461) named ML-DSA-65 as a balance rule. It is not this specification. Its text is not repeated here.

## Motivation

A classical signature alone is not a hash lock. A Keccak-256 preimage that the circuit checks still has to be opened after a quantum attacker recovers the Ed25519 key. That is the authorization core. It does not make the Midnight proof, the maintenance key, or a later profile post-quantum.

Earlier Preview deployments used one contract for several families, a free-form account name, or a one-key committee. Those rows stay as historical evidence. A new family does not reopen them.

## Specification

Implementation code and the local tests live in [BikramBiswas786/qvitrn-mode1](https://github.com/BikramBiswas786/qvitrn-mode1) at `935a18dd451a85651f7692f79c12d4f76d764b95`. This pull request does not vendor circuits, scripts, or run logs. The profile matrix is `docs/PROFILE-MATRIX.md` in that repository. This draft does not unfreeze it.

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

| Profile | Where it stands | What it is not |
|---|---|---|
| Mode 1 / hybrid-3 | Preview `f125cd8d…`. Keccak `qvitrn-hybrid-key3` plus Ed25519. One-key committee. | Not ML-DSA. Not post-quantum end to end. Source is not edited. |
| Mode 2 / rev-3 | Preview `7e676d25…`. `persistentHash` (`qvitrn-rev-key3`). | Not a Mode 1 upgrade. |
| Grade 2 | Preview `8d15ef41…`. Two officer preimages in one mint proof. | Not dual control and not an institution. |
| hybrid-4 | Not compiled. Not deployed. `hybrid4:deploy-gate` exits 2. | Not part of a new deployment. |
| hybrid-4s | Preview `ca9d320d…` and `36b1f29b…`. Register and issue only. One-key committee. | Not the current profile. |
| hybrid-5 | Preview `8b6b569d…`. Empty committee. | `nft-move`, `sft-move`, and `data-move` do not reject the same account. Source is not edited. |
| hybrid-6 | Preview `58cd0ce8382a5deec409cd81c26ca4162ac7567d0b2fb4dc87ae9e0011c342df`. Empty committee before issue. Register and issue 25 are indexed (run 48319799409). | Cannot be re-keyed. Not the token-1 envelope. A self-move was not submitted. |
| Hybrid-7 | Current verifier agility. Preview run [48933665960](https://github.com/biswasbikram016/qvitrn-prove-run/actions/runs/48933665960), attempt 2, contract `0e08840588ea01fd61bbefbdcf12ecbf36d99f2a793808f588cde05f93af2659`. | Not an edit of hybrid-6. Not Preprod. Not token-1 evidence. Not an accepted MIP. |
| token-1 | Local fungible profile, version 1. Asset-isolated balances, issuer, supply cap, transfer, burn, nonce, stale state, replay. | Not deployed. No Preview transaction. |
| nft-1, sft-et-1 | Local companion contracts. NFT, SFT, and ET stay out of token-1. | Not deployed. ET lifecycle is `unregistered → active → retired`. Retention is `no-deletion`. |
| governance-1 | Local experiment. | Not the envelope governance domain. Two keys are not an institution. |

`keyOf` for the published Mode 1 vector is `c734ab741ad984e219cdc421591e4ac82c10d9f1133167a6c0ff99c56ca139f1`. A different contract, account, or domain does not produce it.

### Hybrid-6 register and spend

These rules belong to hybrid-6 only.

`accountOf(secret0)` is Keccak-256 of `qvitrn-account-seed4` and `secret0`, then Keccak-256 of `qvitrn-account4` and that seed. Register requires `accountOf(pqSecret())` to equal the account id. `spend` opens the current commitment and a different next commitment, checks Ed25519 over the intent, then stores the next commitment. An empty or reused next commitment is refused. Every move rejects the sender as recipient. `data-set` is minter-only. Token-1 version 1 does not rotate a commitment. `nextSecret` on that profile is unused.

### Envelope and receipt

The local envelope is not a deployment. Public protocol names are not the strings the circuits hash. Domain map version 1, in `docs/ASSET-ENVELOPE.md`, binds `qvitrn-asset-fungible` to `qvitrn-token-1-bal`, `qvitrn-asset-nft` to `qvitrn-nft-1-token`, `qvitrn-asset-sft` to `qvitrn-sft-et-1-lot`, and `qvitrn-asset-et` to `qvitrn-sft-et-1-rec`. `qvitrn-asset-governance`, `qvitrn-asset-migration`, and `qvitrn-asset-verifier` have no circuit in that package.

Receipt version 1 is the label `qvitrn-receipt-v1`. It is not an asset-key domain. The independent client is `scripts/refclient/receipt.mjs`. The hash is Keccak-256 of 16 raw 32-byte blocks and has no length prefix. Block 0 is the label. The next fifteen are protocol, profile, version, chain, contract, issuer, family, asset, collection, object, schema, holder, state, nonce, and verifier. Version, schema, and nonce use `wordOf`. Collection is empty for fungible and for ET. Changing any block changes the hash. A receipt for one family does not authorize another family.

Token-1 compares a caller-supplied chain word with the literal `preview`. That is not a consensus chain id. The verifier word is `ed25519`.

### Preview evidence boundary

| Evidence | Stops at |
|---|---|
| Hybrid-7 run 48933665960 | Governed verifier replacement and rollback, refusal of an available old verifier, preserved holder state, and inspectable transactions. The approval registry `cb7e2176478b40ac70ef7ac32e43298b2544dbb3c84b9acbf5f82c17e5ff13ee` records a hash. `enforcesVerifierKey` is false. It does not insert a verifier key. |
| Hybrid-6 `58cd0ce8…` | Empty committee, register, and issue 25. Not a spend. Not token-1. |
| Mode 1, Mode 2, Grade 2, hybrid-4s, hybrid-5 | Their own indexed rows only. |
| token-1, nft-1, sft-et-1, receipt version 1 | Local tests at the commit named above. `deployment: none`. `transactions_sent: none`. |

The older approval-registry side note in this directory is not the Hybrid-7 Step 1 contract.

### Maintenance authority

A conforming Hybrid-7 deployment uses a 2-of-3 committee for replace and rollback. A one-key committee is not that rule. An empty hybrid-6 committee cannot be re-keyed. Midnight may install one Schnorr key at deploy; until a governed committee replaces it, that key can replace verifier keys. Already-deployed one-key addresses are not locked by this draft and are not redeployed by it.

### What no profile in this draft does

No ML-DSA check. No Pretzel check. No native lattice verifier. No allowance. No claim that the Ed25519 point or the Compact proof is post-quantum. No Preprod walkthrough. No institutional pilot. No mainnet transaction. Updating this text does not accept the MIP.

## Rationale

Separate profiles keep one evidence set from being relabeled as another. Hybrid-6's same-account checks and intent cursor stay on hybrid-6 because a self `sft-move` on hybrid-5 can increase a lot, and because an empty committee cannot take a later rule. The receipt is one hash so a copied authorization is not silent acceptance on another family. The chain word stays a literal so a local test is not described as a consensus chain id.

## Path to Active

### Acceptance Criteria

This remains Draft until Midnight editors change the status. The criteria below are tests for a later review. They are not a statement that the review has happened.

- Two independent calculations of hybrid-6 `keyOf`, `accountOf`, and `intentOf` agree on the vectors in this directory and in qvitrn-mode1.
- The receipt client and `receiptOf` in token-1, nft-1, and sft-et-1 agree on `scripts/refclient/fixtures.json`.
- Preview hybrid-6 `58cd0ce8…` shows the empty committee recorded for that address. Register and issue 25 are the indexed calls from run 48319799409. No hybrid-6 spend was submitted. Deploy hash `4cb4b47cd2455a25ab7aba68c01fc3070e3d6a0e06b68eaad0d36e59aa3f0774`. Lock hash `7dc13e70a98873b18dc225283f197071066ad3ea8b45df1aecefaab2ebfb4e61`.
- Hybrid-7 evidence is only the closed Step 1 record named above.
- token-1, nft-1, and sft-et-1 have no deployment and no transaction.
- No mainnet transaction has been sent. Mainnet waits on an accepted MIP and a separate authorization.

### Implementation Plan

The reference source and the tests are in qvitrn-mode1. Historical Preview transactions stay in that repository's evidence index. `check-evidence` figures in older commits of this draft are historical counts. They are not a new evidence run, and they are not token-1 evidence.

## Backwards Compatibility Assessment

Hybrid-3, Mode 2, hybrid-4s, Grade 2, hybrid-5, and hybrid-6 stay readable. Their source and their indexed transactions are not rewritten. A hybrid-6 key domain does not open a hybrid-5 spend or a token-1 balance. Token-1's balance label is `qvitrn-token-1-bal`, not a hybrid-6 domain.

## Security Considerations

- Not post-quantum end to end.
- Not a third-party audit. An independent review dated 8 December 2026 is recorded in qvitrn-mode1 at `docs/review/island-ghost-2026-12-08.md`. It is not adopted here as an audit opinion.
- Hybrid-5 `8b6b569d…` still lacks the same-account checks.
- Grade 2's one proof is not dual control.
- A one-key maintenance committee can replace verifier keys.
- The Hybrid-7 approval registry does not insert a verifier key.
- Preprod is not ready. Mainnet is not authorized.

## Implementation

[BikramBiswas786/qvitrn-mode1](https://github.com/BikramBiswas786/qvitrn-mode1). Hybrid-6 source: `contracts/qvitrn-hybrid-6.compact`. Hybrid-7 source: `contracts/qvitrn-hybrid-7.compact`. Token-1 source: `contracts/qvitrn-token-1.compact`. NFT and SFT/ET: `contracts/qvitrn-nft-1.compact` and `contracts/qvitrn-sft-et-1.compact`. The receipt client: `scripts/refclient/receipt.mjs`.

## Testing

```sh
git clone https://github.com/BikramBiswas786/qvitrn-mode1.git && cd qvitrn-mode1
npm install
npm test
npm run test:circuits
npm run check-evidence
```

`npm run test:circuits` needs Compact 0.37.0. Nothing in those commands sends a transaction. In qvitrn-mode1 at the commit named above, `docs/step6-receipt-manifest.json` records local results 53/53, 52/52, 66/66. Its `result_commit` is `e0f9e4ffff074f2119b1fb11aefa8e6bb93ce6a3`. That record is not Preview evidence. The worked Mode 1 vector is [vectors-hybrid3.json](./mip-xxxx-post-quantum-hybrid-token/vectors-hybrid3.json). Grade 2 vectors are [vectors-grade2.json](./mip-xxxx-post-quantum-hybrid-token/vectors-grade2.json).

## References

- Compact language 0.29.0, compiler 0.37.0, for the sources named here. Mode 1's indexed deploy used Compact 0.36.1 (language 0.28.0).
- FIPS 204 names ML-DSA-65. Those sizes are not a circuit check in this draft.
- Step 1 record: `biswasbikram016/qvitrn-prove-run`, `evidence/step1-release-manifest.json`.
- Midnight Preview indexer `https://indexer.preview.midnight.network/api/v4/graphql`.

## Copyright Waiver

Copyright and related rights waived via [CC0](https://creativecommons.org/publicdomain/zero/1.0/).
