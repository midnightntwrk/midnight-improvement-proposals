# Institutional grade

This file says what a bank, a research lab, a public issuer, or another developer may rely on. It does not say the Preview contract is that system.

Mode 1 on `f125cd8d…` is a chain-enforced ownership lock for four asset classes. It is not a core banking system, not a settlement rail, not a private-payments product, and not a high-throughput network. Balances, owners, and data commitments are contract state. The indexer can read them. An auditor can recompute them. A user who wanted a shielded balance does not get one from this profile.

## Three grades

Grade 1 is what Preview has indexed. Grade 2 is the next circuit. Grade 3 is a production deploy. Calling Grade 1 by a higher name is how this standard gets rejected in diligence.

### Grade 1 — chain-enforced ownership

Already true of `f125cd8d14d0d13f43e779508ad74a026401c123f09e7493de87a94122a8561c`. Job [47347481270](https://github.com/BikramBiswas786/qvitrn-prove-run/actions/runs/47347481270). Rows are in [claim-audit-hybrid3.md](./claim-audit-hybrid3.md).

A state change is accepted only when the same transition opens the Keccak-256 preimage and verifies Ed25519 over the thirteen-block intent. The secret is not written. The commitment rotates. An empty next key and a reused next key are refused. `keyOf` binds this contract and this account. The constructor pins the only minter. The maintenance authority was replaced before `issue`, and that secret is not stored, so nobody can swap the spend verifier. There is no `approve` and no `draw`.

The negative list in [vectors-hybrid3.json](./vectors-hybrid3.json) is the developer contract: empty next key, reused key, bad preimage, flipped Ed25519 bit, wrong chain, wrong contract, nonce replay, non-minter issue, wrong minter key, commitment from another contract.

Who Grade 1 is for: a lab reproducing the indexer rows, and a wallet implementing one spend rule. Who it is not for: a treasury, a bond, a public register of record, or a retail wallet on a phone. The Keccak spend prover key is about 529 MB. The full Grade 1 job took 1 hour 40 minutes for twelve contract actions on one proof server. That is not a loaded market.

`b458df18…` is also Grade 1 for a single fungible issue, and then the next preimage was not kept, so the minter is frozen. That freeze is permanent. It is the custody failure mode, not a recovery feature.

`19c218c8…`, hybrid-1, and hybrid-2 are not Grade 1. Do not cite them in a diligence pack.

### Grade 2 — institutional circuit

Source is [qvitrn-grade2.compact](./qvitrn-grade2.compact). Compact 0.36.1 accepts it (`compactc 0.36.1 --skip-zk`, language 0.28.0). Proving keys are not built. There is no Preview address. It is not indexed. It is not a mode of Mode 1, and Mode 1 state does not migrate. Calling this institutional before the rows below are indexed is still false.

The worked `keyOf` for the dummy inputs in [vectors-grade2.json](./vectors-grade2.json) is `56474fba91eefcde37679de10cdc0213ea9f56627739412504792b3569f0a590`. It uses domain `qvitrn-g2-key`. The Mode 1 value `c734ab74…` does not open it.

A profile may be called institutional only after Preview has indexed all of the following, in one contract, with the same hash lock as Mode 1:

1. **Threshold mint.** `issue`, `nft-mint`, and `sft-mint` succeed only when at least `threshold` distinct officers each open their own hash commitment in that transition. One officer does not mint. Publishing an Ed25519 point is not enough. This replaces the single minter. The #461 desk does not count: Compact does not verify ML-DSA-65, and Mode 1 stores no officer set.
2. **Supply cap.** The constructor stores the cap. `issue` and `sft-mint` refuse a quantity that would pass it. Unlimited mint is not an institutional token.
3. **Allowlist.** A transfer or a move refuses a recipient that is not in the current allowlist commitment. The allowlist changes only when a compliance officer opens a hash commitment. A classical Schnorr key must not be able to edit it, and must not be able to replace the verifier. KYC stays off the ledger. The chain checks membership, not a person's name.
4. **No delegate without a preimage.** If a spender is added, that spender opens a hash commitment in the same transition. An allowance that is only an address is rejected by this standard.
5. **No recovery backdoor.** A lost next preimage freezes that account. Grade 2 does not add an admin who can move it. Custody of the next secret is an operational control, done before the transaction is broadcast, by splitting that secret across two officers. The chain cannot undo a loss.
6. **Its own vectors and its own Preview address.** Domain strings differ from `qvitrn-hybrid-3`. Existing Mode 1 state does not migrate.

Until those six are indexed, the sentence "institutional grade" is false.

### Grade 3 — production

Grade 2, on a Midnight network that the issuer's counsel has accepted in writing, at a new address, with the authority destroyed before the first mint, a chain word that is not `midnight-preview`, and a second implementation that recomputes `keyOf` and reads the indexer. Two further sentences have to stay true or the deploy is not this standard:

- The spend proof is still an elliptic-curve zk-SNARK until Midnight replaces the prover. Deploying Grade 2 to mainnet does not change that.
- The Keccak-256 preimage does not need a rewrite when the prover changes. The stored Ed25519 point does not become post-quantum. A change of `keyOf` is a new profile.

## What each audience does now

| Audience | Use Grade 1 for | Do not use it for |
|---|---|---|
| Research lab | Recompute `keyOf`, rebuild the thirteen-block intent, read the twelve indexer rows on `f125cd8d…`. The worked `keyOf` in the vector file is `c734ab741ad984e219cdc421591e4ac82c10d9f1133167a6c0ff99c56ca139f1`. | A claim that the lab verified ML-DSA-65 or a post-quantum proof. |
| Community developer | Implement Mode 1 only. Refuse the ten negative cases. Ship one profile. | Mode 2 as the canonical rule. It is indexed at `7e676d25…` and is optional. A wallet may implement it, but a wallet that implements only Mode 1 is conforming. |
| Bank or public issuer | Diligence on the ownership lock: harvest of a signing key does not open the commitment; a forged Ed25519 signature does not either; the verifier key cannot be swapped on `f125cd8d…`. | Client assets, RWA cap tables, or a government register. Those need Grade 2. |
| Proving desk | One 8 GB machine, one worker, the measured job above. Publish seconds, peak RSS, and proof bytes for each new circuit. | A phone, a 4 GB box, or a promise of market-wide throughput. |

## Load

High load is a measured proving desk, not a slogan. One proof server with one worker produced the Grade 1 evidence in 1 hour 40 minutes, twelve actions, including dust waits. Plan on several minutes and hundreds of megabytes of prover key per state change. Parallelism is more proof servers, each with its own job, not a smaller claim about the circuit. Mode 2 was measured. Its spend key is 553 MB, larger than Mode 1. It is not the lighter path.

## Words that fail diligence

Do not write these:

- "100% post-quantum" or "the proof is post-quantum."
- "Bank-grade", "institutional", or "public-sector ready" about `f125cd8d…`.
- "High throughput" or "phone wallet."
- "The #461 desk is enforced."
- "Mode 2 is canonical, lighter, or a phone path." It is indexed at `7e676d25…`. The spend key is 553 MB.
- "A lost key can be recovered by the issuer."

The sentence that survives is: ownership is a one-time Keccak-256 preimage, checked in the same Compact transition as Ed25519, and the verifier cannot be replaced after the authority is destroyed.
