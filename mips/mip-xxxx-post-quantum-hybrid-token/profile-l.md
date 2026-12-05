# Profile L

Not a circuit. Not compilable on Compact 0.36.1. Do not compile this page.

## When it exists

Midnight ships a lattice verify, named here `mlDsa65Verify`. The account then stores an ML-DSA-65 public key instead of a Keccak-256 commitment. A spend is accepted only when that signature verifies over the same intent the circuit already hashes.

\[
\mathrm{Authorize}(I) \iff \mathrm{ML\text{-}DSA\text{-}65Verify}(pk, I, \sigma)
\]

There is no preimage. There is no next secret. Rotation of a hash commitment does not apply, because the signature already binds this intent. A change of this check is a new contract. Mode 1 balances do not move by themselves. The holder spends them out. The standard is not deleted.

## What is true today

`mlDsa65Verify` is an unbound identifier on Compact 0.37.0. Twelve gigabytes of RAM does not create the builtin. Profile L is not a Preview address, and this page does not compile.

The wallet implements ML-DSA-65 anyway. When it stores the next Keccak secret it cuts an ML-DSA-65 key and seals that key in the same backup. Restoring the backup keeps the same key. It does not mint a new identity. The chain checks the hash preimage today. The lattice signature is checked by the wallet, not by Compact. When a contract can verify that signature, the holder opens the hash lock and spends to the public key already sealed. The contract address changes once. The asset rules and the key do not. Run [47535183818](https://github.com/BikramBiswas786/qvitrn-prove-run/actions/runs/47535183818) did not ask Compact to check ML-DSA. The desktop gate that seals the key is [qvitrn#45](https://github.com/BikramBiswas786/qvitrn/pull/45).

The hash lock on `f125cd8d…` stays the chain standard until that builtin exists. A wallet that implements only Mode 1 is conforming. Profile L does not replace it in this document, and it does not require this document to be withdrawn.

## What does not change

- The intent is still the thirteen-block encoding of Mode 1, or a later encoding published with its own domain string.
- The constructor still pins who may mint. Profile L does not add an admin who can replace the verifier.
- A lost signing key is a lost account. There is no issuer recovery.
- The Compact proof is still an elliptic-curve zk-SNARK until Midnight replaces the prover. Profile L does not make that proof post-quantum.

## What a later profile must publish

Its own domain string. Its own vectors, including a bad signature, a wrong intent, and a signature from another account. Its own Preview address. A statement that Mode 1 commitments do not open it.
