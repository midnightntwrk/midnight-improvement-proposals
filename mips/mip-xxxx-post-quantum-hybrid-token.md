---
MIP: xxxx
Title: Q-VITRN: Hybrid Keccak-256 Preimage and Ed25519 Asset Standard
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

Q-VITRN is a versioned hybrid token and asset authorization standard. It is not a post-quantum spend. Where a profile checks both, the account id is knowledge of a Keccak-256 secret preimage and Ed25519 is a classical signature over the same canonical intent. Shor's algorithm does not invert that commitment. The commitment is not an independent spend control while enforcement is an elliptic-curve zk-SNARK: a quantum forgery of that proof satisfies the in-circuit preimage check without the secret. Ed25519 remains the classical compatibility gate. That pairing is not every circuit. Mode 1 and Hybrid-7 check the preimage and an Ed25519 signature in one spend. On token-1, nft-1, and sft-et-1, `register` checks both, and token-1 `authorizeMigration` checks the signature. Issue, transfer, burn, mint, and the other spend paths on those three profiles open the preimage and compare the verifier word `ed25519`. They do not call `ed25519Verify`. REV profiles use Compact `persistentHash` of the same 128-byte layout. That hash is not Keccak-256, and this draft does not call it an untagged raw SHA-256. The current Compact proof system and Midnight network assumptions are not post-quantum end to end.

hybrid-9 is the Preview profile that checks the Keccak-256 preimage and Ed25519 in one rotating spend, under a 2-of-3 committee set before issuance. hybrid-10 rotates a Keccak commitment and does not call `ed25519Verify`. It is hash-only, not hybrid. exit-1 is a hash-lock exit. It is not a hybrid, and it is not a second spend path for hybrid-9 coins. The Keccak identity and the rotating hybrid spend are the durable half. The elliptic-curve proof and the classical maintenance keys are the host remainder. That is not a measurement and not a claim that a spend is post-quantum end to end.

Profiles are separate. One profile owns one contract, one evidence set, and one claim. Evidence from one profile does not confer a ready status on another profile. Historical Mode 1, Mode 2, Grade 2, hybrid-6, and Hybrid-7 are not folded into token-1.

Status is Draft. This pull request is open. Midnight has not accepted this proposal. It is not an institutional pilot and not mainnet. The file name uses `xxxx` because an editor assigns the number.

Withdrawn [#461](https://github.com/midnightntwrk/midnight-improvement-proposals/pull/461) named ML-DSA-65 as a balance rule. It is not this specification. Its text is not repeated here.

Guides: [user onboarding](mip-xxxx-post-quantum-hybrid-token/user-onboarding.md), [developer testing](mip-xxxx-post-quantum-hybrid-token/developer-testing-guide.md), [operator evidence](mip-xxxx-post-quantum-hybrid-token/operator-evidence-guide.md), and the [directory index](mip-xxxx-post-quantum-hybrid-token/README.md).

## Motivation

A classical signature alone is not a hash lock. Shor's algorithm does not invert Keccak-256, so the commitment can remain the account id under a later proof system. That is not a spend that survives a quantum computer today. The preimage check sits inside an elliptic-curve zk-SNARK. A quantum adversary who forges that proof does not open the preimage. Recovering the Ed25519 key is not a break this proof survives either. This does not make the Midnight proof, the maintenance key, or a later profile post-quantum.

Earlier Preview deployments used one contract for several families, a free-form account name, or a one-key committee. Those rows stay as historical evidence. A new family does not reopen them.

## Relationship to existing MIPs

This draft is not a conforming extension of any MIP below. Overlap is not a claim that those MIPs copied this work, or that this work copied them. MIP-0004 was created 2026-03-21, MIP-0013 on 2026-07-10, MIP-0022 on 2026-08-24, MIP-0030 on 2026-08-25, MIP-0021 on 2026-09-15, and MIP-0036 on 2026-11-26. This pull request opened on 2026-12-02.

MIP-0013 (Accepted) chooses a signature on purpose. Its abstract says the choice of an asymmetric signature scheme over the cheaper hash-preimage alternative is deliberate. AUTH-1 requires a signature gate. AUTH-4 says proof generation consumes the signature and never the signing key. AUTH-9 forbids a device identifier that is stable across two authorised calls. The same text says a hash-preimage gate makes the witness the long-term credential, so whoever generates the proof holds it. Q-VITRN keeps the Keccak-256 commitment as the account id so that id does not have to change when the signature scheme does. That is the difference. It is not AUTH-1. On token-1, nft-1, and sft-et-1, the spend paths do not call `ed25519Verify` at all.

MIP-0022 (Accepted) rejects a preimage gate for recovery. It says Midnight proving delegates by handing the prover the full witness, so a preimage gate hands `s` to whoever produces the proof. REC-11 says no recovery operation requires the prover to learn `s`. Q-VITRN defines no recovery. The same delegation fact applies to a spend that opens a fixed preimage. This draft records that fact under Security considerations and does not answer it by editing a deployed circuit.

MIP-0030 is a P-256 / WebAuthn account-authorisation scheme. It is a different signature at the same kind of seam. It is not this asset standard. MIP-0036 is note encryption. It is not this standard, and this standard is not a rival to it.

MIP-0004, MIP-0011, and MIP-0014 are token standards. token-1 is fungible and uses its own envelope, receipt, and circuit labels (`qvitrn-token-1-bal`). nft-1 and sft-et-1 likewise keep their own labels. This draft does not claim those profiles implement MIP-0004, MIP-0011, or MIP-0014.

MIP-0021 says separators already deployed by contracts stay valid, and that changing a separator which is an input to an on-chain hash changes the hash. Published `qvitrn-` tags stay frozen for that reason. They are not rewritten here to the `mip-NNNN:[vN]` shape. A profile that has not been deployed should use that shape once an editor assigns the number. This draft does not claim its current tags conform to MIP-0021.

## Specification

Implementation code and the local tests live in [BikramBiswas786/qvitrn-mode1](https://github.com/BikramBiswas786/qvitrn-mode1) at `4e004c825cc2794749e3bd9d6438ddbd64ec1f41`. This pull request does not vendor circuits, scripts, or run logs. The profile matrix is `docs/PROFILE-MATRIX.md` in that repository. This draft does not unfreeze it.

### Normative scope

The profile tables and the Preview and Preprod sections are evidence of named deployments. They are not an instruction to redeploy those addresses. This draft does not define one Compact interface that every profile implements. Profiles are separate contracts. Historical rows stay historical.

These requirements use MUST and MUST NOT as in RFC 2119:

- A Keccak profile MUST use the Keccak-256 commitment as the account id. It MUST NOT use the Ed25519 public key as that id.
- A circuit that does not call `ed25519Verify` MUST NOT be described as checking an Ed25519 signature. Comparing the verifier word `ed25519` is not that call.
- On token-1, nft-1, and sft-et-1, the issue, transfer, burn, and mint paths specified here MUST open the preimage and MUST NOT be read as calling `ed25519Verify`. `register` on those profiles, and token-1 `authorizeMigration`, MUST check the signature the circuit actually verifies.
- Evidence from one profile MUST NOT be cited as readiness of another profile.
- Loss of a Keccak preimage MUST be treated as final for that holder. This draft defines no recovery.
- A profile that claims the Hybrid-7 replacement hatch MUST be deployed with a maintenance committee of at least 3 seats and a threshold of at least 2. An empty committee and a one-key committee MUST NOT be described as that hatch. Committee length is a ledger fact. Where this draft has no indexer read, the length is UNKNOWN.
- A domain tag that already feeds a deployed commitment MUST stay frozen. This draft does not rewrite published `qvitrn-` tags into the MIP-0021 shape. A new profile that has not been deployed MUST NOT reuse one of those tags.
- This text MUST NOT be read as an ML-DSA check, a lattice proof, an external audit, a mainnet deployment, or a spend that survives quantum forgery of the current Compact proof.

### Authorization

The Q-VITRN authorization core, on the profiles that check both, is knowledge of a Keccak-256 secret preimage together with an Ed25519 signature over the same canonical intent. The secret is a witness and is not written. Ed25519 is the classical compatibility gate. The Compact proof is an elliptic-curve zk-SNARK. Forging that proof forges the in-circuit preimage check. The Keccak commitment is the account id. It is not, by itself, a post-quantum spend authorization. Compact 0.37.0 (language 0.29.0) checks Ed25519. It has no `mlDsa65Verify` and no lattice verifier. This draft does not check ML-DSA-65 and does not specify Pretzel. REV is a transition-compatible Compact authorization model (`persistentHash` of the same 128-byte layout, on Mode 2). It is not Keccak-256 and it is not ML-DSA. This draft does not equate `persistentHash` with an untagged raw SHA-256.

That pairing is not every circuit. Mode 1 and Hybrid-7 check the preimage and an Ed25519 signature in one spend. On token-1, nft-1, and sft-et-1, `register` checks both, and token-1 `authorizeMigration` checks the signature. Issue, transfer, burn, mint, and the other spend paths on those three profiles open the preimage and compare the verifier word `ed25519`. They do not call `ed25519Verify`. Comparing that word is not a signature check.

### What each circuit checks

Read from `contracts/` at qvitrn-mode1 `4e004c825cc2794749e3bd9d6438ddbd64ec1f41`. The files were compared to that commit. This table is not an audit.

| Profile | `ed25519Verify` | Spend | Commitment on spend |
|---|---|---|---|
| token-1 | `register` and `authorizeMigration` only | `issue`, `transfer`, and `burn` open `pqSecret()` and compare the word `ed25519` | No. `witness nextSecret()` is declared and never called. `advance` writes the nonce and the cursor. `keyHash` is written only in `register`. |
| nft-1 | `register` only | `createCollection`, `mint`, `freeze`, and `transfer` open the account preimage and compare the word `ed25519` | No. `keyHash` is written only in `register`. |
| sft-et-1 | `register` only | Lot and record calls other than `moveRecord` open `holderSecret()`, compare the word `ed25519`, and compare the family | No. `keyHash` is written only in `register`. `moveRecord` takes no secret and no signature. Both of its asserts refuse the call. |
| fungible-1 | `register` only | `issue` opens `minterSecret()`. `transfer` and `burn` open `holderSecret()`. None of those three call `ed25519Verify`. | No. |
| move-pin | `issue`, `transfer`, and `burn`, through `checkSig` | Those three also open the preimage. `checkSig` does not compare `pk` to a stored key. | No. `register` takes no signature. |
| reader-7 | none | `record` checks the receipt against itself. No hash lock. | No. |
| hybrid-3 (Mode 1) | `register` and `spend` | `spend` opens the current secret and `nextSecret()` | Yes. `spend` writes the next key into `keyHash`. |
| hybrid-6 | `register` and `spend` | same shape as hybrid-3 | Yes, on `spend`. |
| hybrid-7 | `register`, `spend`, and `exit` | `spend` and `exit` open `nextSecret()` | Yes, on `spend` and on `exit`. |
| grade2 | `register`, `allow`, `mint`, and `spend` | those calls open `nextSecret()` | Yes. `allow` and `spend` write one next key. `mint` writes two. |
| nft-auth-1 | `register`, `attach`, and `detach` | `grant` opens `holderSecret()` and does not call `ed25519Verify` and does not rotate | `attach` and `detach` write the next key. `grant` does not. |
| hybrid-8 | `mintNote` only, and `pk` must equal the constructor `minterPk` | `spend` opens `secret()` and `nextSecret()` and does not call `ed25519Verify` | Yes, as a new note commitment, not a `keyHash` map. |
| governance-1 | `enroll` only, two signatures | `upgrade` and `lock` open both officer preimages and do not call `ed25519Verify` | No key rotation. `enroll` stores the two officer commitments once. |
| hybrid-9 | `register` and `spend` | `spend` opens the current secret and `nextSecret()`, checks Ed25519, and refuses a reused next commitment | Yes. `spend` writes the next key. Indexed on Preview `9b7d97f6…`. |
| hybrid-10 | none | `register` and `spend` open the Keccak preimage. `spend` rotates. No `ed25519Verify` | Yes, on `spend`. Hash-only. Not a hybrid. Indexed on Preview `0bece586…`. |
| exit-1 | none | `register`, `issue`, `transfer`, `admit`, and `bindKeel` open a Keccak preimage. Scheme word `hash-lock`. `admit` stores a receipt id and writes no balance | `issue` and `transfer` rotate. `admit` does not. Receipt-id bytecode is Preview `97f47baf…`. The older `3f2287d2…` still keys `admitted` by account. |

`register` on token-1, nft-1, and fungible-1 calls `ed25519Verify`, then pins the constructor key only for that account: `if (accountPublic == minterAccount) assert(pk == minterPk)`. sft-et-1 uses `registrar` and `registrarPk` the same way. A different account name can still be registered first by whoever signs with their own key and opens their own preimage. That registration does not authorize `issue`. On token-1, `issue` passes `minterAccount` into `authorize`. Forging the pinned Ed25519 key would still register the constructor account. That forge is classical. The pin is not a post-quantum control.


### Asset identity survives a later verifier

The value of an issued asset is not the Ed25519 public key and not the Compact verifier key. The durable account identity is the Keccak-256 commitment the circuit opens. Shor's algorithm does not invert Keccak-256. Grover's algorithm is a square-root search, which is why the commitment is 256 bits. It is not a reason to throw the account id away. It is also not a spend rule that survives a quantum forgery of the current proof. While Compact enforces the preimage with an elliptic-curve zk-SNARK, forging that proof forges the hash check. The hash becomes an enforced spend rule again only under a later proof system that can check it. This draft does not provide that proof system.

Ed25519 is the compatibility gate Compact 0.37.0 can check today. It is temporary. When the host can verify ML-DSA or SLH-DSA, a later profile retires that gate. Retirement is a new row in the profile matrix. It is not an edit of Mode 1, of hybrid-6, or of an already-indexed token-1 bytecode, and it is not a reissue of holder balances.

A profile that must adopt that later verifier keeps a governed maintenance committee. The Hybrid-7 rule is a 2-of-3 replace and a 2-of-3 rollback: `VerifierKeyRemove`, then `VerifierKeyInsert`. Holder state stays. An empty committee cannot take the new key. hybrid-6 is that locked row on purpose. Assets that have to outlive the classical gate are not issued on an empty committee. A standard that can only be abandoned on the day the chain upgrades is not this standard. The asset does not become worthless because the host learned a new signature. The hash lock is still the account. The committee installs the new verifier. The holders stay.

This draft does not perform that retirement. Compact 0.37.0 has no `mlDsa65Verify` and no `slhDsaVerify`. The Compact proof is an elliptic-curve zk-SNARK. A spend under this draft is not post-quantum end to end. What it does specify is the split that keeps the asset: the hash lock stays, the classical gate is the half that is replaced, and only a committee that still exists can install the new verifier.

The hatch is indexed. It is not a lattice check. Preview Hybrid-7 Step 1 is contract `0e08840588ea01fd61bbefbdcf12ecbf36d99f2a793808f588cde05f93af2659`, run [48933665960](https://github.com/biswasbikram016/qvitrn-prove-run/actions/runs/48933665960). Preprod Hybrid-7 is a separate row: contract `4118b4ae33b7092e817143d19490154e5f6f893f31ba1b0fc2c0dcdc0a446d4d`, run 49395278106, replace `00c05531…`, rollback `00481510…`. Balances stayed on both. Neither row is ML-DSA. Neither row is mainnet.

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

## One specification, three families

This file is the only Q-VITRN MIP. Do not open a MIP for each profile. Do not delete a profile to create a default.

- A **hybrid** checks a Keccak-256 preimage and, except the hash-only rows, an Ed25519 signature. hybrid-1 through hybrid-10, Hybrid-7, and `qvitrn-standard` are this family. hybrid-10 and exit-1 keep hybrid-era names and are hash locks, not hybrids.
- A **mode** is an authorization path, not a hybrid grade. Mode 1 is hybrid-3: Keccak plus Ed25519, one maintenance key, the published `keyOf`. Mode 2 is `qvitrn-rev-3`: Compact `persistentHash` under `qvitrn-rev-key3`. Mode 2 is not a hybrid, not Keccak, and not an upgrade of Mode 1. A Keccak secret does not open it. It stays selectable when the product wants that REV path. Preview `7e676d25…`. Preprod `5c795446…`.
- A **grade** is an officer model. Grade 1 has no contract. Grade 2 is two Keccak officer preimages, a supply cap, then an empty committee. It is not a 2-of-3 and not a company. Select it when two officers must mint and the rules must then freeze. Preview `8d15ef41…`. Grade 3 and Grade 4 do not exist. Do not invent them.

The default a new Keccak hybrid compiles is `contracts/qvitrn-standard.compact`. It does not spend Mode 1, Mode 2, Grade 2, Hybrid-7, hybrid-6, hybrid-9, or hybrid-10. Those rows stay, each for the job named in the table.

### Profiles

| Profile | Asset scope | Status |
|---|---|---|
| hybrid-1 | Early hash lock | Archived test note. Not in the evidence index. Do not build on it. |
| hybrid-2 | Same shape as hybrid-1 | Legacy. Preview `926856bd…`. One key. Account `a` reused hybrid-1's commitment. |
| Mode 1 / hybrid-3 | Fungible, NFT, SFT, and data in one contract | Historical compatibility profile. Preview `f125cd8d…`. Keccak `qvitrn-hybrid-key3` plus Ed25519. One-key committee. Not redeployed. |
| Mode 2 / rev-3 | REV authorization path for those same families. Not a hybrid | Separate profile. Preview `7e676d25…`. Compact `persistentHash`, domain `qvitrn-rev-key3`. One-key committee, length 1, threshold 1, in `evidence/maintenance.json` recorded 2026-12-09. Not re-read live for this sentence. Not Keccak-256. Not an upgrade of Mode 1. |
| Grade 1 | None | Not a row in the frozen profile matrix. No Grade 1 contract and no Grade 1 evidence set. |
| Grade 2 | Fungible, supply cap, two officer preimages | Separate evidence domain. Preview `8d15ef41…`. That address is an empty committee in `evidence/maintenance.json` (length 0, threshold 1, lock "immutable lock", recorded 2026-12-09, not re-read live). Earlier Grade 2 addresses in that file are one-key. Not dual control and not an institution. |
| Grade 3 and Grade 4 | None | Not rows in the frozen profile matrix. |
| hybrid-4 | Not compiled | `hybrid4:deploy-gate` exits 2. Not a profile to deploy. |
| hybrid-4s | Register and issue only | Legacy measurement. Preview `ca9d320d…` and `36b1f29b…`. One-key committee. |
| hybrid-5 | Fungible, NFT, SFT, and data | Legacy. Preview `8b6b569d…`. Empty committee. A same-account move is not refused. A self `sft-move` can increase a lot. |
| hybrid-6 | Fungible, NFT, SFT, and data | Locked Preview profile `58cd0ce8382a5deec409cd81c26ca4162ac7567d0b2fb4dc87ae9e0011c342df`. Register and issue 25 are indexed (run 48319799409). No spend was submitted. Cannot be re-keyed. Not token-1. |
| hybrid-9 | Fungible, NFT, SFT, and data in one spend | Preview `9b7d97f6d117a90afef9f1459dae73f994df087150d807585b9b2a300215d93e`. Deploy block 654042, tx `00fde26d…`. Handoff to 2-of-3 at block 654071, tx `00545598…`, before any issue. Indexed later, evidence `evidence/hybrid9-exercise.json` at qvitrn-mode1 `4e004c8`: register-minter block 662602 (`00d49a33…`), issue of 25 block 662858 (`00a8abcd…`), register-holder block 663758, transfer of 10 block 663828 (minter 15, holder 10), nft-mint block 664578 (`00ea30ac…`). Spend rotates and calls `ed25519Verify`. A wrong secret is a circuit refusal (`pq rejected`) before a proof exists. Replay of the nft-mint is node 244. An expired intent is node 228. Not an edit of hybrid-6 or of token-1, nft-1, sft-et-1, or fungible-1. Committee keys are classical Schnorr. Not an audit. Not mainnet. |
| hybrid-10 | Fungible, hash-only | Not a hybrid. Preview `0bece586f23c3354c74ca0cd6f7af29f2cbf720d18c2e2ff1951d0b4336459e3`. Issue of 25 block 656852. Transfer of 10 block 656881. Minter 15, holder 10. Spend rotates and does not call `ed25519Verify`. Account domain `qvitrn-account10`. Earlier address `6228c686…` was abandoned because the next witness was not stored. Do not quote it as hybrid-9. |
| exit-1 | Hash-lock exit | Not a hybrid. Older Preview `3f2287d2…` (block 610915) keys `admitted` on the account. Receipt-id deploy `97f47baf09d551ef20ee5c69cb706eac80d164db2729a426cd1ea36e947a97ce`: deploy block 662676 (`00d29514…`), register block 664364 (`008bd088…`), bindKeel block 664428 (`00cc8283…`), digest `faaffac2…`. `admit` is indexed at block 668194, tx `00f91df1…`, receipt `26ffbbf2…`. It stores the receipt id and writes no balance. No `ed25519Verify`. Not an edit of `3f2287d2…`. Not a bridge. Not ML-DSA. |
| qvitrn-standard | Fungible, NFT, SFT, data, and holder exit | Default compile target for a new Keccak hybrid. Domain `qvitrn-standard-key`. Hybrid-7 circuits plus the hybrid-9 deploy gate. Preview `0622b930…`, deploy and 2-of-3 handoff block 695726, exit block 696373, data-set block 696763. Does not open key7, key9, Mode 1, or Mode 2. No verifier replace or rollback on this address. Hybrid-7 `96da9258…` remains that record. |
| Hybrid-7 | Verifier replacement and rollback | Preview evidence only. Not an edit of hybrid-6. Not token-1 evidence. |
| `qvitrn-token-1` | Fungible only | Version 1. One Preview deployment, block 510198. Register, issue, and transfer are indexed. Burn is not indexed. Not fully qualified. |
| NFT profile (`qvitrn-nft-1`) | Non-fungible assets | Version 1. One Preview deployment, block 510405. Mint and one transfer are indexed. Not an SFT or ET deployment. |
| SFT profile (`qvitrn-sft-et-1` lots) | Semi-fungible lots | Version 1. One Preview deployment, block 511934. Partial transfer and close are indexed. Not ET qualification. |
| ET profile (`qvitrn-sft-et-1` records) | Expressed Terms records | Same contract, no second deploy. Type, one record, and retirement are indexed. Not an SFT mint. |
| governance-1 | No balances | Local experiment. Not the envelope governance domain. Preprod suite run 49734027026 indexed `lock` on `2b463b81…`. That index is not this draft's governance standard. |

`keyOf` for the published Mode 1 vector is `c734ab741ad984e219cdc421591e4ac82c10d9f1133167a6c0ff99c56ca139f1`. The 13-word Mode 1 issue intent vector (`intent_issue_25` in [vectors-hybrid3.json](mip-xxxx-post-quantum-hybrid-token/vectors-hybrid3.json)) is `9f89be7b2ded2fa22c6a7d2891141a77315828f4b1d10e30c72fe40df445b72a`. For Mode 2 (`qvitrn-rev-3`, domain `qvitrn-rev-key3`), Compact `persistentHash<Vector<4, Bytes<32>>>` over the same published dummy inputs (`0x11…11`, `pad("account-a")`, `0x07…07`) is `8d050c138f0a1efbbcbdb993ad82ac343eafb95379bf095fa8d5b8f44b764f6b`.

The contract a new project compiles is `contracts/qvitrn-standard.compact` (branch `standard-mip` of qvitrn-mode1, commit `5c5be05`). It is Hybrid-7's circuits (rotation, envelope, holder exit) plus the hybrid-9 deploy gate (length at least 3, threshold at least 2, before any coin), on domain `qvitrn-standard-key`. A key7 secret does not open it. A key9 secret does not open it. Preview `0622b930c9649965517b06b2de28f18fb5978db85661a4cebf5299ff53fa5ce4`: deploy and 2-of-3 handoff at block 695726, register-minter block 695855, issue block 696080, transfer block 696237, exit block 696373, nft-mint block 696506, sft-mint block 696638, data-set block 696763. Evidence `evidence/standard-preview.json`. No verifier replace or rollback is indexed on this address. Hybrid-7 `96da9258…` remains that record. Committee keys are classical Schnorr. Not post-quantum end to end. Not an audit. Not mainnet. Older profiles stay as records.

hybrid-9 is the profile that closes the two gaps that were ours to close, and those creating calls are now indexed. token-1, nft-1, sft-et-1, and fungible-1 open a fixed preimage on spend and do not rotate. hybrid-9 spend opens the current commitment and a different next one, and it calls `ed25519Verify`. hybrid-6 rotates, but that address is empty and cannot be re-keyed. hybrid-9 is a new Preview address, `9b7d97f6…`. The committee was set to length 3 and threshold 2 at block 654071, before the issue at block 662858. The transfer at block 663828 rotated the commitment (minter 15, holder 10). It does not edit `58cd0ce8…` or the four asset addresses. Committee keys stay classical Schnorr until Compact has a post-quantum maintenance signature. The Compact proof is an elliptic-curve zk-SNARK. There is no external audit and no mainnet transaction. The indexed fact is no longer only the hatch. It is a rotating hybrid spend, born with a 2-of-3, then issued, transferred, and minted, with the refusals named above. hybrid-10 is not that fact. It has no Ed25519 check. Calling it hybrid would make the hash-only route look like the hybrid route.

### Envelope

A bound authorization carries these fields, in this order:

```text
protocol_id
profile_id
version
chain_id
contract_id
issuer_id
asset_family
asset_id
collection_id
object_id
schema_version
owner_or_holder_commitment
state_root
nonce_or_cursor
active_verifier_profile
```

Rules:

- A field the operation requires is checked. Fungible and ET use an empty collection on purpose. That empty value is the collection, not an omitted field.
- Profile downgrade is refused.
- The contract identity is bound to the running contract.
- The issuer identity is bound.
- The family identity is bound.
- A state mismatch is stale state and is refused.
- A reused nonce or cursor is replay and is refused.
- The chain word in token-1, nft-1, and sft-et-1 is the constructor network name. It is not a Midnight kernel chain id. Preview token-1 `af84a5e8…` was constructed with `preview`. Preprod token-1 `b1a55cdb…` (run 49734027026) checks `preprod`. A `preview` word does not pass a `preprod` contract, and the reverse is also refused. A later Preprod word-check copy, recorded in `evidence/preprod-network-word.json` at the same source pin and not re-indexed live for this sentence, is `fb49dad0c92baf19c0064719ef1bb8bb6999dc8d4f597ed52f286c33de528344`: deploy `00fa5d73…`, block 3896341, on-chain word `preprod`, register `00bc56ae…` block 3896598, issue `00ad31d2…` block 3897533. Word-only sibling `2f5e49c9…` deployed at block 3896316 and has no calls. This row does not close the unindexed burn on Preview `af84a5e8…`.
- A receipt does not prove legal ownership, authorship, or post-quantum security of the whole system.

Public names and circuit labels are different on purpose. Domain map version 1:

| Public protocol domain | Current circuit label |
|---|---|
| `qvitrn-asset-fungible` | `qvitrn-token-1-bal` |
| `qvitrn-asset-nft` | `qvitrn-nft-1-token` |
| `qvitrn-asset-sft` | `qvitrn-sft-et-1-lot` |
| `qvitrn-asset-et` | `qvitrn-sft-et-1-rec` |
| governance (`qvitrn-asset-governance`) | no circuit in this package |
| migration (`qvitrn-asset-migration`) | no circuit in this package |
| verifier replacement (`qvitrn-asset-verifier`) | no circuit in this package |

`qvitrn-fungible-1-bal` and `qvitrn-sft-et-1-lotid` are circuit labels. They are not public names. The map is [asset-family.json](mip-xxxx-post-quantum-hybrid-token/asset-family.json). Labels are not renamed by this draft.

### Receipt `qvitrn-receipt-v1`

Receipt version 1 is a Keccak-256 hash of 16 raw 32-byte blocks. There is no length prefix. Block 0 is the label `qvitrn-receipt-v1`. The next fifteen are the envelope fields above, in that order. Version, schema, and nonce use `wordOf`. The 32-byte `contract` block is the raw 32-byte contract address bytes (or `pad(32, s)` for UTF-8 fixture labels such as `contract-token` in `scripts/refclient/receipt.mjs`). The label is not an asset-key domain and does not replace domain map version 1.

The independent client is `scripts/refclient/receipt.mjs` in qvitrn-mode1. It does not call a circuit. `receiptOf` in token-1, nft-1, and sft-et-1 produces the same hash for the same fields.

Changing the family, the profile, the contract, or any other block changes the hash. An NFT receipt cannot authorize an ET record. An ET receipt cannot authorize an SFT lot. A fungible receipt cannot authorize an NFT operation. The receipt is evidence of a bound authorization. It is not an ownership certificate, a legal title, or an independent cryptographic audit.

### Fungible token-1

`qvitrn-token-1` is fungible only. Version 1 binds the profile and the version in the constructor. Issue, transfer, and burn bind the issuer, the asset, the constructor network word (for example `preview` on Preview `af84a5e8…` and `preprod` on Preprod `b1a55cdb…`), the contract, the verifier word `ed25519`, and the family word `fungible`. Balances are per asset. A supply cap is enforced on issue. `register` sets nonce 0 and cursor `state-0` and does not take the envelope. Issue, transfer, and burn require the current cursor and nonce, then advance both.

`issued` is the lifetime minted quantity. `burned` is one total per asset. Burn reduces the sender balance only. Burn does not reduce `issued`. Burn does not reduce `maxSupply`. Burn does not free cap room. A self-transfer is refused. The recipient must already be registered. A zero issue, transfer, or burn is refused. The wrong profile, family, issuer, contract, or verifier is refused. Stale state is refused. Replay is refused. A refused operation leaves balances, supply, cursor, and nonce unchanged.

Migration authorization does not move balances. A higher version can set the migration flag. It does not transfer assets. `witness nextSecret()` on token-1 is declared and never called. `advance` writes the next nonce and the next cursor. It does not write `keyHash`. Token-1 does not rotate the account commitment. Key-commitment rotation on a spend is in hybrid-3, hybrid-6, hybrid-7 (`spend` and `exit`), grade2 (`allow`, `mint`, and `spend`), and nft-auth-1 (`attach` and `detach`). hybrid-8 `spend` rotates a note commitment and does not call `ed25519Verify`.

### Token-1 Preview deployment

`qvitrn-token-1` version 1 has been deployed once to Midnight Preview. The deployment was indexed as `ContractDeploy` in block 510198. This establishes Preview deployment evidence for Token-1 only. It does not by itself establish burn, negative-case, Preprod, institutional, mainnet, or accepted-MIP status.

```text
Profile: qvitrn-token-1, version 1
Network: Midnight Preview
Contract: af84a5e83ee804e6d8c78bb1aa0f7ed7c8a7ac395c39ec014ba6ad620c6533ef
Deploy transaction: 0049a57adea5afcb452325d98692424ecfe0df7e633def4329119070be1b9e788d
Indexed block: 510198
Indexer action: ContractDeploy
Indexer record hash: b5f43a0d88a8c414204d73131a6436a2f34034779a450cb55b86c4c4f02dfc9d
Compact: 0.37.0
Proof server: 9.0.2
Source commit: b7c194a95eb10373f692299b80f2dfc0b0ac8782
Source sha256: 5e4ac668d52a50ac910b7b4355aca49b8cf422f89b1faa046da6fa3606a27154
```

The deployment was submitted through the Preview WebSocket. The public HTTP RPC returned 403 HTML for the approximately 61 KB deployment body. That HTTP response was not treated as proof that the submission had failed. No second deployment was sent. `register` on this contract calls `ed25519Verify` and opens the Keccak preimage. Issue and transfer compare the word `ed25519` and open the preimage; they do not call `ed25519Verify`. Nothing here checks a lattice signature. This is not NFT, SFT, ET, Mode 1, or Hybrid-7 evidence.

### Token-1 Preview operations

Partial. Same contract. No second deployment.

| Call | Block | Lookup identifier | Indexer hash |
|---|---|---|---|
| register | 510874 | `0055e1332412ab9f31b78041fcd188c7f56b716f75171f6da3c7e4274badbbca4c` | `be35b19f4d2a27beed0dc78f4402594be981f52810d3b5719e78453de49055ed` |
| register | 510881 | `006c46838da6d15bd2de9f618eeb29eecc2494501c3b005cbd17b48b1f9833bce4` | `534ca276662e41b521add49e10a48352ee3d2c608432a296c891ce3b668e1a82` |
| issue | 510929 | `00a5f98d3ff1c1e757a84e291990f23de724b5373da829a6e4d41eb1d932019bdd` | `77be4a51f9e0edad345bb64ecb5e359dfb7062c84d2e882a31f9f6694989611d` |
| transfer | 510941 | `00bf657b47150a7053b2779b62ae1f0853c6a44e2f217ed5422f89225c72c86c82` | `d78edfa3710d76230d71a7688f32d366bb72c8bf562b368b8730f0bd08b76e58` |

Burn on this contract is not indexed. It was not retried. The Keccak preimage used at register is not on the machine that holds this record, so a burn of `af84a5e8…` cannot be signed from here. A second deployment of this same address was not made.

The indexed Token-1 burn is a separate side probe, and it does not close this contract. `evidence/side-probe-token1.json` records Preview contract `01918bdf23c0af6ec86bd85c96daea135c5536f67bd7f50a8b6c87fcf2786bb4`, deploy `0015edd71ad547d4ce6254c319710fb8914a0035d85774a55dba6433aef1b5a69a`, block 514537. Register, issue, transfer, and burn are indexed on that side probe. The burn is transaction `00ea8003b487e18a2b97d26fbce0678675d75e4521fef4ef595d11b323a1a012bc`, block 514611, indexer hash `7ee4a88044ee9dd0da56522f0ad9b0ac1a15646a20c03a5845f75f16d3ab8a59`. `closes_step_8b` is false. Fourteen refusals were rejected before submission and left the side-probe state unchanged. They are not indexer records on either contract. The original Preview run is not a full Token-1 operation qualification.

### NFT

Source: `contracts/qvitrn-nft-1.compact`. The token key is over the collection and the token id, so the same token number in two collections is two tokens. The token id alone is not the identity. The schema version is fixed at 1 when the collection is created. The owner is bound. A transfer checks the sender, the collection, and the token. The wrong collection, issuer, contract, family, verifier, secret, stale state, or replay is refused. A failed operation leaves the owner unchanged. The indexed Preview qualification is the next section. It is not an SFT or ET result. It does not close Token-1 operation qualification.


### NFT Preview qualification

`qvitrn-nft-1` version 1 has one Preview deployment and no second deploy. The manifest is `docs/step9-nft-manifest.json` at commit `9935d33` on `step9-nft-preview`. Source commit `b7c194a95eb10373f692299b80f2dfc0b0ac8782`. Source sha256 `09665245f3ee436eaf73218261060083fd8676b6457dc86ac1a38e09b1ce80be`. Compact 0.37.0. Proof server 9.0.2.

Contract `915fdc5da9c2d5f7497e352507e90b699554a5526553d576e37c2cb3209145b0`. Deploy transaction `00843945f07951617801f72d3ff1e4b23fe2087d562e1e0bde556b5f661307a591`. Block `510405`. Indexer hash `ab062513209d8dc60cdd3392893823837e515d3da6343a577fcbbe041868a491`. The indexer action is `ContractDeploy`.

| Call | Block | Lookup identifier | Indexer hash |
|---|---|---|---|
| register | 510586 | `00a339af3d67f7c2de73e729b8aa5364f0e6a8edb860b7f1c0579f47476bf6732e` | `91d56eecc0af2f9a525834f15247e20690fb0c65ed30a2444a0c61d7c6100e0b` |
| register | 510593 | `00f9b69917eb293f98689c1deded056130acdaa3f2387d8cc21f7dbdb56f7617c2` | `773db3b370ce7f80872558a8a7cac4902c1395e5e68852a073228c46d1a7da15` |
| register | 510600 | `0087f77787e4b269b06f8167d71fbdcbed5228a2b314f49c74ffe1d008fafd002f` | `bd3e5d9868b20daeffbf7fdb1dffe7f1e9e264675b5b2585994d420606634ac8` |
| createCollection | 510608 | `004a1804e7b9b46a4cd3371e7b2cb119cdde63bec1a3b6efdb4b8017f7e7661bb5` | `1f3ea846360b84d9c2cd0913a7a93ed053d14e3fa28712aa8741e33d807d7477` |
| createCollection | 510616 | `00ec7968775278fe2d3005e4be954034056c8d945cde67badf8d8886d6ca0900bd` | `8ddf61678ac07012ebbba7b45294f4332bcf48fe14340845904883044d59d466` |
| mint | 510625 | `0069c202568b431cff7d017b4b790b7ab43a913da0f4770f23df515e62561ea020` | `649a06e14e6af6169a032f38eb182084bc1ea09e46b54c4282c8a4547177d1f9` |
| mint | 510634 | `00c17f5d86d963d284d23502d0e721201cb58e4588bd686630c213c9777d7edbdc` | `daef7784b39845c20ccbc5b82ce1c64b4a0e9986412bc79f7e7bd75c086129f9` |
| transfer | 510644 | `00e78c871551e96926b08229fecb6b39b8f6c2a10dc0acb3c5cf4358a92b5c546d` | `214adffd04a28cc5398c5298e4b129fea31e8dc5486d1a6ab487ec16557baaee` |

At block 510634, collection A token 1 was `owner-a` and collection B token 1 was `owner-b`. At block 510644, collection A token 1 was `owner-b` and collection B token 1 was still `owner-b`. The shared token number did not make them one asset. Wrong-collection calls in both directions, a replayed nonce, stale state, an unauthorized preimage, and a fungible-family mint were refused and were not submitted. Receipt hashes were checked by the local client, not stored on chain. `register` calls `ed25519Verify` and opens the Keccak preimage. The indexed spend paths compare the word `ed25519` and open the preimage; they do not call `ed25519Verify`. Lattice verification is false.

This is not SFT, ET, token-1, Mode 1, Hybrid-7, Preprod, mainnet, or acceptance of this proposal. Token-1 burn is still not indexed.

### SFT

Source: the lot circuits in `contracts/qvitrn-sft-et-1.compact`. A lot is bound to the holder, the collection, and the token. `transferLot` subtracts the amount from the sender and adds that amount to the recipient, so a partial transfer leaves the rest. A closed lot cannot be minted or transferred again. Family `fungible` does not pass the lot bind. Stale state and replay are refused. A failed operation leaves quantities unchanged.

### SFT Preview qualification

One deployment of `qvitrn-sft-et-1` version 1. No second deploy. Manifest `docs/step10-sft-manifest.json` at `5fca479` on `step8c-token1`. Source commit `27af64fb5a2644aeac6c7c799d4050827e0ef545`. Source sha256 `8764482df77e2998b76f3b8bf0e791b85e0ea21b398ae1586ed65641c4655cc6`. Compact 0.37.0. Proof server 9.0.2. Submission used the Preview websocket.

Contract `33d10e687610a82af42fa7d8e8ac1d2ea97f661f82698fb51379201a49e867fb`. Deploy transaction `00bfba5b716f4f5a7256869fad4062856493347eb53bd7c6e8694c8396c4d8f660`. Block `511934`. Indexer hash `4cb2dd2ebe3fccb818e79f0e817e339a6fa7fd121830a45accb2aee379fe8817`. The indexer action is `ContractDeploy`.

| Call | Block | Lookup identifier | Indexer hash |
|---|---|---|---|
| register | 511942 | `00727d599b98b20fbc97c08266f77eb82b696a7426007a02c304bd68f71962d394` | `17f1cda5adcc2ce73d81de4d9b9988d7bb15cdabbbaaf66dcea17d331520f325` |
| register | 511949 | `00d22e4f918d6e413d804d8b7404bfa7050f6ab6ec28f7cd6a1521df06e5be90ba` | `a3de597dbac0371dbd44e4ea31ce8d0ba442d8df028d149b279a5524a82c201f` |
| mintLot | 511960 | `006a65c88fb4e45399c848c676c08fe21f223d205e28db4a068cf7a3fba413e5ad` | `2072a86762a19503ed84265bb76dacd5af3f86108d714b4a941c56b696538dba` |
| mintLot | 511969 | `000314d53fc557bd0dbf7c67f3530ae388cf3eb04faeecb99cc9c98d821f09474e` | `ad3ca06c7dbc2cc9aa65c5c393035cab887f564c4985381a249a95aed81231fd` |
| transferLot | 511982 | `001f95b19c21d944d17e02001f01d1342e5a338a08470da6956e1216e58d5399ef` | `12a40b909be39095e5c6aa336fb4db1f521108e2930aa4deeddb2e030288aaa9` |
| closeLot | 511991 | `00d24f5305f0a80bebc5970da27f793c2eef2b6bb9cc565edf245e8ee4bc040cae` | `038044ccd0a8bc2de1e0a1043df08f47204ee1f7d3f6e9edfe6f43debf6f03d8` |

An indexer read at block 511982 shows collection A token 1 as 7 for the registrar and 3 for the recipient, and collection B token 1 as 4 and not closed. An indexer read at block 511991 shows collection A closed and those quantities unchanged. Collection B stayed 4 and open. A later mint and a later transfer of the closed lot were refused and were not submitted. Zero amount, token 0, the wrong family, including `fungible`, the wrong chain, contract, issuer, protocol, and verifier word, stale state, replay, the wrong secret, an unregistered holder, a short transfer, a same-account transfer, an unregistered recipient, and a zero transfer were refused and were not submitted. `register` calls `ed25519Verify` and opens the Keccak preimage. The indexed spend paths compare the word `ed25519` and open the preimage; they do not call `ed25519Verify`. Lattice verification is false. This is not ET qualification, not token-1, not nft-1, not Preprod, not mainnet, and not acceptance of this proposal. Token-1 burn is still not indexed.

### ET

ET means Expressed Terms. A record is a data commitment, not a bearer asset and not a lot. A schema is registered before a record is written. The schema version is stored with the record. The controller is bound. The ledger stores a metadata commitment, not the terms. The same commitment cannot be stored twice. Lifecycle is `unregistered → active → retired` (stored values unset, then 1, then 2). Retention is `no-deletion`. Retirement is not deletion. A retired record is not written again. `moveRecord` is refused for an empty recipient and for any other recipient. An ET write does not change an SFT quantity or a fungible balance.

### ET Preview qualification

Same contract as the SFT section. No second deployment. Manifest `docs/step11-et-manifest.json` at `5fca479` on `step8c-token1`.

| Call | Block | Lookup identifier | Indexer hash |
|---|---|---|---|
| registerType | 511999 | `00a854dbcf76c6c71d9498eb085f6082d1038fe4abb9eea512387999b767cc0e16` | `5024855b08d7dca0072c3506c6cb890dde057c222dbff6e1fa48909fea684ead` |
| putRecord | 512008 | `00c27f1015668b29d4a3da7859139cf0cc8e041af4f8706f18ea788df482ae69c7` | `226d0a0ea1a0112bcdf8c065548e9f968d512ed3a205515d73e6dbc19e3655b4` |
| retireRecord | 512017 | `0083c2054d7470462d36b58cc6b4a99642086bcd18812d25301347c4cae95521e3` | `92ba68b16f99d53b41743c502a34f65ef1f829dc0dabd6c6fe3a3f1a8fabeecc` |

At block 512017 the indexer state has lifecycle 2. The lots were still 7, 3, and 4, and collection A stayed closed. A type was registered and one metadata commitment was stored. An SFT-family type, a nonempty collection, a put before the type, a second use of that commitment, both `moveRecord` forms, and a write after retirement were refused and were not submitted. `register` calls `ed25519Verify` and opens the Keccak preimage. The indexed spend paths compare the word `ed25519` and open the preimage; they do not call `ed25519Verify`. Lattice verification is false. This is not an SFT mint, not token-1, not nft-1, not Preprod, not mainnet, and not acceptance of this proposal.

### Hybrid-7 Preview evidence

Hybrid-7 is verifier agility only. It is not an edit of hybrid-6 and it is not token-1.

The closed Step 1 record is Preview run [48933665960](https://github.com/biswasbikram016/qvitrn-prove-run/actions/runs/48933665960), attempt 2. It is not run 48614647270. Contract `0e08840588ea01fd61bbefbdcf12ecbf36d99f2a793808f588cde05f93af2659`. The public manifest is `evidence/step1-release-manifest.json` in `biswasbikram016/qvitrn-prove-run`.

The approval registry is `cb7e2176478b40ac70ef7ac32e43298b2544dbb3c84b9acbf5f82c17e5ff13ee`. Its deploy transaction `00069194c7564436cdcbd6f8dbbc9a8694a0f39a7fef57c924d27206336d112d37` is in block 507499. The approval record `005e33e4db83d1695d7eb1882d1191ea0c9328c5117a8602e1e02ccfb68cf5e04c` is in block 507504. That record is distinct from the replacement transaction `00d02daf622d029bea48b0d6d11f5ddc00f8dc4eb3d5a1cf4b5f5d43e4652564d7`. `enforcesVerifierKey` is false. The registry records an approval hash. It does not insert or enforce a verifier key.

Independent re-read was 16/16. The run refused an available old verifier with code 115. A one-key replace was refused with code 136. The empty-committee contrast was refused with code 134. Holder state was preserved.

Hybrid-7 Preview demonstrates governed verifier replacement and rollback with explicit refusal of an available old verifier, preserved holder state, and inspectable transaction evidence.

This is not ML-DSA evidence, not Preprod evidence, not token-1 evidence, and not mainnet evidence. The older side-note registry `a4d144be06ed8d243b29cff83d5fc59bcf3c984d6b7f2e7cfb92653020a161be` is a different contract. See [experimental-approval-registry.md](mip-xxxx-post-quantum-hybrid-token/experimental-approval-registry.md).

### hybrid-9 exercise and the receipt-keyed exit, 23 December 2026

Read from qvitrn-mode1 `4e004c825cc2794749e3bd9d6438ddbd64ec1f41`. This subsection corrects the earlier sentence that hybrid-9 had no issue, and the earlier sentence that the receipt-id exit source was not deployed.

hybrid-9 `9b7d97f6d117a90afef9f1459dae73f994df087150d807585b9b2a300215d93e` was already deployed at block 654042 and handed to 2-of-3 at block 654071. The creating calls are now indexed:

| Call | Block | Transaction |
|---|---|---|
| register-minter | 662602 | `00d49a33b3ed924193c694e2e47605c75f135fbeb42c1987ffe9e6c8a2510ace08` |
| issue 25 | 662858 | `00a8abcd4cee7a44999d4a451928e9946c14d9c49666aaafca5cb2b71e8e2289b2` |
| register-holder | 663758 | `0038212fd091235cfa65fdf3dca47d0066a582d6035a0ff0d448345b7166bc4c70` |
| transfer 10 | 663828 | `009eca651acf8898cb8bc242c5b46592bb4f6c00fe5f3def2ede0be478b872db63` |
| nft-mint | 664578 | `00ea30ac6bcb14d8c847322d3cf263e6216878c5a0a1e15ca7e1a72f4e37ee1b1b` |

After the transfer the minter balance is 15 and the holder balance is 10. The transfer rotated the Keccak commitment. Both checks stayed on.

Refusals, not successful spends:

- Wrong secret, which is also the stale-commitment case: the circuit refused `failed assert: pq rejected` before a proof existed. Nothing was submitted. State is unchanged. This is not a node rejection, because no transaction was built.
- Replay of the indexed nft-mint: the node rejected the resubmit with code 244, `ReplayProtectionViolation::IntentAlreadyExists`. State is unchanged.
- An earlier proven transfer that sat past its intent TTL: the node rejected it with code 228, `TransactionApplication::IntentTtlExpired`. State is unchanged.

exit-1 `97f47baf09d551ef20ee5c69cb706eac80d164db2729a426cd1ea36e947a97ce` is a new deploy of the receipt-id source. Deploy `00d29514d253a837fc51ac4c10423a8a5e318223eeea29279084f229e8d4ef2dc3`, block 662676. Register `008bd0883f1168a773a41bda2730725eae6801f8bd34f7a9edd2efbe23dfe00805`, block 664364. bindKeel `00cc8283bb45fee1c2abf22e10178194c35399c752edea3c1b54173b26657bf93c`, block 664428, digest `faaffac2408b90269b4b997cbaefc5e255271aa2a376858d9242cc0c318f260f`. `admit` has not been sent on this address. The older contract `3f2287d2…` still keys one receipt per account. Neither address calls `ed25519Verify`. Neither address moves a Cardano coin. `admit` does not write a balance, and `issue` is not bound to the receipt. The holder must trust the checker and the exit-1 minter for any credit.

Hybrid means both checks. A profile that drops Ed25519 is a hash lock. hybrid-10 `0bece586…` is that hash lock, already indexed (issue 656852, transfer 656881). It is not hybrid-9 and it is not a cover for hybrid-9 coins. If Ed25519 verification stops, hybrid-9 spends stop. exit-1 spends do not, and they also do not have the classical signature. The asset is only as safe as the weakest route that can still spend it.


### Local conformance

[qvitrn-mode1 PR #51](https://github.com/BikramBiswas786/qvitrn-mode1/pull/51) bound NFT, SFT, and ET to the envelope. Implementation commit `efb642317c1de6f585b4a9e3b6ec9c7c95768812`. Merge commit `0f9b043842a3dabc846f1d347dc1b06e403b6689`. The Step 4 commit under it is `d3784165bded0443237cf6a338a22e0b8b77a9bc`. `docs/step5-envelope-manifest.json` records that landing as local results `45/45`, `52/52`, and `66/66`, with `npm run compile:token1` as the compile command. Transactions: none. Deployment: none.

A later local receipt client, recorded in `docs/step6-receipt-manifest.json`, is `53/53`, `52/52`, and `66/66` at result commit `e0f9e4ffff074f2119b1fb11aefa8e6bb93ce6a3`. That record is also local only. It does not replace the PR #51 row, and neither row is Preview evidence.

### Evidence boundaries

| Evidence type | What it proves | What it does not prove |
|---|---|---|
| Local tests | Contract and model behavior in the local package | Network acceptance or production readiness |
| Preview evidence | Behavior accepted by the Preview network for that profile | Preprod, mainnet, or institutional acceptance |
| Preprod evidence | Behavior on Preprod | Mainnet acceptance |
| External audit | Findings from the audit scope | Protocol acceptance by Midnight |
| Proposal acceptance | A later maintainer decision on this proposal | Commercial adoption, or security against every future threat |

- Token-1 has one Preview constructor deployment. Register, issue, and transfer are indexed on `af84a5e8…`. Burn on that address is not indexed. The indexed burn is the separate side probe `01918bdf…`, block 514611, transaction `00ea8003…`. That side probe does not close Step 8B. This is not full operation qualification of the original address.
- NFT-1 has one Preview qualification, recorded under Path to Active. SFT lots and ET records are separate qualifications on one later contract.
- Preview is not Preprod.
- Midnight Preprod suite run `49734027026` (`evidence/preprod-suite.json`) is indexed for `token-1` (`b1a55cdb…`, issue and burn), `nft-1` (`eafe1b44…`), `sft-et-1` (`2956a31a…`), `fungible-1` (`acd5bc20…`), `nft-auth-1` (`74c7bd3e…`), and `governance-1` (`2b463b81…`). Frozen Preview `token-1` (`af84a5e8…`, block `510198`) remains separate with burn unindexed. The later Preprod word-check token-1 `fb49dad0…` is a different contract from `b1a55cdb…`. Its deploy, register, and issue are in `evidence/preprod-network-word.json`. It does not close `af84a5e8…`.
- Later Preview contracts (`evidence/three-gaps-preview.json` and `docs/STATUS.md` at `524d3a5`) are mechanism proofs, not production authorization. `move-pin` (`c8e63dc6…`) does call `ed25519Verify` on issue (block `621754`), transfer (block `621812`), and burn (block `621884`). `reader-7` (`91c9370f…`) `record` is unauthenticated: no Ed25519 check and no hash lock. `reader-link` (`c7454391…`) admitted receipt `9198f9c7…` at block `622764` by calling `stored`. That pair is not an authorized hybrid-7 exit.  The block `622797` re-key was a 2-of-3 `VerifierKeyRemove` and `VerifierKeyInsert` of the same compiled key (`d88ff499…`), counter 1 to 2, with no `stored` call after the replace. Those two addresses stay mechanism proofs. A later contract, `d14a2b3910c3c882b2e9bcb50a8d9c43a564c9c44d15315e409d182165b8498e`, is the production-authorized reader and continuity pin (`evidence/auth-pin-preview.json` at qvitrn-mode1 `4bf54833e234fd7e591c9c7aa62e880694f46d16`). Deploy block 626600. Maintenance committee length 3, threshold 2, handoff block 626607. Circuit `replace` is seats 0 and 1, block 626922, and it changes the verifier word from `ed25519` to `ed25519-2`. `record` is refused until that replace; it is seats 1 and 2, block 627019, receipt `4e801b75…`. `bind` is seats 0 and 2, block 627138, and it stores the same public Keel digest `faaffac2…` and Cardano Preprod tx `d35a603d…`. Seat 2 signs the post-rekey calls and does not sign the replace. This is not an edit of `91c9370f…` or `ac46d932…`. It is not ML-DSA and not an external audit. `continuity-pin` (`ac46d932…`) `bind` at block `622900` is an unauthenticated one-shot hash of Keel digest `faaffac2…` and Cardano Preprod tx `d35a603d…`. It does not verify a Cardano, Mithril, or RISC Zero proof. `reader-link` and `continuity-pin` are still 1-of-1. The signed shield remains `d4f43d24…`.
- No mainnet deployment exists.
- No mainnet transaction was authorized.
- No external cryptographic or Compact-contract audit is complete. An author read of the circuits is not that audit. The external scope is the spend circuits, the dual gate (Keccak preimage plus Ed25519), the Hybrid-7 verifier hatch, and the Keel evidence bind. It has not been commissioned.
- No institutional pilot is complete.
- This pull request remains open. Midnight has not accepted this proposal.

### Maintenance authority

Committee keys are classical Midnight maintenance keys. This draft cannot change their scheme. Whoever holds a threshold of them can replace the verifier. Replacement is the ledger pair `VerifierKeyRemove` then `VerifierKeyInsert`. This draft does not specify a delay or a cancel inside the contract, and it does not claim Midnight has added one.

`evidence/maintenance.json` is an indexer read dated 2026-12-09. It was not repeated live for the sentences below. In that file, Mode 2 `7e676d25…` is length 1 and threshold 1. Grade 2 `8d15ef41…` is length 0, threshold 1, lock "immutable lock". hybrid-5 `8b6b569d…` and hybrid-6 `58cd0ce8…` are length 0. The file has 13 contracts. It does not contain token-1, nft-1, sft-et-1, fungible-1, nft-auth-1, governance-1, move-pin, reader-7, or Hybrid-7. Those committee lengths are UNKNOWN here. They are not filled from the one-Schnorr-key sentence.

A Hybrid-7 replace and rollback in the closed Step 1 run used a 2-of-3 committee. A one-key committee is not that rule. An empty hybrid-6 committee cannot be re-keyed. The recorded Hybrid-7 swaps reused one compiled key (block 622797, key `d88ff499…`) or changed the verifier word from `ed25519` to `ed25519-2` on `d14a2b39…`. Neither is a rehearsal of a different signature scheme. Midnight may install one Schnorr key at deploy. Until a governed committee replaces it, that key can replace verifier keys. Already-deployed one-key addresses are not locked by this draft and are not redeployed by it.

### What no profile in this draft does

No ML-DSA check. No Pretzel check. No native lattice verifier. No allowance. No claim that the Ed25519 point or the Compact proof is post-quantum. No claim that a quantum forgery of the elliptic-curve proof still has to open the Keccak preimage. No claim that an unauthenticated Preview reader or a one-shot hash anchor is a production exit. No institutional pilot. No mainnet transaction. Updating this text does not accept the proposal. It also does not strand an issued asset whose preimage is still known: the Keccak commitment remains the account id when a later committee installs a post-quantum verifier. A lost preimage is a different failure, and this draft has no recovery circuit for it.

## Rationale

Separate profiles keep one evidence set from being relabeled as another. Hybrid-6's same-account checks and intent cursor stay on hybrid-6 because a self `sft-move` on hybrid-5 can increase a lot, and because an empty committee cannot take a later rule. The receipt is one hash so a copied authorization is not silent acceptance on another family. The chain word stays the constructor network name so a `preview` deployment is not described as Preprod, and so neither word is described as a kernel chain id. The Keccak commitment stays the account id so a later verifier does not make the issued asset worthless.

## Path to Active

### Acceptance criteria

This remains Draft until Midnight editors change the status. The criteria below are tests for a later review. They are not a statement that the review has happened.

- Two independent calculations of hybrid-6 `keyOf`, `accountOf`, and `intentOf` agree on the vectors in this directory and in qvitrn-mode1.
- The receipt client and `receiptOf` in token-1, nft-1, and sft-et-1 agree on `scripts/refclient/fixtures.json`.
- Preview hybrid-6 `58cd0ce8…` shows the empty committee recorded for that address. Register and issue 25 are the indexed calls from run 48319799409. No hybrid-6 spend was submitted. Deploy hash `4cb4b47cd2455a25ab7aba68c01fc3070e3d6a0e06b68eaad0d36e59aa3f0774`. Lock hash `7dc13e70a98873b18dc225283f197071066ad3ea8b45df1aecefaab2ebfb4e61`.
- Hybrid-7 Preview evidence for verifier replace and rollback is the closed Step 1 record named above (contract `0e088405…`). Hybrid-7 Preprod is a separate row, not a relabel of that Preview run: contract `4118b4ae…`, run 49395278106. Neither row is ML-DSA, an edit of hybrid-6, or mainnet.
- Token-1 has one Preview deployment and no second deploy. Contract `af84a5e83ee804e6d8c78bb1aa0f7ed7c8a7ac395c39ec014ba6ad620c6533ef`. Deploy transaction `0049a57adea5afcb452325d98692424ecfe0df7e633def4329119070be1b9e788d`. Block `510198`. Indexer hash `b5f43a0d88a8c414204d73131a6436a2f34034779a450cb55b86c4c4f02dfc9d`. The indexer action is `ContractDeploy`. Compact 0.37.0. Proof server 9.0.2. Submission used the Preview websocket because the public HTTP RPC returns 403 HTML above about 8 KB. This is token-1 constructor evidence only. Later indexed calls on that same contract are two registers, one issue, and one transfer. Burn is not indexed. It is not an NFT, SFT, ET, Mode 1, or Hybrid-7 result.
- `qvitrn-nft-1` version 1 has one Preview deployment. Contract `915fdc5da9c2d5f7497e352507e90b699554a5526553d576e37c2cb3209145b0`. Deploy transaction `00843945f07951617801f72d3ff1e4b23fe2087d562e1e0bde556b5f661307a591`. Block `510405`. Source commit `b7c194a95eb10373f692299b80f2dfc0b0ac8782`. Source sha256 `09665245f3ee436eaf73218261060083fd8676b6457dc86ac1a38e09b1ce80be`. Manifest commit `9935d33` on `step9-nft-preview`. Indexed calls are three `register`, two `createCollection`, two `mint`, and one `transfer`, blocks 510586 through 510644. At block 510634, collection A token 1 was `owner-a` and collection B token 1 was `owner-b`. At block 510644, collection A token 1 was `owner-b` and collection B token 1 was still `owner-b`. Wrong-collection, stale, replayed-nonce, bad-preimage, and fungible-family calls were refused and were not submitted. `register` calls `ed25519Verify` and opens the Keccak preimage. The indexed spend paths compare the word `ed25519` and open the preimage; they do not call `ed25519Verify`. Receipt hashes were checked by the local client, not stored on chain. This is not SFT, ET, token-1, Mode 1, or Hybrid-7 evidence.
- `qvitrn-sft-et-1` version 1 has one Preview deployment and no second deploy. Contract `33d10e687610a82af42fa7d8e8ac1d2ea97f661f82698fb51379201a49e867fb`. Deploy transaction `00bfba5b716f4f5a7256869fad4062856493347eb53bd7c6e8694c8396c4d8f660`. Block `511934`. Indexer hash `4cb2dd2ebe3fccb818e79f0e817e339a6fa7fd121830a45accb2aee379fe8817`. SFT calls are two `register`, two `mintLot`, one `transferLot`, and one `closeLot`, blocks 511942 through 511991. ET calls on that same contract are `registerType`, `putRecord`, and `retireRecord`, blocks 511999, 512008, and 512017. Lot quantities stayed 7, 3, and 4 across the ET writes. Manifests `docs/step10-sft-manifest.json` and `docs/step11-et-manifest.json` at `5fca479` on `step8c-token1`. `register` calls `ed25519Verify` and opens the Keccak preimage. The indexed spend paths compare the word `ed25519` and open the preimage; they do not call `ed25519Verify`. Lattice verification is false. This is not token-1 burn, not nft-1, not Preprod, and not acceptance of this proposal.
- No mainnet transaction has been sent. Midnight Preprod suite run `49734027026` (`evidence/preprod-suite.json`) is indexed on Preprod (`token-1` `b1a55cdb…` issue and burn, `nft-1` `eafe1b44…`, `sft-et-1` `2956a31a…`, `fungible-1` `acd5bc20…`, `nft-auth-1` `74c7bd3e…`, `governance-1` `2b463b81…`). Production drills, an institutional pilot, an external audit, and mainnet review were not started. Mainnet waits on a proposal Midnight has accepted, and on a separate authorization.

### Implementation plan

The reference source and the tests are in qvitrn-mode1. Historical Preview transactions stay in that repository's evidence index. `check-evidence` figures in older commits of this draft are historical counts. They are not a new evidence run, and they are not token-1 evidence.

## Backwards compatibility

Hybrid-3, Mode 2, hybrid-4s, Grade 2, hybrid-5, and hybrid-6 stay readable. Their source and their indexed transactions are not rewritten. A hybrid-6 key domain does not open a hybrid-5 spend or a token-1 balance. Token-1's balance label is `qvitrn-token-1-bal`, not a hybrid-6 domain.

## Security considerations

- Not post-quantum end to end. Shor's algorithm does not invert a Keccak-256 commitment. Grover's algorithm is a square-root search. Ed25519 is not post-quantum. The Compact proof is an elliptic-curve zk-SNARK, so it is not post-quantum either. A quantum forgery of that proof satisfies the in-circuit preimage check without the secret. The commitment is a durable account id for a later verifier. It is not an independent post-quantum spend control under the current proof.
- Loss of the Keccak preimage strands that holder's balance. This draft defines no recovery circuit for a lost secret. On original Preview token-1 `af84a5e8…`, burn was not indexed because that witness is not on the machine that holds this record. `burn` exists. The side-probe burn on `01918bdf…` does not close `af84a5e8…`.
- An issued balance is not the Ed25519 key. Retiring that gate is a new profile row plus a committee verifier replace. It is not a burn of the holder. hybrid-6 cannot take that replace. Hybrid-7 can, and the indexed replace did not move balances.
- `reader-7.record` and `continuity-pin.bind` take no signature. They are not authorization. The authorized path is the separate contract `d14a2b39…`: two distinct seats of a 2-of-3 must sign, and `record` and `bind` are refused until `replace` has moved the verifier word. That does not rewrite `91c9370f…` or `ac46d932…`. `register` on token-1, nft-1, and sft-et-1 does take an Ed25519 signature. Do not describe those two facts as one fact.
- Not a third-party audit. An independent review by Island-Ghost, dated 8 December 2026, is recorded in qvitrn-mode1 at `docs/review/island-ghost-2026-12-08.md`. It reviewed an earlier tree (`b2f0978`). This draft does not adopt that review as an audit opinion. The reviewer is not unnamed. The review is not an external audit.
- Delegated proving. On token-1, nft-1, sft-et-1, and fungible-1, a spend opens a fixed preimage and does not rotate it, and those spends do not call `ed25519Verify`. A prover who is handed that witness learns a credential that remains valid for a later spend. Mode 1, Hybrid-7, hybrid-6, grade2, and nft-auth-1 `attach` and `detach` check a signature and rotate, so a leaked next secret on those paths is single-use. This draft does not mark the static-preimage profiles local-proving-only, and it does not edit their deployed circuits. Both choices stay open. This is not a claim that those profiles implement MIP-0022.
- hybrid-9 checks both and rotates. A leaked current secret does not survive the next indexed spend, and a wrong secret never leaves the circuit. hybrid-10 and exit-1 do not check Ed25519. Do not describe them as hybrid, and do not attach them as a second spend of the same coins. Loss of the next witness after a rotation that was not saved sticks the account. That already happened on abandoned hybrid-10 `6228c686…`. Store the next witness before the proof is discarded. A master seed that derives every secret is not in these circuits.
- exit-1 `admit` does not move value. The checker and the exit-1 minter are trusted for any later credit. `issue` does not read the receipt. Overflow of the recipient balance is the only amount check on `issue`.
- Hybrid-5 `8b6b569d…` still lacks the same-account checks.
- Grade 2's one proof is not dual control.
- A one-key maintenance committee can replace verifier keys.
- The Hybrid-7 approval registry does not insert a verifier key.
- Preprod suite evidence is testnet-only; production drills and external audit are not complete. Mainnet is not authorized.

## Implementation

[BikramBiswas786/qvitrn-mode1](https://github.com/BikramBiswas786/qvitrn-mode1). Hybrid-6 source: `contracts/qvitrn-hybrid-6.compact`. Hybrid-7 source: `contracts/qvitrn-hybrid-7.compact`. hybrid-9 source: `contracts/qvitrn-hybrid-9.compact`. hybrid-10 source: `contracts/qvitrn-hybrid-10.compact`. exit-1 source: `contracts/qvitrn-exit-1.compact`. Token-1 source: `contracts/qvitrn-token-1.compact`. NFT and SFT/ET: `contracts/qvitrn-nft-1.compact` and `contracts/qvitrn-sft-et-1.compact`. The receipt client: `scripts/refclient/receipt.mjs`.

## Testing

Follow [developer-testing-guide.md](mip-xxxx-post-quantum-hybrid-token/developer-testing-guide.md). Nothing in that guide sends a transaction. Worked vectors: [vectors-hybrid3.json](mip-xxxx-post-quantum-hybrid-token/vectors-hybrid3.json) and [vectors-grade2.json](mip-xxxx-post-quantum-hybrid-token/vectors-grade2.json).

## References

- Compact language 0.29.0, compiler 0.37.0. Mode 1's indexed deploy used Compact 0.36.1 (language 0.28.0).
- FIPS 204 names ML-DSA-65. Those sizes are not a circuit check in this draft.
- Step 1 record: `biswasbikram016/qvitrn-prove-run`, `evidence/step1-release-manifest.json`.
- Midnight Preview indexer `https://indexer.preview.midnight.network/api/v4/graphql`.

## Copyright Waiver

All contributions (code and text) submitted in this MIP are licensed under the [Apache License, Version 2.0](https://www.apache.org/licenses/LICENSE-2.0).
Submission is governed by the Midnight Foundation Contributor License Agreement.
