# Institutional grade

This file says what a bank, a research lab, a public issuer, or another developer may rely on. It does not say the Preview contract is a production system.

Mode 1 on `f125cd8d…` is a chain-enforced ownership lock for four asset classes. It is not a core banking system, not a settlement rail, not a private-payments product, and not a high-throughput network. Balances, owners, and data commitments are contract state. The indexer can read them. An auditor can recompute them. A user who wanted a shielded balance does not get one from this profile.

## Three grades

Grade 1 and Grade 2 are indexed on Midnight Preview. Grade 3 is a production deploy. Calling either Preview address a public launch is how this standard gets rejected in diligence.

### Grade 1 — chain-enforced ownership

Already true of `f125cd8d14d0d13f43e779508ad74a026401c123f09e7493de87a94122a8561c`. Job [47347481270](https://github.com/BikramBiswas786/qvitrn-prove-run/actions/runs/47347481270). Rows are in [claim-audit-hybrid3.md](./claim-audit-hybrid3.md).

A state change is accepted only when the same transition opens the Keccak-256 preimage and verifies Ed25519 over the thirteen-block intent. The secret is not written. The commitment rotates. An empty next key and a reused next key are refused. `keyOf` binds this contract and this account. The constructor pins the only minter. The maintenance authority was replaced before `issue`. There is no `approve` and no `draw`.

The negative list in [vectors-hybrid3.json](./vectors-hybrid3.json) is the developer contract: empty next key, reused key, bad preimage, flipped Ed25519 bit, wrong chain, wrong contract, nonce replay, non-minter issue, wrong minter key, commitment from another contract.

Who Grade 1 is for: a lab reproducing the indexer rows, and a wallet implementing one spend rule. Who it is not for: a treasury, a bond, a public register of record, or a retail wallet on a phone. The measured Keccak spend key is 553,678,623 bytes, which `ls -h` prints as 529M. The full Grade 1 job took 1 hour 40 minutes for twelve contract actions on one proof server. That is not a loaded market.

`b458df18…` is also Grade 1 for a single fungible issue, and then the next preimage was not kept, so the minter is frozen. That freeze is permanent. It is the custody failure mode, not a recovery feature.

`19c218c8…`, hybrid-1, and hybrid-2 are not Grade 1. Do not cite them in a diligence pack. `17e5377d…` still has a 1-of-1 maintenance key. Do not cite it as the locked profile.

### Grade 2 — institutional circuit, indexed on Preview

Address `8d15ef411a2824bb37010c69198bb32af60508b92dfc635edd182ef80faf8a0a`. Compact 0.37.0. Job [47509190751](https://github.com/BikramBiswas786/qvitrn-prove-run/actions/runs/47509190751). Source is [qvitrn-grade2.compact](./qvitrn-grade2.compact). Evidence is [grade2-037.md](./grade2-037.md).

The indexer shows threshold 1, counter 1, and a committee of length 0. No key can replace the verifier. That is a chain fact, not a claim that a secret was thrown away. Names in state: `account-a`, `account-b`, `compliance`, `account-user`. Compliance is not an officer. Cap 100. Issued 1. The holder transferred 1.

| Step | Transaction |
|---|---|
| Deploy | `0099d25d516d07e1222dc8235296470075c759173f5a2df91c1c537ee3f26a3f9c` |
| Register officer A | `0011bb51d47f52b0ac818c80802fb479f239311eed9cb6d35b938a470876b4e4b9` |
| Register officer B | `001a9b633da7b4a318d1b1a6fe43155094e7c98b78a08729d8e47f10d6028c48b9` |
| Register compliance | `00d77224bbbb4e80c3e781063683594f45a5fcf5835d1ab7e51cfe3fd3710aa1b4` |
| Register account-user | `001b3210f9c2836bdc4fda7f374d53ca196144fb75646368033396662640e614bd` |
| Allow account-user | `00c037dee175d0c6c87cc991d6c700e32334d4b432d737851d8d3b97d497c7ce0a` |
| Two-officer mint of 1 | `00921edf0f81709ee6620aa88c446f46508760840641f131ed053618f1855a8e90` |
| Holder transfer of 1 | `00525e4572d62979f9b17710063d8f64a272d2aad7b264cc6edfb07e108b897cc9` |

It is not a mode of Mode 1. Mode 1 state does not migrate. Domain `qvitrn-g2-key`. The Mode 1 value `c734ab74…` does not open it. The worked `keyOf` in [vectors-grade2.json](./vectors-grade2.json) is `56474fba91eefcde37679de10cdc0213ea9f56627739412504792b3569f0a590`.

What Preview has indexed:

1. **Threshold mint.** Two officers each open a hash commitment in the same mint. Both preimages and both next secrets are witnesses of that one proof. The machine that builds it holds both. One officer does not mint.
2. **Supply cap.** The constructor stores the cap. Issued is 1 of 100.
3. **Allowlist.** Compliance changes the list. Compliance is not an officer. A transfer to an account that is not allowed is refused.
4. **No delegate.** There is no allowance that is only an address.
5. **No recovery.** A lost next preimage freezes that account. There is no admin who can move it.
6. **Its own address.** `8d15ef41…`. Not `f125cd8d…`.

Indexed is not launched. A bank does not move client assets on Preview. The Compact proof is still an elliptic-curve zk-SNARK. No second developer has shipped a wallet against this address.

### Grade 3 — production

Grade 2, on a Midnight network that the issuer's counsel has accepted in writing, at a new address, with the empty committee in place before the first mint, a chain word that is not `midnight-preview`, and a second implementation that recomputes `keyOf` and reads the indexer. Two further sentences have to stay true or the deploy is not this standard:

- The spend proof is still an elliptic-curve zk-SNARK until Midnight replaces the prover. Deploying Grade 2 to mainnet does not change that.
- The Keccak-256 preimage does not need a rewrite when the prover changes. The stored Ed25519 point does not become post-quantum. A change of `keyOf` is a new profile.

## What each audience does now

| Audience | Use now | Do not use it for |
|---|---|---|
| Research lab | Recompute `keyOf`, rebuild the thirteen-block intent, read the indexer rows on `f125cd8d…` and `8d15ef41…`. The Mode 1 worked value is `c734ab741ad984e219cdc421591e4ac82c10d9f1133167a6c0ff99c56ca139f1`. | A claim that the lab verified ML-DSA-65 or a post-quantum proof. |
| Community developer | Implement Mode 1, or Grade 2 at `8d15ef41…`. Refuse the negative cases. Ship one profile. | The hash-only measurement contract. A wallet that implements only Mode 1 is conforming. Mode 2 at `7e676d25…` is optional and is not lighter. |
| Bank or public issuer | Read Grade 2: two officers, a cap, a separate compliance account, and a committee of length 0. | Client assets. Preview is not a production ledger. |
| Proving desk | One machine with about 16 GB. Publish seconds, peak RSS, and proof bytes. | A phone, a 4 GB box, or a promise of market-wide throughput. |

## Load

High load is a measured proving desk, not a slogan. One proof server with one worker produced the Grade 1 evidence in 1 hour 40 minutes, twelve actions, including dust waits. Plan on several minutes and hundreds of megabytes of prover key per state change. Parallelism is more proof servers, each with its own job, not a smaller claim about the circuit. Mode 2's job printed 553M for the spend key. Mode 1's measured file is 553,678,623 bytes and prints as 529M. Mode 2 is the larger print. It is not the lighter path.

## Words that fail diligence

Do not write these:

- "100% post-quantum" or "the proof is post-quantum."
- "Bank-grade", "public launch", or "developers have adopted this" about either Preview address.
- "High throughput" or "phone wallet."
- "The #461 desk is enforced."
- "Mode 2 is canonical, lighter, or a phone path." It is indexed at `7e676d25…`. The spend key is 553 MB.
- "A lost key can be recovered by the issuer."
- "Grade 2 has no Preview address." It does: `8d15ef41…`.

The sentence that survives is: ownership is a one-time Keccak-256 preimage, checked in the same Compact transition as Ed25519, and on Grade 2 no key can replace the verifier.
