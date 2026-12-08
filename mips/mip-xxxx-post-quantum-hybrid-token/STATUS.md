# Status

Draft. 6 December 2026.

Stage: A. A developer can clone the review repo, run the local tests, and check the indexed Preview transactions. Not stage B. The recovery drill is specified and tested locally. It has not been run as a CI job against a chain. Not stage C. No institutional pilot, no multi-approval profile, no audit started. Not stage D.

## Known limits

- The Compact proof is an elliptic-curve zk-SNARK. End-to-end soundness inherits that.
- The stored Ed25519 point is classical.
- Mode 1 f125cd8d… and Mode 2 7e676d25… have a one-key maintenance committee. The source cannot prevent a verifier swap. Grade 2 8d15ef41… has an empty committee.
- hybrid-3 does not pin the minter's first preimage and its register is first-come. It was not edited.
- qvitrn-hybrid-4.compact derives the account id from caller-supplied key bytes. That design is superseded.
- qvitrn-hybrid-4s.compact is Option S. Compiler 0.37.0 accepted it with --skip-zk (language 0.29.0). Proving keys were not generated. It is not deployed.
- No issuer restore. A lost next secret on hybrid-3 freezes the account.
- No phone proof. The Mode 1 key is 553,678,623 bytes.
- No independent audit.
- Nightstream is research software. No timeline has been announced.

## 2026-12-06

`qvitrn-hybrid-4.compact` (account id from caller-supplied key bytes) is superseded. `qvitrn-hybrid-4s.compact` is Option S. Compiler 0.37.0 accepted it with `--skip-zk` (language 0.29.0). It is not deployed. hybrid-3 was not edited.

## 2026-12-07 evidence labels

- The 15 tests in model.test.mjs are model sketches. They check the Option S formula and the mode rules in JavaScript. They do not execute the compiled circuit and they do not import journal.ts.
- hybrid-4s compile is type-check only. Compiler 0.37.0, --skip-zk. No prover key, no k, no proving time. This machine has about 4 GB RAM; Mode 1 key generation needed about 16 GB. Full keygen was not started.
- Grade 2 8d15ef41… queried on the Preview indexer: committee length 0, threshold 1, counter 1. One UPDATE exists: tx 901f143280ace79c57c9b60f05e70f533421f1b33d9813dc3c2e4f05cf493c50, block 407855. Deploy is tx fa524a9f20d6bab230898c5860101bd9bd6e43b9db413c4cc4ef9e57a5c0ec6e, block 407852. Current state sha256 4d353d7c9a9aec3569d2677034c232372e0168b264fb029aed1abb0ed5abc705. Verifier-key hash comparison was not done; the indexer state field is a ledger blob, not a named verifier key.
- Public tester path, this run, from BikramBiswas786/qvitrn-mode1: npm test 39 pass; npm run keyof matched c734ab74…; npm run read-preview matched the three committees; npm run check-evidence printed found 80, missing 0, other-contract 0, unlisted 0. Send stays off. No new Preview spend.
- Commit 9374a70 is unsigned. No signing key in this environment. No force-push.

## 2026-12-07 verifier keys

Grade 2 `8d15ef41…` verifier keys were read from the indexer state with `@midnightntwrk/ledger-v9` `ContractState.deserialize`. Each key is 3225 bytes. SHA-256 is the same at deploy (block 407852), at the one UPDATE (block 407855), and in the current state:

| Circuit | SHA-256 |
|---|---|
| mint | `fc10257add5914315c76c0e718c1561cb6fea1f34696157178e45a01dfe5420c` |
| register | `521f3826dee1629482e3a7dc88cbf37c459be805306c02a5acb45c321567d464` |
| allow | `e4aa691108bb12ffb52b685bb942c270de490238d8628c8dd5c1e6511805ee09` |
| spend | `f67204ea92d358615646e8a51a54ed3e9770ce04236803d4d99e62d3aa98e848` |

The UPDATE did not replace a verifier. It is the maintenance-authority change already recorded (committee length 0, threshold 1, counter 1).

## 2026-12-07 evening, review repo 11a2a21

Re-ran on the public review repo, not on this MIP text:

```sh
npm test
npm run keyof
npm run read-preview
npm run check-evidence
npm run compile:mode1
npm run compile:mode2
npm run compile:grade2
npm run compile:token1
npm run compile:hybrid4
npm run compile:hybrid4s
npm run compile:fungible1
npm run compile:nft1
npm run compile:nftauth1
npm run compile:sftet1
npm run compile:governance1
npm run hybrid4:deploy-gate
```

`npm test` was 25 pass then 67 pass, fail 0. `keyof` matched `c734ab74…`. `read-preview` still shows Mode 1 committee length 1, Mode 2 committee length 1, Grade 2 committee length 0. `check-evidence` printed `found 83, missing 0, other-contract 0, unlisted 0`. The three rows after the earlier `found 80` line are the hybrid-4s deploy, register, and issue on `ca9d320d58383b9d78caf4eb16b212620749a229e93d65a568739a82fc7d5b39` (register block 436643, issue block 436694). No second deploy. Authority was not replaced. There is no transfer spend. The sentence above that says hybrid-4s is not deployed is out of date for that limited scope.

`npm run hybrid4:deploy-gate` exits 2. Compact 0.37.0 rejects `pk.x` and `pk.bytes` (`expected structure type, received Curve25519Point`). hybrid-4 stays undeployed because the account id and the signing key are not bound. That is the close condition. A Preview deploy of hybrid-4 would not fix it.

Independent audit: still not started. Preprod: still no credential and no funded wallet. Institutional pilot: not signed. Mainnet: not authorized and not performed. This file does not change those gates.

## 8 December 2026 indexer re-check

qvitrn-mode1 commit `f629955`. `npm run check-evidence`: `found 92, missing 0, other-contract 0, unlisted 0`. `npm run keyof` matches `c734ab74…`. `npm run hybrid4:deploy-gate` exits 2.

hybrid-4 stays off Preview. Compact 0.37.0: serialization is not yet supported for curve type Curve25519Point. A caller-supplied Bytes<32> is not proven equal to the Ed25519 point.

hybrid-4s original `ca9d320d…`: register, issue, then run 47877376507 (register-holder, transfer 1, nft-mint).
hybrid-4s second `36b1f29b…`: run 47885973884 (deploy, register, issue 25, transfer 1, nft-mint). Authority not replaced. Not hybrid-4.

There is no hybrid-1 contract in the evidence index. hybrid-2 is `926856bd…`. hybrid-3 / Mode 1 baseline is `f125cd8d…`.

The upstream PR description on midnightntwrk/midnight-improvement-proposals#462 could not be edited from this integration (403). This file is the updated how-to-test record on the fork branch.


## 2026-12-08 reviewer release

Preview reviewer release. Maintenance locks pending. Negative probes pending. Not audited.

The review repo is BikramBiswas786/qvitrn-mode1 tag `preview-reviewer-2026-12-08` (commit `b2f0978`). How to test: `docs/testing/README.md`. Status issue: https://github.com/BikramBiswas786/qvitrn-mode1/issues/16

`npm run check-evidence` on that tag: found 92, missing 0, other-contract 0, unlisted 0. `npm run hybrid4:deploy-gate` exits 2. hybrid-4 stays refused. hybrid-5 is not started.

Mode 1 `f125cd8d…`, Mode 2 `7e676d25…`, and both hybrid-4s contracts are still a one-key committee. That replacement has not been sent. Grade 2 `8d15ef41…` remains an immutable lock and is still one proof, not dual control.

Not audited. Not Preprod. Not an institutional pilot. Mainnet is not authorized and was not performed. This file does not change those gates.
