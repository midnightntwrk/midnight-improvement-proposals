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

## How to test

Testers and reviewers use the same public repo: [BikramBiswas786/qvitrn-mode1](https://github.com/BikramBiswas786/qvitrn-mode1). The setup guide is [SETUP.md](https://github.com/BikramBiswas786/qvitrn-mode1/blob/main/SETUP.md). Midnight Preview only.

```sh
git clone https://github.com/BikramBiswas786/qvitrn-mode1.git && cd qvitrn-mode1
npm install
npm test
npm run keyof
npm run read-preview
npm run check-evidence
```

Steps 1 to 7 recheck the indexed Preview evidence and send nothing. On `qvitrn-mode1` commit `d161021`, `npm run check-evidence` reports found 94, missing 0, other-contract 0, unlisted 0. The one-page rule is [docs/STANDARD.md](https://github.com/BikramBiswas786/qvitrn-mode1/blob/main/docs/STANDARD.md). hybrid-5 `8b6b569da070f3ce2709cf275eee1ea1c02fa88fc278495efcf9f6a83498759e` is in that count: deploy block 454399, maintenance update block 454403, committee length 0, no spend yet. The spend rule is a Keccak-256 preimage plus Ed25519. It is not post-quantum end to end. Step 8 is the one-wallet send: one fee wallet pays the fees, two Mode 1 names are contract entries, one issue, one spend, one `evidence/runs-<date>.json`. That check exits 1 unless the record says `feeWallets: 1` and `token` is `fungible`.

The desk is `npm run desk`, or either hosted copy: [qvitrn-mode1-desk.netlify.app](https://qvitrn-mode1-desk.netlify.app/) and [qvitrn-standard.netlify.app](https://qvitrn-standard.netlify.app/). Both are the same review build. The page reads the indexer and checks the published `keyOf` vector. A spend is step 8.

## Abstract

This draft's chain-enforced profile is `qvitrn-hybrid-3`. A fungible balance, an NFT owner, a semi-fungible quantity, or a data commitment changes only when one Compact transition accepts both of these over the same intent:

1. a Keccak-256 preimage of that account's key commitment
2. an Ed25519 signature of that account

Either check alone is refused. The secret is a witness and is not written. The commitment rotates on every spend.

ML-DSA-65 and Pretzel do not fit Compact 0.36.1. They are not this profile. The sections below the canonical profile that still name them are the withdrawn application draft. They are not what Preview enforces.

Mode 1 is this profile. Mode 2 is `qvitrn-rev-3`, the same spend shape under `persistentHash`. Mode 2 is indexed on Preview and is optional. It is not canonical, and it is not a lighter proof. A wallet that implements only Mode 1 is conforming.

The four asset classes are operations of this one circuit: `issue` and `transfer`, `nft-mint` and `nft-move`, `sft-mint` and `sft-move`, `data-set` and `data-move`. A fungible intent does not move an NFT. The file behind an NFT or a data commitment is not stored. A data anchor does not prove the file is true or legally owned.

The treasury desk, the officer threshold, and the allowance draw from closed [#461](https://github.com/midnightntwrk/midnight-improvement-proposals/pull/461) are application governance. This circuit does not check them. ML-DSA-65, Pretzel, and `qvitrn-token-proof-1` stay in the withdrawn draft. They are not a mode.

Compact 0.36.1 on ledger 9 can verify Ed25519 and can hash with `keccak256`. It cannot verify ML-DSA-65. `persistentHash` is SHA-256, as the Compact 0.35.0 release notes state. This profile does not use it. The chain-enforced hash is `keccak256`.

A one-shot Preview contract once stored a commitment of an ML-DSA public key and checked only Ed25519. That is not this profile. This profile checks a Keccak-256 preimage and Ed25519. It does not check ML-DSA-65.

This is not a registry. It does not specify the unshielded or shielded UTxO profiles. It is not mainnet. It moves no tNIGHT.

The file name uses `xxxx` because an editor assigns the number.

## Canonical profile `qvitrn-hybrid-3`

Source: [qvitrn-hybrid-3.compact](./mip-xxxx-post-quantum-hybrid-token/qvitrn-hybrid-3.compact). Compact 0.36.1, language 0.28.0. It compiles with `--skip-zk`. Proving keys are not in this pull request.

### Encoding

`keccak256<T>` hashes the Compact field encoding of `T`. There is no extra length prefix.

| Type | Encoding |
|---|---|
| `Bytes<32>` | 32 raw bytes |
| `pad(32, s)` | UTF-8 of `s`, left-aligned, zero-filled to 32 bytes |
| `Uint<64>` | 8 bytes, little-endian |
| `Vector<N, Bytes<32>>` | the N blocks concatenated, 32N bytes |
| `wordOf(n)` | `keccak256` of the 8-byte encoding of `n` |

`wordOf(25)` is `545bd83f11ea144bbad616cbd6b3b7bdc1bce29111f4d03e2c9b894750ed57ea`. That is Keccak-256 of the eight bytes `19 00 00 00 00 00 00 00`.

### Domain strings

`qvitrn-hybrid-key3`, `qvitrn-hybrid-reg3`, `qvitrn-hybrid-3`, `nonce-0`, `state-0`, `issue`, `transfer`, `nft-mint`, `nft-move`, `sft-mint`, `sft-move`, `data-set`, `data-move`.

### Commitment

```text
keyOf(contract, account, secret) =
  keccak256<Vector<4, Bytes<32>>>([pad(32, "qvitrn-hybrid-key3"), contract, account, secret])
```

`contract` is `kernel.self().bytes`, not a caller-supplied id. A commitment registered on another contract, including hybrid-1's `03d1cc84…`, does not open here even if the secret is the same. The same secret under two account names is two commitments.

Register message:

```text
keccak256<Vector<4, Bytes<32>>>([pad(32, "qvitrn-hybrid-reg3"), kernel.self().bytes, account, keyHash])
```

Intent, thirteen 32-byte blocks:

```text
pad(32, "qvitrn-hybrid-3"), chain, kernel.self().bytes, account, asset, tokenId,
previous, recipient, data, op, wordOf(amount), nonce, nextKey
```

`spend` asserts the public contract id equals `kernel.self().bytes` before it hashes the intent.

Worked `keyOf` for hybrid-1 account `a` (secret all-zero for the vector; the live secret is not published):

```text
pad(32, "qvitrn-hybrid-key3") || kernel.self().bytes || account || secret
```

A second implementer rebuilds the intent the same way. hybrid-1's stored intent `ed0fc63a492ada8f21643531a8e921d735e2b4c1cd79ad8ff437a7fb0445e8d4` is `keccak256` of twelve concatenated 32-byte blocks, in this order: `pad(32, "qvitrn-hybrid-1")`, the chain word, the contract id, the asset word, the token id, the previous state, the recipient, the data word, `pad(32, "issue")`, `wordOf(25)`, the nonce word, and the next key. It is not a hash of the raw ASCII labels.

Mode 1 stores `keyHash`, `edPk`, `nonceOf`, `stateOf`, `balances`, `nfts`, `lots`, `records`, `recordOwners`, `minter`, and `minterPk`. A balance is `Uint<64>`, eight bytes, little-endian. `edPk` and `minterPk` are Compact `Curve25519Point` values. The circuit compares the spend's point with the stored point. This text does not define a second encoding of that point. Ed25519 signs the 32-byte Keccak digest returned by `intentOf`, not the thirteen blocks in the clear. The worked Mode 1 issue of 25 uses next key `22` repeated 32 times, a zero recipient, and zero data. Those bytes are in [vectors-hybrid3.json](./mip-xxxx-post-quantum-hybrid-token/vectors-hybrid3.json).

### Register and issue

An account name is 32 bytes. The first `register` of that name wins. A second register fails `already registered`. Register opens `keyOf(kernel.self().bytes, account, secret)` and checks Ed25519 over the register message. Both must pass.

The constructor takes the minter account name and the minter's Ed25519 public key. Only that name may `issue`, `nft-mint`, or `sft-mint`, and only if the Ed25519 key registered for it equals the key pinned in the constructor. A first-come registration of the minter name with any other key fails `minter key`. The minter must register before it can mint. Any other registered account can receive, transfer what it holds, move an NFT or an SFT lot it owns, and `data-set` or `data-move` a record it owns. It cannot mint.

### Maintenance authority

Midnight sets a one-key classical Schnorr maintenance authority at deploy. That key can replace the spend verifier. The hash lock does not constrain it.

On `f125cd8d…`, `b458df18…`, and `7e676d25…` the indexer now shows threshold 1, counter 1, and one Schnorr key. The update replaced the deploy key with a different single key before any `issue`. The replacement secret is not in this repository. The committee length is 1, so those addresses are not an empty committee, and the log word "destroyed" is not a chain check. `8d15ef41…` is the address whose committee length is 0. An empty committee cannot sign a verifier replacement. A later prover change on a Mode 1 address that still has one key is not closed by this text, and this draft does not redeploy those addresses.

### Allowance and delegated spend

This profile has no `approve` or `draw`. A third party cannot move an asset on the owner's behalf. Every state change is signed by the account that holds the asset, and that account opens its own hash commitment in the same transition. Delegated spend is out of scope. A later profile that adds it must require the spender to open a hash commitment as well. Until that profile exists, there is no allowance path that a quantum attacker can hijack.

### Low-RAM proving

The Keccak-256 + Ed25519 spend key measured on 5 December 2026 is 553,678,623 bytes (run [47535183818](https://github.com/BikramBiswas786/qvitrn-prove-run/actions/runs/47535183818), proof server 9.0.2). `ls -h` prints that file as 529M. It is one size, not two. Mode 2's job [47417212317](https://github.com/BikramBiswas786/qvitrn-prove-run/actions/runs/47417212317) printed `553M` for `spend.prover`. That `ls -h` figure is larger than 529M, so it is not the Mode 1 byte count. A phone or a browser tab cannot generate either proof. The witness is not sent to a remote prover. This standard is chain-enforced for a desktop or a proof server that can hold the key. `ed25519Verify<32>` checks the signature over the 32-byte Keccak-256 digest of the thirteen blocks. It does not sign those blocks in the clear.

### What is post-quantum here

The Keccak-256 preimage is the post-quantum half. The Ed25519 point is public ledger state. A quantum attacker recovers that signing key from the point, so the signature adds nothing against that attacker. It still stops a classical attacker who has not broken Ed25519 and does not have the preimage. "No rewrite" applies only to the hash check when Midnight replaces its elliptic-curve zk-SNARK. It does not make the stored Ed25519 point post-quantum, and it does not apply to a change of this commitment formula.

### Where the modes are

Mode 1, Mode 2, governance, and the mainnet bar are the three sections after the evidence table. Those sections are the rules for this profile. The withdrawn draft further down is not.

### What Preview has already indexed

`qvitrn-hybrid-3` is the deployed bytecode. hybrid-1 and hybrid-2 are earlier profiles that do not bind the contract or pin the minter key.

| Profile | Address | What landed |
|---|---|---|
| Mode 2, optional, not canonical | `7e676d25a54e02e9a2861e6ac010c50296412ee557c4ddf1142714527e6133d2` | Job [47417212317](https://github.com/BikramBiswas786/qvitrn-prove-run/actions/runs/47417212317), green. `persistentHash` (SHA-256), not Keccak-256. Deploy `0035968e97eddc4b89f34acfc7d7c30fff1e1421d7f30478b18a9ae733ce2c2040`. Authority replaced `00ada2026f9d25bf564df694cadc43c2d0892e36764b534e880a397bd35b6a4216` before issue. The indexer still shows one Schnorr key. Register `001885c8cf7360fc9a7b648b5aae422f7cf5ae54978fa4fd40dc0e2fbfb24c81a4`. Issue `00dee83acf1f83ffd037fe79664c6705b483ff2b6c5791785e55459940b76890db`. Then `nft-mint` `006fc755…`, `sft-mint` `00302f84…`, `data-set` `00aa5312…`, `transfer` `00c2bb83…`, `nft-move` `000c4ae3…`, `sft-move` `00a6096d…`, `data-move` `005fb7a5…`. Second account registered `0070206b95599583d9a51d54cee0f518400828d2188e2a95e05ca8f5df84cd2146` and did not spend. Spend prover file printed 553M. Not lighter than Mode 1. Not stronger. A wallet that implements only Mode 1 is conforming. |
| Mode 1, full asset evidence | `f125cd8d14d0d13f43e779508ad74a026401c123f09e7493de87a94122a8561c` | Job [47347481270](https://github.com/BikramBiswas786/qvitrn-prove-run/actions/runs/47347481270), green. Deploy identifier `0054dd0e…`, indexer hash `3e5dfe4d…`, block 395534. Authority replacement `00df811d…` at block 395537, before any issue. Then register, issue 25, register `account-user`, `nft-mint`, `sft-mint`, `data-set`, `transfer`, `nft-move`, `sft-move`, `data-move`. Those spends are the minter. Holder spend: `account-user` transferred 1 fungible back to `account-a` at block 400443, identifier `009c71e8d6724303a42e15569f4359e5e4b9f1e5382b5bb195e6bcd70cfb03248c`, indexer hash `a2a15a32…`, job [47433490084](https://github.com/BikramBiswas786/qvitrn-prove-run/actions/runs/47433490084). Its commitment rotated to `b7f7e9ec…`. Later holder spend, 5 December 2026: run [47535183818](https://github.com/BikramBiswas786/qvitrn-prove-run/actions/runs/47535183818), block 410759, 1 fungible from `account-user` to `account-a`. Indexer hash `d6865a7b446cbc2eec883aaa79e841269c1bb6f4641bed6c876bbe20835258c4`. Runner identifier `00106ab5718be6cee068f24ba6b1139c13db9a10ce7952696ac9e5bc0d5bb92537`. `account-a` 16 to 17. `account-user` 9 to 8. New commitment `edf2278d17ba6f7f2ce91e3f218f02afb574f08b490437eb1b909e980c92a9b6`. Spend key 553,678,623 bytes. Proof server 9.0.2. The runner checked the live preimage, wrote the next secret to a mode `0600` file, and sealed one AES-256-GCM backup before the prover was asked. It did not run in a browser. That runner has no OS keychain. The next preimage is in the private artifact of that run. Later desk spend, 6 December 2026 (Asia/Calcutta): run [47565937779](https://github.com/BikramBiswas786/qvitrn-prove-run/actions/runs/47565937779) (private runner log), profile `desk`, Compact 0.37.0. Identifier `0033e4740461ccceb839f5658d52a77c2f93276709b34a5c1889af69667819d8d8`, indexer hash `c83ba695fe41fff3eb0b371fac6ae11bff767f76ace8c0b91cbdc09d78e5d043`, block 413969, block hash `c890176e9b0f53c08a938ae7493c0ebccf67ffdadd96d2c138892004ccc2b8bf`, 02:24:42 IST. `account-user` transferred 1 fungible to `account-a`. Balances moved from 17 and 8 to `account-a` 18 (commitment `75093a6a2f39d971ae887866e17ed010ee8fdf7e42e4c83c585dcc2f50179e8c`, unchanged) and `account-user` 7 (new commitment `8281ea051076a098cf9b0813166401791670fdff568ce0bb7e45ce18b86ca32d`). Mode 1 is not redeployed; this is a further spend on `f125cd8d…`. The account named `user` is retired: it was registered with the published `0x07…07` vector secret (live commitment `79ca3dd5…` equals `keyOf(f125cd8d…, "user", 0x07…07)`), so its hash lock is void. A spend would still need the Ed25519 key, which is not in the review repo. It holds 0 tokens. |
| Mode 1, conforming fungible | `b458df1847f5b5f07a070f1a01a5e309a50c7c5ce6e0f68aefda01c680880cbc` | Indexed from block 393435, indexer hash `951cd36964a2de59d4886079564c666d4741eb5f1909e146a52949293c579863`. Latest action block 393647, indexer hash `95aec6ca087496d9c13ae3fe3a7b1b5a17ac91570fa38b12dc1719af4e133e7d` (account `user` registered). Runner ids from job [47315331125](https://github.com/BikramBiswas786/qvitrn-prove-run/actions/runs/47315331125): deploy `0047d841…`, authority replacement `00c14646…` before any issue, register `00374913…`, issue 25 `00628d68…`. The next preimage was not saved, so this minter cannot spend again. NFT, SFT, and data were not called. |
| hybrid-3 | `19c218c88a833da92abcb62987ec75cd2bef7773908806855a68846aa2bf209b` | deploy `713ab3b2…` (block 385967), register `6cf312c6…` (block 385995), spend `caef14d9…` (block 386061), second register `c283b074…` (block 389610, account `user`). Commitment rotated from `61c760fe…` to `c50f4aa3…`. Job [47211050829](https://github.com/BikramBiswas786/qvitrn-prove-run/actions/runs/47211050829) printed DONE then was cancelled: the process did not exit. The chain calls stand. The midnight-js deploy installed a single-signature maintenance authority. That key was not replaced. This address is not a conforming deploy. |
| hybrid-1 | `7ee02b4c8dc1cd5df5f29e54e876df88c5be576254bcd865ff49f66ad6c23320` | register at block 377172, one `issue` of 25 at block 377189. Commitment rotated. Secret not in state. The next preimage was not kept, so it cannot spend again. NFT, SFT, and data maps are empty. Its commitment does not bind the contract. |
| hybrid-2 | `926856bddaa9260693e2a9221ebc7c8c297c98b26a654de2e92a1a24b321287a` | deploy, three registers (account a, account b at block 380671, and the user), and every spend in [claim-audit.md](./mip-xxxx-post-quantum-hybrid-token/claim-audit.md), including `data-set`, `data-move`, and the second key's spends. Decoded after the last call: issuer 19 and SFT 4, user 6 and SFT 3, NFT `nft-1` with the issuer, data `payload-1` with the user. |

hybrid-2 account `a` reused hybrid-1's commitment `03d1cc84…` because `keyOf` hashed only the domain and the secret. That is the gap `qvitrn-hybrid-3` closes. It is still true of the live hybrid-2 address.

These are contract numbers. The fee was DUST. No tNIGHT moved. Midnight still checks the Compact proof with an elliptic-curve zk-SNARK.


## Modes

Two profiles. One spend shape. A different hash. A wallet implements one profile. It does not mix the domain strings.

#461 specified one application rule, ML-DSA-65 and Ed25519, and then named asset profiles under that rule: `qvitrn-token-1`, `qvitrn-nft-1`, `qvitrn-sft-1`, `qvitrn-data-1`. Those profile ids are the withdrawn draft. They are not what this circuit checks. The asset split survives as operations inside one Mode 1 contract, not as four signature domains.

### Mode 1 — `qvitrn-hybrid-3` (canonical)

The hash is Keccak-256. Another chain can recompute it. The domain strings are `qvitrn-hybrid-key3`, `qvitrn-hybrid-reg3`, and `qvitrn-hybrid-3`.

A deploy is conforming only when all of these hold:

1. The constructor stores the minter account and that account's Ed25519 point.
2. Before any `issue`, the deploy maintenance key is replaced. A committee of length 1 is a replacement, not an empty committee. Grade 2 is the profile whose committee length is 0.
3. `keyOf` binds `kernel.self().bytes` and the account.
4. Every state change opens the current secret and a fresh next commitment. An empty next key, or a next key equal to the current commitment, is refused.
5. There is no `approve` and no `draw`.

`f125cd8d…` meets that list and has one spend of each asset operation. `b458df18…` meets that list for a fungible issue only, and its next preimage was not kept. `19c218c8…`, hybrid-1, and hybrid-2 do not meet it.

### Mode 2 — `qvitrn-rev-3` (optional, indexed, not canonical)

The hash is `persistentHash`, which Compact 0.35.0 documents as SHA-256. The domain strings are `qvitrn-rev-key3`, `qvitrn-rev-reg3`, and `qvitrn-rev-3`. Rotation, the contract binding, the minter pin, and the refusal of an empty or reused next key are the same assertions as Mode 1. The source is [qvitrn-rev-3.compact](./mip-xxxx-post-quantum-hybrid-token/qvitrn-rev-3.compact).

Preview address `7e676d25a54e02e9a2861e6ac010c50296412ee557c4ddf1142714527e6133d2`. Job [47417212317](https://github.com/BikramBiswas786/qvitrn-prove-run/actions/runs/47417212317). Deploy, authority replacement before issue, register, and one spend of each asset operation are in the evidence table. The second account registered and did not spend. The spend prover file printed 553M. Mode 1's file printed 529M. Mode 2 is not a phone path and not a 4 GB path.

#461's REV is not Mode 2. That opening did not rotate, did not bind the contract or the account, and the Preview contract checked only Ed25519.

Mode 2 is not stronger than Mode 1. Against a quantum attacker both are a 256-bit preimage. It is not the lower-RAM profile. A wallet that implements only Mode 1 is conforming. A wallet that implements Mode 2 must use these domain strings and this hash, and must not accept a Mode 1 commitment. Details: [rev-status.md](./mip-xxxx-post-quantum-hybrid-token/rev-status.md).

## Governance

Two layers. They are not the same check.

### What the chain enforces

Mode 1 enforces five governance facts. Mode 2 enforces the same five. The Mode 2 address did replace the maintenance authority before issue.

1. **Verifier freeze.** Midnight installs a one-key classical Schnorr maintenance authority at deploy. That key can replace the spend verifier, which would remove the hash lock. The authority-lock claim is checked on Grade 2 `8d15ef411a2824bb37010c69198bb32af60508b92dfc635edd182ef80faf8a0a`, which has maintenance committee length 0 (threshold 1, counter 1; `npm run read-preview` in the review repo). An empty committee cannot sign a verifier-key replacement. Mode 1 (`f125cd8d…`) and Mode 2 (`7e676d25…`) are a known limit: each still has a one-key maintenance committee (length 1, threshold 1). A committee of length 1 is a key replacement, not an empty committee. Mode 1 is not being redeployed; the indexed evidence stays. A later prover change on an address that still has one key is a new deployment and fresh registers, not an in-place upgrade. The log word "destroyed" is not a chain check.
2. **One minter.** The constructor names the only account that may `issue`, `nft-mint`, or `sft-mint`, and it pins that account's Ed25519 point. Another key that registers the minter name fails `minter key`.
3. **First register wins.** The first `register` of an account name is the holder. A second register fails `already registered`.
4. **The holder spends.** A transfer, an NFT move, an SFT move, or a data move is signed by the account that holds the asset, and that account opens its own commitment in the same transition.
5. **No delegate.** There is no allowance. A later profile that adds a spender must hash-lock that spender too.

There is no officer set in the ledger state. There is no threshold. A 2-of-3 board is not a Mode 1 fact.

### What #461 specified, and what it still is

#461's fungible profile `qvitrn-token-1` spends a treasury when `threshold` distinct officers each produce an ML-DSA-65 signature and an Ed25519 signature over the same intent. One officer cannot move a 2-of-2 desk. A bearer spends with one hybrid key. A draw spends an allowance and the spender's nonce. The desk id is `qvitrn:desk:` plus the lowercase hex SHA-256 of the canonical JSON of `{standard, threshold, officers}`, with officer key ids sorted. The published desk id in that draft is `qvitrn:desk:05a91723d552a8fcbe4135277b8b1e70e192e0633a0221e20f45c7e10f04eab3`.

Rejection, one approval at a time: missing key bytes or a key id that is not the hash of those two public keys is `signer`; a key id that is not on the desk is `officer`; a repeated key id is `duplicate`; a failed pair of signatures is `hybrid_signature`; fewer than `threshold` distinct officers, after every listed approval verified, is `threshold`. Effect checks then follow: issue is `owner`; transfer is `balance` then `recipient`; burn is `balance`; draw is `spender`, then `allowance`, then `balance`. A spent allowance is omitted. It is not stored as `"0"`.

That desk is application software. Compact 0.36.1 cannot verify ML-DSA-65, and Mode 1 has no officer ledger. An application may refuse to submit a Mode 1 transaction until its own desk check passes. Preview will not. A receipt that mentions the desk must say `application` for the desk and `chain` for the Keccak-256 and Ed25519 spend. Skipping the desk is visible only by re-running the #461 vector. It is not visible in Mode 1 state.

The vectors, the 2-of-2 case, and the rejection order stay in the withdrawn draft below so a second implementer can rebuild them. They are not the Mode 1 spend rule.

### What a chain desk would take

A board, a threshold, or a delegated spender, enforced by the ledger, is a new profile. It is not a silent upgrade of `qvitrn-hybrid-3`. Each officer would open a hash commitment, not only publish an Ed25519 point. `spend` would count the threshold. A spender would open its own commitment. That profile needs its own domain strings, its own vectors, and its own Preview address before anyone calls it chain-enforced. Until then, institutional governance sits in the application, beside Mode 1, and the chain still only checks the five facts above.

## Mainnet

This draft is Midnight Preview. It is not mainnet. No tNIGHT moved. The fee was DUST. Preview state does not migrate.

#461's Path to Active, in the withdrawn draft below, has two meanings, and both still apply to that draft only. Active as an application standard meant two independent implementations passing the conformance vector, with the text still saying the ledger does not verify ML-DSA-65. Active as a consensus rule meant a released `mlDsa65Verify` builtin. Mode 1 does not use that builtin, so that second meaning is not the Mode 1 bar.

Mode 1 is already a Compact assertion on Preview. That does not make it a mainnet standard. Mainnet, when a Midnight mainnet exists, is a new address. It is reached only when all of these are true:

1. This text names Mode 1 as the only canonical spend rule. Mode 2 is indexed at `7e676d25…` and is optional. It is not canonical and not lighter.
2. One conforming Preview address has a deploy, an authority destruction before `issue`, a register, and one spend of each operation the standard claims. `f125cd8d…` is that Preview address. It is not a mainnet address.
3. A second implementation, not this repository, recomputes `keyOf` and the thirteen-block intent, refuses the negative vectors, and reads the same indexer rows.
4. The deploy checklist in Maintenance authority was followed on the address being cited, and the secret of the replacement key is not stored.
5. No sentence says Preview or mainnet verifies ML-DSA-65, Pretzel, or a post-quantum proof.
6. End-to-end soundness still inherits Midnight's elliptic-curve zk-SNARK until Midnight replaces that prover. Replacing the prover is not this MIP. Deploying this bytecode to mainnet before that replacement does not make the proof post-quantum. The Keccak-256 preimage does not need a rewrite when the prover changes. The stored Ed25519 point does not become post-quantum. A change of `keyOf` is a new profile.

A mainnet deploy that skips the authority destruction is not this standard, even if the bytecode matches.

## Grade 2: two-officer profile

Grade 1 is Mode 1 at `f125cd8d…`. Grade 2 is the two-officer grade. It is a different circuit, and it is already indexed. Mode 1 state does not rewrite itself into Grade 2. The holder spends out. An automatic move would be an upgrade key, and this grade does not install one.

The Compact 0.37.0 Grade 2 address is `8d15ef411a2824bb37010c69198bb32af60508b92dfc635edd182ef80faf8a0a`. Job [47509190751](https://github.com/BikramBiswas786/qvitrn-prove-run/actions/runs/47509190751). The Preview indexer shows:

- two officers, `account-a` and `account-b`, each opening a Keccak-256 preimage in the same mint. Trust assumption: both openings are witnesses of one proof, so the party who builds the mint proof holds both officers' current secrets. The circuit does not check that the two officers are distinct parties, or that the secrets were held separately before the proof was built.
- a supply cap stored by the constructor
- an allowlist change by `compliance`, which is not an officer
- a holder spend by `account-user`
- maintenance threshold 1, counter 1, committee length 0

No key can replace the verifier on that address. The lock transaction id was not returned by the wallet. The state change is what the indexer shows. `17e5377d…` is the earlier separated deploy and still has a 1-of-1 key. Do not cite it as this profile. The rows are in [grade2-037.md](./mip-xxxx-post-quantum-hybrid-token/grade2-037.md).

A mainnet deploy is this circuit at a new address. Preview history does not move. The committee length is 0 before the first mint. The chain word is not `midnight-preview`. The Compact proof remains an elliptic-curve zk-SNARK on that deploy too. Deploying it does not make the proof post-quantum, and it does not install `mlDsa65Verify`.

When Compact ships `mlDsa65Verify`, Profile L is a new contract. It is not a rewrite of `f125cd8d…` or `8d15ef41…`. The wallet cuts an ML-DSA-65 key when it stores the next secret and seals that key in the same backup. Restoring the backup keeps the same key. The holder then opens the hash lock and spends to that public key. The contract address changes once. The key does not. Compact 0.37.0 cannot check that signature. Run 47535183818 did not use it. The chain lock today is the Keccak-256 preimage.

Grade 2 is the two-officer grade, and it is indexed. A developer integrates it from [wallet.md](./mip-xxxx-post-quantum-hybrid-token/wallet.md). The public checker is [check-keyof.py](./mip-xxxx-post-quantum-hybrid-token/check-keyof.py). It does not use the prove runner. The Compact proof is still Midnight's elliptic-curve zk-SNARK. The wallet's ML-DSA-65 key is not that proof. It is the exit key the holder already holds.

The #461 desk remains application software. It is not Grade 2. A classical admin key that can freeze accounts or replace the verifier is a failure of this standard, not a feature of it.

## Motivation

A classical signature alone is not a post-quantum spend rule. A post-quantum signature alone is not enough while Ed25519 is the algorithm Compact can check. Both have to accept the same bytes.

I measured the Compact limit. An 8-bit constrained XOR compiles with `proof: true` and a prover key of about 449 KB. One polynomial step modulo \(q = 8380417\) compiles too: 447 KB for 4 coefficients, 1.8 MB for 16. Full ML-DSA-65 verify is hundreds of Keccak-f[1600] permutations plus the NTT product, UseHint, and the norm check. Compact has no `^`, no SHAKE, and no `mlDsa65Verify`. That circuit does not fit a Preview proof.

Existing native gadgets are already large. The same Ed25519 gadget, with a Keccak-256 preimage opening in one `spend` transition, compiles to k=17 and a 276,844,244-byte prover key. Proof server 9.0.2 on a 4,121,083,904-byte machine with no swap produced a `midnight:proof-versioned` proof: 10,588 bytes in 107.546 seconds. Peak prover RSS was 3,828,314,112 bytes. The client streamed the payload and stayed at 5,824,512 bytes RSS. An earlier run that kept the payload in the client was killed. SHA-256 of the proof is `d3e55109ab00bcf242d2032f0d0dc26527aca340a49c40e264095d96c6485074`. Available memory fell to 32,768 KB while that prove ran. That proof uses the local dummy contract address. It was not submitted, so it is not a Preview state change. Native `secp256k1EcdsaVerify` circuits are reported at 90–570 MB. A native builtin is the path to an on-chain ML-DSA check. It is not shipped.

A word phrase of 12 or more words is not an owner and not an asset id. The Midnight account that submits a transaction stays classical. That account is not the token holder.

## Security Considerations (canonical profile)

The post-quantum check is the Keccak-256 preimage. Shor's algorithm does not invert it. The Ed25519 point is public, so that half is classical. A quantum attacker recovers the signing key from the point and still cannot open the commitment.

The maintenance authority is classical Schnorr. Replacing the deploy key with one other Schnorr key does not remove it. The indexer still shows that one key on the Mode 1 and Mode 2 addresses. Grade 2 is the address with committee length 0. An unrotated authority can replace the spend verifier and undercuts the hash lock. A desk, a threshold, or an allowance that exists only in an application is not this lock.

The minter name is first-come, but the constructor pins the minter's Ed25519 key. Registration of the minter name with any other key fails. Issue, NFT mint, and SFT mint also re-check that key.

The Compact proof is still an elliptic-curve zk-SNARK. End-to-end soundness inherits that assumption until Midnight replaces the prover. The commitment formula does not change when that happens.

## Testing (canonical profile)

Recompute `wordOf(25)` and confirm `545bd83f11ea144bbad616cbd6b3b7bdc1bce29111f4d03e2c9b894750ed57ea`. Rebuild hybrid-1's intent `ed0fc63a…` from the twelve-block layout and hybrid-2's first issue from the thirteen-block layout. Confirm a commitment registered on one contract does not open another. Confirm an empty next key and a reused next key are refused. Confirm a non-minter account cannot issue, and that registering the minter name with a key other than the constructor pin fails. On the indexer, `f125cd8d…` has a `ContractDeploy` at block 395534, a `ContractUpdate` at 395537, and a `spend` at 396123. `19c218c8…` has no authority replacement before its issue, so it is not the cited deploy.

## Withdrawn application draft

The rest of this file is the earlier ML-DSA-65 application draft. It is not the chain-enforced profile. Do not merge it as the spend rule. The Path to Active, Security Considerations, and Testing sections that follow below describe that withdrawn draft. They are not the rules for `qvitrn-hybrid-3`.

## Specification

### Versioning

Standard id: `qvitrn-token-1`. Version: `1`. A behavior change requires a new version. Superseding this document requires another MIP.

### Algorithms

Both signatures are over the same message. ML-DSA-65 additionally binds a context string inside FIPS 204. Ed25519 does not.

| Algorithm | Public key | Signature | Context |
|---|---|---|---|
| ML-DSA-65 (FIPS 204) | 1952 bytes | 3309 bytes | 14-byte ASCII `qvitrn-token-1` |
| Ed25519 (RFC 8032, pure) | 32 bytes | 64 bytes | none |

Context bytes: `71 76 69 74 72 6e 2d 74 6f 6b 65 6e 2d 31`. That is 14 bytes, not 15. An ML-DSA-65 signature made with the empty context, or with a padded 15th byte, does not verify. Ed25519 is pure Ed25519 over the raw message, not Ed25519ph. The edge rule is RFC 8032, not ZIP-215. A non-canonical S, or a non-canonical public key, does not verify. Two libraries that disagree on an odd signature are not both conforming.

### Message

The message is the ASCII domain `QVITRN-TOKEN-1`, a NUL byte (`00`), then the UTF-8 canonical JSON of the intent.

Canonical JSON is RFC 8785 (JSON Canonicalization Scheme), restricted as follows:

- objects, arrays, strings, booleans, and null
- object keys sorted by UTF-16 code unit ascending
- no whitespace
- strings escaped the way `JSON.stringify` escapes them, which is the RFC 8785 string encoding
- numbers are safe integers only, in `[-9007199254740991, 9007199254740991]`, decimal, no exponent, no leading zeros, no `-0`
- no floats, no `undefined`
- `amount`, `supply`, every balance, and every allowance are canonical decimal strings, not numbers, so a quantity above `2^53 - 1` still has one encoding

### Identifiers

- Key id: `qvitrn:key:` plus the lowercase hex SHA-256 of `UTF-8("qvitrn/key@1") || 0x00 || mlDsaPublicKey || ed25519PublicKey`. Both public keys are in the hash. An approval whose Ed25519 key was not part of that hash is `signer`. It does not verify.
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

A logo is empty and is not part of the circuit binding.

### State

An opening state has `standard`, `version`, `kind = "balance"`, `chainId`, `contract`, `assetId`, `name`, `ticker`, `decimals`, `commitment`, `treasury`, `threshold`, `officers` (sorted), `supply = 0`, `balances = {}`, `nonces = {treasury: 0}`, `allowances = {}`.

`commitment` is an issuer label: 1 to 64 visible ASCII characters, not a word phrase of 12 or more words. It is mixed into the state hash. It is not a key, not a signature, and not an owner. The conformance vector uses `00`.

`stateHash` is the lowercase hex SHA-256 of the UTF-8 canonical JSON of those fields, excluding `stateHash`. A zero balance is omitted. An allowance remainder of `"0"` is omitted. `threshold` is at least 1 and no greater than the number of distinct officers. `supply` and every balance are decimal strings. The opening supply is `"0"`.

The vector file contains the opening object and `openingCanonical`. A second implementation rebuilds `openingStateHash` from that object. It does not trust a hash written beside missing fields.

### Intents

Intents are `issue`, `transfer`, `approve`, `draw`, and `burn`. Every intent carries `standard`, `version`, `intent`, `chain_id`, `contract`, `asset_id`, `nonce`, `created_at`, `expires_at`, `previous_state_hash`, `from_key_id`, and `amount`. `transfer`, `approve`, and `draw` also carry `to_key_id`. `draw` also carries `spender_key_id`.

`amount` is a canonical decimal string of base units: `^(0|[1-9][0-9]{0,77})$`, and it must be at least `"1"`. A JSON number is `amount`, including a safe integer. So is `"0"`, a leading zero, or a 79th digit. At 18 decimals, `"1000000000000000000"` is one whole token. A safe-integer cap is not used.

Effects:

- `issue`: treasury only. Increases supply and the treasury balance.
- `transfer`: decreases `from`, increases `to`. `to` must differ from `from`.
- `approve`: sets `from`'s allowance to `to` to `amount`.
- `draw`: signed by `spender_key_id`, who must not be `from`. Decreases the allowance and `from`'s balance, increases `to`.
- `burn`: decreases `from`'s balance and supply.

The nonce checked is the spender's: `spender_key_id` for `draw`, otherwise `from_key_id`. A successful intent bumps that nonce. A new recipient nonce is initialized to 0.

### Authorization

The treasury spends only when at least `threshold` distinct officers each authorize the same intent. One officer cannot move the treasury when `threshold` is 2. A bearer spends with that one hybrid key. Each approval carries a key id, both public keys, and both signatures. The key id must be the hash of those two public keys, defined above. Both signatures must verify. An Ed25519 public key that was not inside the key id is `signer`, even if its signature is valid for that other key.

### Rejection order

1. `standard` — wrong standard or version
2. `intent` — unknown intent
3. `field` — a required string is missing
4. `amount` — not a canonical decimal string of 1 to 78 digits, or it is `"0"`
5. `nonce` — not a safe integer, or it is negative. This check does not read the ledger.
6. `expired` — clock or window invalid (`now > expires_at` or `created_at > expires_at`)
7. `binding` — chain, contract, or asset does not match
8. `state` — `previous_state_hash` does not match
9. `nonce` — the integer is well formed, but it is not the spender's current nonce. This check reads the ledger, so it comes after `state`. The reason is still `nonce`.
10. Authorization, one approval at a time, in this order: the public-key bytes are present, or `signer`; the key id is in the allowed set, or `officer`; the key id was already used, or `duplicate`; the key id is the hash of those two public keys, or `signer`; both signatures verify, or `hybrid_signature`. After the list, fewer than `threshold` distinct officers is `threshold`.
11. Effect, and only the checks for that intent:
    - `issue`: `owner`
    - `transfer`: `balance`, then `recipient`
    - `burn`: `balance`
    - `approve`: none
    - `draw`: `spender`, then `allowance`, then `balance`

A key id that is not an allowed signer is `officer` before the binding is checked. The `officer` case is a real second key, whose id matches its two public keys, that is not on the desk. A key id that does not match its two public keys, and is an allowed signer, is `signer`.

Approvals are checked in the order they are submitted. The first failure wins. A bad signature is `hybrid_signature` even when another officer in the same list would have made up the threshold. `threshold` is only when every checked approval verified and the number of distinct officers is still below `threshold`. A repeated key id is `duplicate` before the second copy's signatures are checked. A bad signature on the second copy of the same officer is still `duplicate`.

Each effect case breaks one rule. The `allowance` case draws against a balance and no allowance. The `spender` case draws where the spender is the owner, and both the allowance and the balance would have passed. A draw that spends an allowance down to zero omits that entry. It does not store `"0"`.

A missing signature, a wrong length, a zeroed signature of the correct length, or a one-bit change in either signature is `hybrid_signature`. The state does not change.

### Conformance vector

[vectors.json](./mip-xxxx-post-quantum-hybrid-token/vectors.json) is the public vector. Seeds are labels, not wallets:

- ML-DSA-65 seed: `SHA-256(UTF-8 "qvitrn-token-1/conformance-pq")`
- Ed25519 seed: `SHA-256(UTF-8 "qvitrn-token-1/conformance-ed25519")`

An implementation passes only if it derives those public keys, rebuilds the canonical message, accepts both signatures, and rejects either signature alone. It must not trust a `bothAccepted` flag in the file.

Published opening values:

| Field | Value |
|---|---|
| Key id | `qvitrn:key:28ee7c6989804bc7615606ae61c03c3fd7a6417ffef81c75aefc4d8ea3268e65` |
| Desk id | `qvitrn:desk:05a91723d552a8fcbe4135277b8b1e70e192e0633a0221e20f45c7e10f04eab3` |
| Opening state hash | `53cad6a56f8dc759caeddf1fa22dca694867becd049a1228a1daafe64cf70746` |
| State hash after issue of `"1"` | `ebf807a8729ac1553963b60f384261f830830a60b5cf7b30f5e4c3c00b751512` |

The same file has a second officer (`conformance-pq-2`, `conformance-ed25519-2`) and a 2-of-2 desk. The desk object carries its opening state and its intent, the same way the main case does. Asset `QV-DESK`, name `Desk`, ticker `QDESK`, 18 decimals, amount `"1000000000000000000"`. Each of the four intent cases carries its state, intent, and approvals. Each rejection case carries its state, intent, approvals, and clock. A JSON number amount is `amount`. One officer on that desk is `threshold`. A bad signature beside a good one is `hybrid_signature`, not `threshold`. A substituted Ed25519 public key is `signer`. A real second key that is not on the desk is `officer`. A repeated officer whose second copy has a bad signature is `duplicate`. The `allowance` case has a balance and no allowance. The `spender` case has both an allowance and a balance, and the spender is the owner. A spent allowance of zero is omitted, so the draw after-hash does not contain `"0"`.

A second implementation, which does not import the token library, derived these keys, accepted both signatures, and rejected either alone.

## What the ledger checks today

### Preview register

The Preview profile is one circuit, `register`.

- It refuses a second call (`already registered`).
- It checks one Ed25519 signature over the registry binding.
- It stores `nameCommit`, `tickerCommit`, `decimalsPad`, `pqCommit`, and `binding`, each 32 bytes, and sets `checked`.
- `pqCommit` is SHA-256 of the ML-DSA-65 public key. The circuit does not verify an ML-DSA-65 signature.

`persistentHash` is SHA-256. The Compact 0.35.0 notes say `persistentHash<T>` is SHA-256, with the same shape as `keccak256<T>`. This sentence used to deny that. The binding below is whatever that register circuit stored. The canonical profile above does not use `persistentHash`.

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

### Interim on-chain opening

Until `mlDsa65Verify` exists, a Compact contract can check two things it can actually prove:

1. Ed25519 over the intent binding, against the public key stored at register.
2. Knowledge of a 32-byte root secret `REV`.

`REV` is exactly 32 bytes. It is a witness. It is not written to the ledger. The Ed25519 public key is stored as a `Curve25519Point` at register. A spend verifies against that stored key. The caller does not supply a different point.

Compact cannot hash a `Curve25519Point`, and it cannot convert one to `Bytes<32>`. Folding the point into `revCommit` is not expressible. Storing the point and verifying against it is the binding that makes the Ed25519 check count on chain.

```
revCommit  = persistentHash(pad(32, "qvitrn-rev-v1"), REV)
intentHash = persistentHash(pad(32, "qvitrn-token-1"), fromId, toId, amountPad, noncePad)
edPk       = the Curve25519Point stored at register
```

`registerRev` stores `revCommit` and `edPk`. `hybridSpend` requires `revCommit` to open and requires `ed25519Verify` of the fungible intent under the stored point. The same registration also has `nftSpend`, `dataSpend`, and `semiSpend`. Each uses its own domain (`qvitrn-nft-1`, `qvitrn-data-1`, `qvitrn-sft-1`), so a fungible signature does not move an NFT or a data record. The public inputs name the token or the content commitment. The same `REV` can open again. Replay is the application nonce, which this module does not store. These circuits check the preimage and Ed25519. They do not check ML-DSA-65.

The stored point is not proven equal to the Ed25519 half of the application key id. That binding stays in the application. The circuit is not FIPS 204.

The previous module, which took a caller-supplied point, compiled on Compact 0.36.1 with `proof: true`. The stored-point module type-checks on the same compiler. The measured keys below are for the previous module.

| Circuit | What it checks | Prover key |
|---|---|---|
| `registerRev` | the REV commitment | 11 MB |
| `hybridSpend` | the preimage opens, and Ed25519 verifies the intent binding | 289 MB |

The 289 MB is the Ed25519 builtin. The opening itself is small. This is a preimage check under hash resistance. It is not an ML-DSA-65 signature. The application still refuses to build the proof unless ML-DSA-65 also verifies.

The Preview `register` circuit does not contain a key. Deploy was block 353968. Register was block 354018. The state was empty for those 50 blocks. The first caller who could produce an Ed25519 signature over a binding of their choice would have set it. Nobody else did. The binding that landed is the one in the table above.

## Native `mlDsa65Verify` builtin

This is the ledger change that would make the hybrid rule a consensus rule. It is not implemented. A local prover that adds the opcode is not Preview. Preview nodes verify against the released verifier.

Compact standard library:

```
export circuit mlDsa65Verify<N>(
  message: Bytes<N>,
  signature: Bytes<3309>,
  publicKey: Bytes<1952>,
  context: Bytes<14>
): Boolean;
```

Semantics:

- Algorithm: NIST FIPS 204 ML-DSA-65, pure mode.
- `publicKey`: canonical 1952-byte encoding.
- `signature`: canonical 3309-byte encoding.
- `context`: `Bytes<14>`, the ASCII `qvitrn-token-1`. The verifier uses the FIPS 204 non-empty context construction, not the empty context. A 15-byte buffer is the wrong type.
- Returns true only if ML-DSA.Verify succeeds (hint unpacking, infinity-norm, hint weight, and challenge hash). Returns false otherwise. A contract that requires the signature uses `assert`.

Stack changes this draft asks for and does not perform:

1. A gadget in midnight-zk for SHAKE256 / Keccak-f[1600] and for arithmetic in \(\mathbb{Z}_q[X]/(X^{256}+1)\), \(q = 8380417\), in the Plonk/KZG proof system.
2. A `ml_dsa_65_verify` instruction in midnight-zkir, with a cost-model weight.
3. compactc exposes `mlDsa65Verify<N>` and lowers it to that instruction.
4. A released proof server and ledger verifier ship the keys. A private fork is not Preview.

When that builtin ships, a v2 circuit asserts it beside `ed25519Verify`. The intent format stays. The application rule stays.

No prover-key cap is promised. A target of \(k \le 16\) on a 4–8 GB host is a goal for that implementation, not a guarantee of this draft.

## Rationale

AND is the hybrid. OR would accept a signature from whichever algorithm an attacker can forge. Checking only Ed25519 would ignore the post-quantum key. Checking only ML-DSA-65 would claim a verifier Compact does not have.

The application layer keeps the FIPS 204 signature so any external verifier can check it. The ledger layer checks what Compact can check. The two layers are not the same, and this draft says so.

## Path to Active

Active as an application standard means two independent implementations pass the conformance vector, and the text still says the ledger does not verify ML-DSA-65. Active as a consensus rule requires a released proof server that implements `mlDsa65Verify`, and a contract that asserts it.

### Acceptance Criteria

- A second implementation derives the vector keys, accepts both signatures, and rejects either alone.
- The Preview contract above still shows `checked` and the published binding.
- No text in this MIP says that Preview or mainnet verifies ML-DSA-65.
- `mlDsa65Verify` is specified, not claimed as shipped.

### Implementation Plan

Applications implement the hybrid check before they change a balance. The ledger change in this draft is the builtin request. The Preview circuit already deployed is evidence of the Ed25519 register profile, not of an ML-DSA spend check.

## Backwards Compatibility Assessment

No hard fork. Existing contracts are untouched. The one-shot Preview contract cannot be registered again. Nodes do not gain a primitive until the builtin is released. Adopting the builtin later is additive.

## Security Considerations

The on-chain register is only as strong as Ed25519. An application that skips the hybrid check can move a balance with no ML-DSA-65 signature, because the ledger does not enforce that rule. The conformance vector exists so that skip is detectable. Do not treat `pqCommit` as a proof that an ML-DSA-65 signature was checked.

A local proof server that adds `mlDsa65Verify` produces proofs the released Preview verifier rejects. Shipping that server and calling the result Preview would be false.

ML-DSA-65 here is the NIST parameter set. The chain account remains classical. The context string stops a signature over this standard from verifying as a signature over another.

## Implementation

No Midnight node, ledger, or Compact standard-library change is included in this draft. The missing ledger piece is `mlDsa65Verify`, specified above. The interim opening is a contract module, not a consensus change.

## Testing

Re-run the conformance vector: derive both public keys from the published seeds, rebuild the canonical message, accept both signatures, reject a 64-byte zero Ed25519 signature, reject a 3309-byte zero ML-DSA-65 signature. Query the indexer for the contract above and require the state hex to contain the binding and the actions to include `ContractCall`. Confirm a second register against the indexed state fails with `already registered` without submitting it.

A user-side run of those checks against the Preview contract passed: 9 persona checks, the published vector accepted, either signature alone rejected, indexer state contains binding `4b4ebca828ce6ee47d440680c71f82c28f7df6892c2f19f840e41a458ec86ee7` and `pqCommit` `8c3a80af6856cb232d5386c4f57812e285a51afd5900a113628bd577aacc47f5`. The chain flag is false.

## References

- NIST FIPS 204, Module-Lattice-Based Digital Signature Standard (ML-DSA)
- RFC 8032, Edwards-Curve Digital Signature Algorithm (EdDSA)
- Preview indexer: `https://indexer.preview.midnight.network/api/v4/graphql`
- midnight-zk: https://github.com/midnightntwrk/midnight-zk
- midnight-zkir: https://github.com/midnightntwrk/midnight-zkir
- Prover-key report: https://github.com/midnightntwrk/servicedesk/issues/203

## Asset family

`qvitrn-token-1` is the fungible reference. This section adds three profiles. It does not change the fungible intent, the fungible key id, the 14-byte context, or the fungible vectors.

Each new profile has its own ML-DSA context, equal to the profile id, and its own key-id label `qvitrn/key@1/<profile>`. The fungible label stays `qvitrn/key@1`. Enforcement on all four is `application`. A receipt from these profiles says that. It does not say the chain verified ML-DSA-65.

| Profile | Operations | State that moves |
|---|---|---|
| `qvitrn-nft-1` | `mint`, `transfer`, `burn`, `approve`, `lock`, `unlock`, `metadata`, `rights` | One token id. Owner, metadata commitment, rights commitment, lock. A locked token does not transfer. |
| `qvitrn-sft-1` | `issue`, `transfer`, `burn` | Supply and balances of one token id. The intent carries `token_id` and a decimal `amount`. |
| `qvitrn-data-1` | `anchor`, `transfer`, `revoke`, `supersede`, `rights` | A record: `contentHash`, `sha-256`, `byteLength`, package id, encryption profile, locator commitment, access policy, recovery policy, rights, status. |

A data intent that carries `content` or `plaintext` is `content` and does not anchor. The encryption profile must not be `ml-dsa-65` or `ed25519`. Those names are the authorization algorithms, not a file-encryption profile.

An NFT or data mint is signed by the issuer desk. A later transfer is signed by the owner. One signature is `hybrid_signature`. A semi-fungible transfer of a token id that has no balance is `balance`, and the other token ids stay put.

[asset-family.json](./mip-xxxx-post-quantum-hybrid-token/asset-family.json) is the public run of those three cases. It is not a second fungible vector. The fungible vector in this draft still has to pass unchanged.

`qvitrn-token-pretzel-1` is Pretzel-(4,4) plus Ed25519, for fungible, NFT, semi-fungible, and data intents. Pretzel is an IACR ePrint preprint, 2026/2970, received 2026-11-21. The published implementation lists a 1,361-byte signature and a 1,742-byte public key for Pretzel-(4,4), against ML-DSA-65's 3,309 and 1,952. The repository is research code, not audited, and its build asserts `aarch64-apple-darwin`. This host cannot link `verify`. The Compact circuits `registerPretzel` and `spendPretzel` check Ed25519 and a 32-byte commitment of that public key. They do not check the lattice signature. On Compact 0.36.1 the Ed25519 prover key is 289,422,545 bytes for `registerPretzel` and 226,506,134 bytes for `spendPretzel`. Those sizes are the Ed25519 builtin. They are not a Pretzel circuit measurement. A spend with Ed25519 and no 1,361-byte Pretzel signature is refused. A spend with both lengths is still refused here, because the lattice verifier is not linked. That refusal is not a verification result. Pretzel-(4,4) uses modulus \(q = 7681\) and degree 256. One row of that relation is a Compact circuit, `pretzelRow256`. For each of 256 coefficients it checks \(a_0 z_0 + a_1 z_1 + a_2 z_2 + a_3 z_3 + \delta = r + \ell \cdot 7681\), with each ring element below 7681 and \(r < 452\). The prover key is 113,510,138 bytes. Four rows in one circuit were killed by zkir with signal 9, so that key does not exist. The row circuit does not decode a signature, run SHAKE, or prove that its inputs are the NTT of a signature. Smaller signatures are not that measurement and are not equal security. The contract is not deployed. It is not mainnet.

`qvitrn-token-proof-1` is the primary near-term target: a Compact-verified proof that a PQ signature verified, bound to the exact intent and state transition. It is not built. No proof system, proof size, or Compact verifier cost is claimed.

`qvitrn-token-rev-1` remains the interim REV opening. REV is not ML-DSA.

A key moves `created → registered → active`, and from `active` to `rotated`, `suspended`, or `revoked`. Only an active key authorizes. An AI agent receives a scoped delegation: assets, operations, amount, expiry, recipients, rate, and an emergency key. The agent cannot rewrite that policy. A signed `pq-proof` or `native-circuit` intent cannot be replayed as `application`.

Conformance is Level 1, application hybrid, for `qvitrn-token-1` and the three asset profiles. Level 3 or above is required before calling any of this chain-enforced post-quantum authorization. This draft is not Level 3.

## Copyright Waiver

All contributions submitted in this MIP are licensed under the Apache License, Version 2.0.
Submission agrees to the Midnight Foundation Contributor License Agreement, including assignment of copyright in these contributions to the Foundation.
The agreement is the Foundation's current CLA. This repository has no separate CLA file; the license of the contribution is Apache-2.0, as in `LICENSE`.
