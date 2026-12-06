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
