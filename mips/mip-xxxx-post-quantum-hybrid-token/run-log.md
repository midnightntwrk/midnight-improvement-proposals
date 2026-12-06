# Run log

## 2026-12-07 proving machine

The 4 GB figure is the sandbox, not the prover. Preview proofs run on the GitHub Actions runner in BikramBiswas786/qvitrn-prove-run. prove.sh frees preinstalled SDKs and adds 10 GB of swap before it compiles. evidence/runs.json in qvitrn-mode1 lists 13 Preview runs. The indexer check on 7 December 2026 found 80 transactions, missing 0.

Compile-only job for hybrid-4s: commit 021561beeb1cbe0b5aa7e2fbf0c3618a8383da69 on qvitrn-prove-run, workflow compile-4s.yml, queued. It does not submit a transaction. Key sizes are not measured until that job finishes.

Three operational criticisms, against the runs that already landed:

- Freeze: run 47535183818 stored the next secret and a sealed backup before the proof. A failed write submits nothing. No issuer restore.
- Phone: the Mode 1 prover key is 553,678,623 bytes on proof server 9.0.2. A phone does not load it. The prover is the GitHub runner or a desktop.
- Lattice move: no automatic migration. The holder spends to a new contract. An automatic move would be an upgrade key.


## 2026-12-07 verifier-key comparison

Grade 2 address 8d15ef411a2824bb37010c69198bb32af60508b92dfc635edd182ef80faf8a0a. States deserialized with ledger-v9 ContractState. mint, register, allow and spend verifier keys are each 3225 bytes and have the same SHA-256 at deploy tx fa524a9f… block 407852, UPDATE tx 901f1432… block 407855, and the current state. The one maintenance update did not swap a verifier.


## 2026-12-07 Grade 2 history and tester path

- Indexer https://indexer.preview.midnight.network/api/v4/graphql
- Grade 2 8d15ef411a2824bb37010c69198bb32af60508b92dfc635edd182ef80faf8a0a: committee length 0, threshold 1, counter 1.
- DEPLOY tx fa524a9f20d6bab230898c5860101bd9bd6e43b9db413c4cc4ef9e57a5c0ec6e block 407852.
- UPDATE tx 901f143280ace79c57c9b60f05e70f533421f1b33d9813dc3c2e4f05cf493c50 block 407855. That is the one maintenance update.
- Current state sha256 4d353d7c9a9aec3569d2677034c232372e0168b264fb029aed1abb0ed5abc705. Different from deploy and from the update. Later calls changed the ledger. Verifier-key hashes were not extracted from the state blob.
- qvitrn-mode1 this run: 39 tests pass; keyOf matched; check-evidence found 80, missing 0.
- hybrid-4s still type-check only. No full compile, no circuit tests, no deploy.


## 2026-12-06 Option S compile

Evidence levels: model tests L1, compiler acceptance L2. No circuit execution (L3). No Preview deploy (L4).

- Compiler `compact compile +0.37.0 --skip-zk`. Compiler 0.37.0, commit 60d8bf03033698ffcad47d905f861fcfae639859, language 0.29.0, runtime 0.22.0. Proving keys were not generated.
- Account formula unchanged: accountSeed = keccak256(pad("qvitrn-account-seed4") || secret0); account = keccak256(pad("qvitrn-account4") || accountSeed). Register asserts that hash equals the public account. The key-bytes hybrid-4 file is superseded and was not edited.
- Model tests: `node --test model.test.mjs` — 15 pass, 0 fail. These do not execute the compiled circuit.
- Indexer, queried this run at https://indexer.preview.midnight.network/api/v4/graphql. Grade 2 `8d15ef411a2824bb37010c69198bb32af60508b92dfc635edd182ef80faf8a0a`: committee length 0, threshold 1, counter 1. Mode 1 `f125cd8d14d0d13f43e779508ad74a026401c123f09e7493de87a94122a8561c`: committee length 1, kind SCHNORR, threshold 1, counter 1.
- In-place verifier replacement keeping state: not documented. No throwaway upgrade was run.
- Moving a token between contracts: not documented. Migration stays a user-initiated move.
- Not done: L3 circuit tests, Preview deploy, a new proving-time measurement, an audit, the owner submitting the PR form.


Record of sources opened and results, 6 December 2026. No secret, seed or private key is in this file.

## Research

**R1. Midnight post-quantum plan.** Opened https://midnight.network/blog/the-post-quantum-clock-and-midnights-path (4 December 2026). Midnight says the shielded ledger uses hash-based structures for ownership, coin commitments and spending authorization, and that those hash mechanisms do not rely on elliptic-curve math. It names Nightstream as research software that is not yet production-ready. It names MPS-0050 (post-quantum confidentiality for shielded note encryption, accepted in November) and MPS-0051 (post-quantum authorization for unshielded spending). It says the protocol architecture supports versioned signatures and proof systems. The same post says to deploy contracts with a maintenance authority so their keys can be upgraded. No delivery date is stated.

**R2. Nightstream.** Opened https://github.com/LFDT-Nightstream/Nightstream/blob/main/README.md. The README says Nightstream is a research proving system (SuperNeo folding for CCS with HyperNova-style recursion), is not production-ready, and has not had an independent audit. Primitives named: Poseidon2 transcripts, Ajtai commitments, Akita compression (Keccak-family hashes for its own challenges). The owner's note records a reply: zk.golf has a test SHA-256 challenge; further hash challenges are paused; Nightstream is planned to be integrated into a ledger for Midnight; no timeline has been announced. The reply thread link is not in this repository. Do not write a date, a version, or the word mainnet for Nightstream.

**R3. ZK-ACE.** Opened https://arxiv.org/abs/2603.07974 (v4 HTML). The paper proves knowledge of a hash opening of a high-entropy secret, binds the proof to a registered target, a transaction digest and a replay value, and says the account identifier is a hash of the root and not a verification key, so the identifier does not change when the installed signature algorithm moves from Ed25519 to ML-DSA. That matches hybrid-3's hash-opening ownership check and differs in that hybrid-3 also checks a classical Ed25519 signature in the same transition and rotates the commitment. The identifier design is the reason hybrid-4 derives the account id from the key bytes rather than a free-form name. No claim is made beyond those sentences.

**R4. Maintenance authority.** Opened https://docs.midnight.network/guides/making-decision-on-contract-updatability and https://docs.midnight.network/guides/updatability. The default deploy is an empty committee with threshold 1, which no signature set can satisfy. A maintenance authority can insert or remove a verifier key, or replace itself, including by setting an empty committee. A reviewer reads the committee length and threshold from the indexer. Grade 2 address 8d15ef41… has committee length 0. Mode 1 f125cd8d… and Mode 2 7e676d25… have one key. A destroyed secret is not a chain fact and does not stop a quantum attacker.

**R5. Versions.** Opened https://docs.midnight.network/relnotes/compact/toolchain-0.37.0 and the Compact releases page. Toolchain 0.36.1 maps to language 0.28.0. Toolchain 0.37.0 maps to language 0.29.0. qvitrn-hybrid-3.compact declares language_version 0.28.0. qvitrn-hybrid-4.compact declares language_version 0.29.0 and has not been compiled.

**R6. Cross-contract.** Opened https://docs.midnight.network/compact/reference/writing. Compact names a cross-contract call as a path that discloses private data. A holder-signed exit that a new contract accepts is not specified as working on hybrid-3. Migration is a user-initiated move to a new contract. The on-chain claim depends on a lattice verifier that Compact 0.37.0 does not have. No upgrade key is added.

**R7. Benchmark criteria.** Opened the Quantum Alliance coverage at https://sipo.tokyo/deep-dive-20261019-fa7af449. The alliance lists Midnight Foundation among its members and a working group on post-quantum zero-knowledge evaluation. No public evaluation criteria document was found. None public yet.

## What landed on this branch

| Commit | What |
|---|---|
| 87b98ba | threat-model.md |
| 8132d6c | check-hybrid4.mjs (6 local tests) |
| 3330f0e | qvitrn-hybrid-4.compact (not compiled, not deployed) |
| 7a2b6c0 | draft institutional docs |

hybrid-3 at f125cd8d… was not edited. The three defects a reviewer can see in that file (minter preimage not pinned, one-key maintenance authority, first-come names) remain on the indexed contract. They are addressed only in hybrid-4, which has no Preview transaction.

## Not done

- No independent audit.
- No bug bounty is open.
- No hybrid-4 compile, deploy, or Preview spend.
- No new proving-time measurement. The existing Mode 1 figure is 553,678,623 bytes on proof server 9.0.2.
- Nightstream reply thread link not recorded, because it is not in this repository.
