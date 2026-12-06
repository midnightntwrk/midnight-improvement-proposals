# Threat model

Draft. 6 December 2026. This is not an audit and not a bug bounty.

## What this stops

A quantum attacker who sees only the ledger cannot recover the owner's secret. The stored value is a Keccak-256 commitment. The secret is a witness and is not written. Shor's algorithm does not invert that hash. Grover's algorithm leaves about 128 bits on a 256-bit preimage. The commitment is replaced on every accepted spend.

## What this does not stop

1. Forgery of Midnight's elliptic-curve zk-SNARK. End-to-end soundness inherits that prover. This is not fully post-quantum.
2. The stored Ed25519 point. It is classical. It adds nothing against a quantum attacker.
3. The maintenance authority, when a deploy leaves a key in it. That key can replace the spend verifier, after which the ownership check does not run. The Compact source cannot prevent this. A destroyed secret does not help: Shor's algorithm recovers it from the public point. The conforming state is an empty committee with threshold at least 1, which Midnight documents as unsatisfiable. Grade 2 `8d15ef41…` is in that state. Mode 1 `f125cd8d…` and Mode 2 `7e676d25…` are not. They still have one key.
4. `qvitrn-hybrid-3` does not upgrade itself. A lattice profile is a new contract.

## Who must be trusted

The holder of the seed. A leaked seed opens every past and future secret of that account. The response is a spend to a new account, not an issuer restore. There is no admin key.

The prover operator, if the proof is not local. A remote prover sees the witness. An institution runs its own prover. A consumer is not offered a shared prover without that warning.

Not trusted: the issuer, a compliance role, or a second officer, to recover a lost holder secret. hybrid-3 and hybrid-4 have no such path.

## Maintenance authority

The contract cannot settle this. The deploy does.

A reviewer checks the indexer. Committee length 0 and threshold at least 1 is the conforming state. Length 1 is not, even if the operator says the secret was destroyed. `check-hybrid4.mjs` refuses to register or transfer unless that check passes. It has not been run against a new Preview deploy. hybrid-4 is not deployed.

## Minter window

On hybrid-3 the constructor stores the minter's Ed25519 point and not the first preimage. A quantum attacker who recovers that point can register the minter name first with their own secret.

hybrid-4 stores `keccak256(pad(32, "qvitrn-hybrid-minter4") || secret0)` in the constructor. Registering as the minter with any other secret fails. The test "minter registers only with secret0" covers both cases. hybrid-4 has not been compiled or deployed, so Preview still runs hybrid-3, and the window is still open there.

The account id in hybrid-4 is `keccak256(pad(32, "qvitrn-account4") || contract || pkEncoded)`. A different key gets a different id, so a free-form name cannot be squatted. The Compact file cannot yet prove that `pkEncoded` is the encoding of the `Curve25519Point`. Until a compiler accepts that check, hybrid-4 is not deployed. The off-chain test refuses an account id that was not derived from the bytes being registered.

## Custody

hybrid-3 wallets that store a fresh random secret still freeze if the chain has rotated and both copies are gone. hybrid-4's client derives `secret_n = keccak256(pad(32, "qvitrn-secret-n") || seed || contract || account || n)`. Recovery scans `n` until `keyOf` matches the ledger. The test deletes nothing on chain. It checks that scan locally. A crash before the journal write does not advance `n`. A crash after the write reuses `n` while the ledger is still on `n`. There is no issuer restore.

## Not dual control

hybrid-3 has one minter. Grade 2 puts both officers' secrets in one mint proof. The party who builds that proof holds both. That is not several people approving on their own machines. A multi-approval profile is separate and is not in this change.

## Not measured here

No proving time, peak memory, proof size, or network time was measured for hybrid-4. The Mode 1 figure that already exists is 553,678,623 bytes for the hybrid-3 spend key on proof server 9.0.2. It is not a hybrid-4 number.

## Audit

No independent review of the contract, the circuit, or the client exists. A review would cover hybrid-4's minter lock, the account-id rule, the rotation, and the seed scan. Until that report exists, the stronger claim is not made.
