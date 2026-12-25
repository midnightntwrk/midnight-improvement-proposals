# Paste into MIP #462

PR: https://github.com/midnightntwrk/midnight-improvement-proposals/pull/462
Specification head: `ad47fd5`
Code: `BikramBiswas786/qvitrn-mode1`, branch `standard-mip`, commit `f03d3ad`

One MIP holds this catalog. Do not open a MIP per profile. Do not delete a row to make a default.

---

## What this update is

Q-VITRN is a hybrid asset and token standard. The durable account identity is a Keccak-256 commitment. The compatibility gate is classical Ed25519. A spend opens the preimage and checks the signature. The secret is a witness and is not written.

The Compact proof is an elliptic-curve zk-SNARK. Compact 0.37.0 (language 0.29.0) checks Ed25519. It has no `mlDsa65Verify` and no lattice verifier. This draft does not check ML-DSA-65 and does not specify Pretzel. A spend is not post-quantum end to end. The post-quantum piece is the account name the ledger already checks. Shor recovers discrete-log keys. It does not invert Keccak-256.

When a later host verifier ships, a 2-of-3 committee on a governed profile replaces the verifier key while holder balances stay intact. Hybrid-7 `96da9258…` is the proved case of that seat. The standard address does not yet have its own replace or rollback.

Mode 2 is a REV option, not a hybrid. Grade 2 is a two-officer freeze, not a hybrid. There is no Grade 1, Grade 3, or Grade 4.

The default a new Keccak hybrid compiles is `contracts/qvitrn-standard.compact`. It is Hybrid-7's circuits (rotation, envelope, holder exit) plus the hybrid-9 deploy gate (2-of-3 before any coin), on domain `qvitrn-standard-key`. A key7 secret does not open it. A key9 secret does not open it. A Mode 2 secret does not open it.

Withdrawn #461 named ML-DSA-65 as a balance rule. It is not this specification.

Status below is what the Midnight Preview indexer shows, plus the Preprod suite in `evidence/preprod-suite.json` (run `49734027026`). It is not mainnet and not acceptance of this proposal.

## How the names relate

Keccak and REV are two hashes, not two grades. Mode 2 is not a Keccak profile.

**Records. No unique feature a builder starts on.**

- hybrid-1 is an archived test note. Early hash lock. Not in the evidence index.
- hybrid-2 is a legacy test note. Preview `926856bd…`. One key. Account `a` reused hybrid-1's commitment.
- hybrid-4 is experimental. Not compiled. Not deployed. `hybrid4:deploy-gate` exits 2. The ideas in its header (minter lock fixed before the address, derived account) are already in later files.
- hybrid-4s is a legacy measurement. Account id from `secret0`. Keccak account seed. Scheme word `ed25519`. One-key committee. Preview `ca9d320d…`. Register and issue only. Hybrid-7 and the standard already use that formula.
- hybrid-5 is legacy. Empty committee. Preview `8b6b569d…`. The Preprod address still has the self-move bug. The next source refuses `sftMove` to the same account. That refusal is already in later sources. The address is a record of the bug.

**Selectable. A job the standard does not do.**

- Mode 1 is hybrid-3. Compatibility baseline. Keccak-256 domain `qvitrn-hybrid-key3` plus Ed25519. Free-form account names. Fungible, NFT, SFT, and data. One-key committee. Preview `f125cd8d…`. Use only if a wallet already speaks that `keyOf`.
- Mode 2 is rev-3. REV-shaped. Compact `persistentHash`, domain `qvitrn-rev-key3`. A Keccak secret does not open it. One-key committee. Preview `7e676d25…`. Not a hybrid. Not an upgrade of Mode 1.
- Grade 2 is the only grade. Two officers each open a Keccak preimage, domains `qvitrn-g2-*`. Fungible with a supply cap. Preview `8d15ef41…`. Not dual control. Not an institution. Not a 2-of-3.
- hybrid-6 is the locked empty committee. Fungible, NFT, SFT, and data. Rotation on spend. Preview `58cd0ce8…`. Register and issue 25 indexed. No spend submitted. Cannot take a later verifier. Use only if the rules must never change.
- Hybrid-7 is verifier agility and an asset envelope on one contract. Preview rehearsal `96da9258…` (run 48614647270): register, issue, transfer, nft-mint, sft-mint, data-set, then replace and rollback. Application hash stayed `7b127b61…`. Balances stayed. One-key refused (node 136). Empty refused (node 134). Preprod `4118b4ae…`. Cite it. Do not redeploy it to get the standard.
- hybrid-7b is the other Hybrid-7 circuit. Same interface, same ledger layout, one extra witness constraint in `register`, `spend`, and `exit`. The verifier the committee inserted, then rolled back. Not its own address.
- hybrid-9 is a later profile. Domain `qvitrn-hybrid-key9`. A Hybrid-7 commitment does not spend it. Rotation on spend. 2-of-3 before any issue. First address `9b7d97f6…`. The 24 December envelope is `08bd95c4…`.
- hybrid-10 is hash-only. Spend opens a Keccak-256 commitment and rotates it. No `ed25519Verify` in the circuit. Account id is `qvitrn-account10`. Preview `0bece586…`. Issue block 656852, transfer 656881, minter 15, holder 10. Not a hybrid. Selectable for a spend that does not depend on Ed25519. The standard always checks Ed25519.
- token-1 is one fungible family. Profile id and version bound in the constructor. `maxSupply`, `issued`, `burned`, `authorizeMigration`. Preprod `b1a55cdb…` has issue and burn indexed. The standard has no supply cap and no burn. Selectable when the product is one capped, burnable token and does not want NFT, lot, and record in the same contract.
- nft-1 is one collection. Token identity is `keccak(collection, token id)`, so two collections can both mint token 1. Collection max, minted count, schema fixed at create. Preprod `eafe1b44…` has `createCollection` indexed. The standard has `nft-mint`. It does not have that collection model.
- sft-et-1 is lots and expressed-term records. Lots keyed by account, collection, and token. Schema, lifecycle, `mintLot`, `transferLot`, `closeLot`. Preprod `2956a31a…` has `mintLot` indexed. The standard has `sft-mint`. It does not have the lot book or `closeLot`.

**The default for a new Keccak hybrid.**

- qvitrn-standard is `contracts/qvitrn-standard.compact` and `qvitrn-standard-b.compact`. Hybrid-7 circuits plus the hybrid-9 deploy gate, on domain `qvitrn-standard-key`. Preview `0622b930…`: deploy and 2-of-3 handoff at block 695726; register-minter 695855, issue 696080, transfer 696237, exit 696373, nft-mint 696506, sft-mint 696638, data-set 696763. Evidence `evidence/standard-preview.json`. No verifier replace or rollback is indexed on this address. Hybrid-7 `96da9258…` remains that record. Run [51791309280](https://github.com/BikramBiswas786/qvitrn-mode1/actions/runs/51791309280).

## Profiles stay separate

One profile owns one contract, one evidence set, and one claim. A result on one profile does not make another profile ready. Historical sources are not edited to add a later feature. A secret from one domain does not spend on another.

| Profile | Where it stands | What it is not |
|---|---|---|
| Mode 1 / hybrid-3 | Preview `f125cd8d…`. Keccak `qvitrn-hybrid-key3` plus Ed25519. One-key. | Not ML-DSA. Not post-quantum end to end. |
| Mode 2 / rev-3 | Preview `7e676d25…`. Compact `persistentHash` (`qvitrn-rev-key3`). | Not Keccak. Not a hybrid. Not a Mode 1 upgrade. |
| Grade 2 | Preview `8d15ef41…`. Two officer preimages. Supply cap. | Not dual control. Not a 2-of-3. |
| hybrid-4 | Not compiled. Gate exits 2. | Not a product. |
| hybrid-4s | Preview `ca9d320d…`. Register and issue only. One key. | The formula is already in Hybrid-7 and the standard. |
| hybrid-5 | Preview `8b6b569d…`. Empty committee. | Record of the self-move bug. The fix is already in later sources. |
| hybrid-6 | Preview `58cd0ce8…`. Empty committee. Register and issue 25. | Cannot be re-keyed. |
| Hybrid-7 | Envelope plus proved swap. Preview `96da9258…` (run 48614647270). Preprod `4118b4ae…`. | Not an edit of hybrid-6. Not the standard. |
| hybrid-7b | Variant verifier on the Hybrid-7 address. | Not its own deployment. |
| hybrid-9 | Rotation, 2-of-3 before issue. `9b7d97f6…` and envelope `08bd95c4…`. | Not an edit of Hybrid-7. |
| hybrid-10 | Hash-only rotation. Preview `0bece586…`. | Not a hybrid. Selectable when the spend must not check Ed25519. |
| token-1 | One fungible family. Cap, burn, migration flag. Preprod `b1a55cdb…`. | Not the envelope. Selectable for one capped token. |
| nft-1 | One collection. Token id scoped to the collection. Preprod `eafe1b44…`. | Not the envelope. Selectable for that collection model. |
| sft-et-1 | Lots and expressed-term records. `closeLot`. Preprod `2956a31a…`. | Not the envelope. Selectable for the lot book. |
| qvitrn-standard | Default compile target. Preview `0622b930…`. Envelope and exit indexed. 2-of-3 before the first coin. | Not a proved swap. Hybrid-7 remains that record. |

Published Mode 1 `keyOf` is `c734ab741ad984e219cdc421591e4ac82c10d9f1133167a6c0ff99c56ca139f1`. A different contract, account, or domain does not produce it. Published Mode 2 SHA-256 vector is `8d050c138f0a1efbbcbdb993ad82ac343eafb95379bf095fa8d5b8f44b764f6b`.

## Hybrid-7 and hybrid-7b

These are two circuits of one profile. They are not two standards.

| | hybrid-7 | hybrid-7b |
|---|---|---|
| Source | `contracts/qvitrn-hybrid-7.compact` | `contracts/qvitrn-hybrid-7b.compact` |
| What it is | The circuit the rehearsal deployed, and the circuit it rolled back to | The variant verifier the 2-of-3 inserted |
| Interface | register, spend, exit, and the asset calls | Same arguments. Same ledger layout |
| Difference | Baseline verifier | One extra witness constraint in `register`, `spend`, and `exit` |
| Address | The live contract `96da9258…` | Not its own deployment |

## Hybrid-7 rehearsal (envelope, then the swap)

Evidence `evidence/rehearsal.json`. Run [48614647270](https://github.com/biswasbikram016/qvitrn-prove-run/actions/runs/48614647270). Contract `96da92585feb8370201cb3b7a7c62e5d325aaeda01f9376d0eff953cf6c8059a`. Deploy `00622761…`, block 484487. Application hash stayed `7b127b61390e6006f2980588f2af04678172b04c473967f894d988b634eae114`. Compact 0.37.0. Proof server `midnightntwrk/proof-server:9.0.2`.

The envelope ran first, on hybrid-7, before any verifier change.

| Step | What indexed | Transaction |
|---|---|---|
| register minter | pass | `002eb5b9…` |
| register holder | pass | `00cecb08…` |
| issue | balance 100 | `0021faa0…` |
| transfer | balance 90 | `00e2905a…` |
| nft-mint | balance stayed 90 | `0006c1b2…` |
| sft-mint | balance stayed 90 | `000057bf…` |
| data-set | balance stayed 90 | `002925b8…` |
| transfer on the new artifacts (after replace) | balance 89 | `0083f62f…` |
| transfer after rollback | balance 88 | `0092703c…` |

Then the agility steps, same contract:

| Step | Result |
|---|---|
| one-key committee | refused by the node, custom error 136 |
| replace | tx `00aa4a28…`. Client followed to hybrid-7b |
| verify after | application hash unchanged |
| rollback | tx `00544789…`. Client followed back to hybrid-7. State after the replace was still there |
| authority rotation | tx `00da1ac1…`. Length 3, threshold 2, counter 4 |
| empty committee | contrast address `ac1a5846…` refused, custom error 134 |

Holder balances moved only when a spend was accepted. They did not reset when the verifier changed.

## 24 December and 25 December

These are new contracts. They do not edit `96da9258…`, `0e088405…`, hybrid-6, token-1, nft-1, or sft-et-1.

**Old-circuit refusal.** Contract `f29d194b…`. Deploy block 681177. Ed25519 pay of 5 at block 681214. Keccak pay verifier inserted at block 681240. Balance stayed 5. The saved old circuit was refused by the node: custom error 115. Run [51592364150](https://github.com/BikramBiswas786/qvitrn-mode1/actions/runs/51592364150). Evidence `evidence/old-circuit-node-refusal.json`.

**64-bit hash approval.** Contract `d8d2ab53…`. Deploy block 680947. Approve block 681008. Wrong signature, tamper, and key reuse refused before a proof. Replay refused by the node as custom error 244. Prover 704,690,870 bytes. Run [51588033274](https://github.com/BikramBiswas786/qvitrn-mode1/actions/runs/51588033274). The 32-bit sibling is `039fc60d…` (deploy 671460, approve 671830). Slot 17 fails `bit17` and slot 31 fails `bit31`. This is a contract-level gate. It is not the committee and it does not authorize `VerifierKeyInsert`.

**hybrid-9 envelope.** Contract `08bd95c4…`. Deploy block 682694. register-minter 682767, issue 682844, nft-mint 682924, sft-mint 683023, data-set 683114. Run [51617196388](https://github.com/BikramBiswas786/qvitrn-mode1/actions/runs/51617196388).

**qvitrn-standard.** Contract `0622b930…`. Deploy and 2-of-3 at block 695726. register-minter 695855, issue 696080, transfer 696237, exit 696373, nft-mint 696506, sft-mint 696638, data-set 696763. Run [51791309280](https://github.com/BikramBiswas786/qvitrn-mode1/actions/runs/51791309280). Evidence `evidence/standard-preview.json`. No verifier replace or rollback on this address.

**exit-1 admit.** Indexed at block 668194, tx `00f91df1…`, receipt `26ffbbf2…`. Stores the receipt id. Writes no balance.

## Hash check cost (keygen only)

The compiler did not print `k`. The size step is consistent with k 19, then 20, then 21. These are measurements of putting a hash check inside a Compact circuit. They are not a request to replace the committee with a 64-bit gate. The ledger rule for `VerifierKeyInsert` is still Schnorr.

| Bits | Run | Prover | Peak RSS | Wall | Swaps |
|---|---|---|---|---|---|
| 128 | [51402977272](https://github.com/BikramBiswas786/qvitrn-mode1/actions/runs/51402977272) | 1,409,379,031 bytes (1.31 GiB) | 9,944,048 kB (9.48 GiB) | 22:12 | 0 |
| 256 | [51553406737](https://github.com/BikramBiswas786/qvitrn-mode1/actions/runs/51553406737) | 2,818,756,165 bytes (2.63 GiB) | 15,483,924 kB (14.76 GiB) | 42:33 | 0 |

Proving at these sizes is unmeasured.

## What to use

| If the product needs | Use | Do not use |
|---|---|---|
| A new Keccak hybrid with rotation, envelope, exit, and a 2-of-3 before the first coin | `qvitrn-standard` (`0622b930…` is the Preview record) | Hybrid-7 or hybrid-9 as if they were the standard |
| Cite a proved verifier swap | Hybrid-7 `96da9258…` | A claim that the standard address has one |
| The wallet baseline already integrated | Mode 1 `f125cd8d…` | hybrid-9 as an edit of Mode 1 |
| REV / Compact `persistentHash` | Mode 2 `7e676d25…` | A Keccak secret |
| Rules that must never change | hybrid-6 `58cd0ce8…` | A story that this address can take a later lattice verifier |
| A spend that does not check Ed25519 | hybrid-10 `0bece586…` | A cover for hybrid coins |
| One capped, burnable fungible | token-1 | Hybrid-7 evidence cited as token-1 evidence |
| One collection, token id scoped to the collection | nft-1 | sft-et-1 |
| Lots and expressed-term records, with `closeLot` | sft-et-1 | A claim that an SFT close is an ET retire |
| Two-officer freeze | Grade 2 `8d15ef41…` | A claim that two keys are an institution |
| History only | hybrid-1, hybrid-2, hybrid-4, hybrid-4s, hybrid-5 | A new deployment |

There is no single best row. The best row is the constraint. A builder who already deployed the 10 December Hybrid-7 contract does not migrate to the standard to become post-quantum. That contract already has the envelope and the hatch. The standard is what a new project compiles.

## The concepts

**The account.** The durable name of a holder is Keccak-256 of a profile domain and a secret. The secret is a witness. It is not written. Shor recovers discrete-log keys. It does not invert Keccak-256. That commitment is the post-quantum component, and the chain checks the preimage on spend.

**The gate.** Ed25519 is what Compact 0.37.0 can verify in-circuit today. On a hybrid spend it binds the intent. It is the compatibility check, not the account name. hybrid-10 omits it on purpose.

**Rotation.** A rotating profile opens the current commitment and stores a different next one. An empty next key, or a next key equal to the current commitment, is refused. hybrid-6, hybrid-9, hybrid-10, and the standard do this on their own addresses. token-1 does not. `nextSecret` on token-1 is unused.

**The envelope.** One contract can carry more than a balance. On Hybrid-7 the rehearsal issued, transferred, minted an NFT, minted a semi-fungible lot, and set a data record before it touched the verifier. The standard did the same calls plus exit, under a 2-of-3 that was seated before the first coin. The families do not share a domain.

**The hatch.** `VerifierKeyInsert` on today's ledger is authorized by classical Schnorr. This standard does not pretend otherwise. It sets three seats at threshold two before issuance, on the profiles that claim a hatch. Two seats can later install the verifier Midnight ships. Holders are not reissued. Balances are not burned. Hybrid-7 proved that on `96da9258…`. hybrid-6's empty committee is the explicit refusal of this seat. The standard address has the seat. It has not yet exercised a replace or a rollback.

**The single-family contracts.** token-1, nft-1, and sft-et-1 stay because each has a model the envelope does not: a supply cap and a burn, a collection-scoped token id, a lot book with `closeLot`. A builder who needs one of those models and does not need the other three families picks the single-family contract.

## After a lattice upgrade

A free upgrade of the chain can replace the proof system or teach the ledger a lattice maintenance signature. It does not, by itself, install a 2-of-3, rotate a hash, or keep a million holder records attached to the same accounts.

What survives on a Q-VITRN contract that already has the hatch:

- The account id. It is the Keccak commitment, not the Ed25519 key. The lattice check replaces the gate. It does not rename the holder.
- The assets. Fungible balances, NFT owners, semi-fungible lots, and expressed-term records stay on the contract. The Hybrid-7 rehearsal already showed a verifier change that did not reset them.
- The committee seat. Two of three insert the new verifier key. The call interface does not have to change for the holders.
- The receipt format. A receipt bound to profile, chain, and contract still names the same object after the checker changes.

What does not survive unchanged:

- A spend that still requires Ed25519, on the day that check is no longer the one Compact verifies. That day is a verifier insert on a contract that was built to take one, or a new profile. It is not an edit of hybrid-6, and it is not an edit of a one-key Mode 1 address.
- An empty committee. hybrid-6 stays locked. That was the choice.
- A hash-approval gate of 32 or 64 bits. Those rows are capacity tests. They are not the lattice standard, and they do not authorize `VerifierKeyInsert`.

## User onboarding

A new tester does not deploy anything and does not send a transaction. Midnight Preview only. Do not paste a seed, a preimage, or a passphrase into an issue, a chat, or a log.

```sh
git clone https://github.com/BikramBiswas786/qvitrn-mode1.git && cd qvitrn-mode1
git checkout standard-mip
npm install
npm test
node --experimental-strip-types --test scripts/standard-source.test.mjs
npm run compile:standard
npm run standard:deploy-gate
```

Exit code 2 with no committee file is the pass. A file `{ "length": 3, "threshold": 2 }` exits 0. Deploy a new address. Seat the three seats before `register`.

`npm test` sends nothing. `npm run standard:deploy-gate` sends nothing. The full path is `docs/STANDARD-ONBOARDING.md`.

Not an audit. Not mainnet. Not an accepted MIP until the editors say so.
