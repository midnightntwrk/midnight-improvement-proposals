# Grade 2 indexed

5 December 2026. Job [47451198954](https://github.com/BikramBiswas786/qvitrn-prove-run/actions/runs/47451198954) printed `DONE`. The Preview indexer shows the address. This is a new circuit. Mode 1 state does not migrate.

Address `2cfa360b1f11af206668a7fcbde90aa86a4f5b14e5a5313aa7c5b48b99f06ab6`.

| Step | Runner id | Indexer | Block |
|---|---|---|---|
| Deploy | `0080f1ff…` | `a7750a48…` | 401656 |
| Authority replace | `005645b0…` | `e6f707d0…` | 401659 |
| Register officer a | `009df2a0…` | `bc0f318e…` | 401681 |
| Register officer b | `002249df…` | `3a7931e0…` | 401704 |
| Register account-user | `00adac85…` | `7a7c1f70…` | 401727 |
| Allow account-user | `00424c21…` | `460e746b…` | 401754 |
| Mint issue 1 | `00746288…` | `03cb5980…` | 401809 |
| Holder transfer 1 | `00f4a26f…` | `aa5393c9…` | 401864 |

The indexer shows `deploy`, `ContractUpdate`, three `register`, `allow`, `mint`, and a later `spend`. The latest call is a `spend`. The minter did not make that move.

The maintenance authority is still a 1-of-1 Schnorr key. The counter is 1. The log says the key store was removed. The indexer cannot see that. Same boundary as Mode 1.

This is not bank-grade because the Compact proof is still an elliptic-curve zk-SNARK, and there is still no wallet. It is the indexed Grade 2 circuit.
