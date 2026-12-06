# Status

Draft. 6 December 2026.

Stage: A. A developer can clone the review repo, run the local tests, and check the indexed Preview transactions. Not stage B. The recovery drill is specified and tested locally. It has not been run as a CI job against a chain. Not stage C. No institutional pilot, no multi-approval profile, no audit started. Not stage D.

## Known limits

- The Compact proof is an elliptic-curve zk-SNARK. End-to-end soundness inherits that.
- The stored Ed25519 point is classical.
- Mode 1 f125cd8d… and Mode 2 7e676d25… have a one-key maintenance committee. The source cannot prevent a verifier swap. Grade 2 8d15ef41… has an empty committee.
- hybrid-3 does not pin the minter's first preimage. hybrid-4 does, and hybrid-4 is not compiled or deployed.
- hybrid-3 register is first-come. hybrid-4 derives the account id, and is not deployed.
- No issuer restore. A lost next secret on hybrid-3 freezes the account.
- No phone proof. The Mode 1 key is 553,678,623 bytes.
- No independent audit.
- Nightstream is research software. No timeline has been announced.
