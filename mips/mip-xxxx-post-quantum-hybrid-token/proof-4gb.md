# 4 GB spend proof

Proof server 9.0.2, one worker, no swap. This is the Keccak-256 preimage plus Ed25519 `spend` circuit from before mandatory rotation. It is not an ML-DSA-65 verification. It is not a Preview transaction. It is not a proof of the 491-instruction circuit.

| Fact | Value |
|---|---|
| Machine RAM | 4,024,496 KB (4,121,083,904 bytes), swap 0 |
| Command | `--num-workers 1 --job-capacity 1` |
| HTTP | 200 OK |
| Wall time | 107.546 s |
| Payload sent | 276,861,790 bytes |
| Spend prover key | 276,844,244 bytes |
| Verifier key | 3,225 bytes |
| Proof bytes | 10,588 |
| Proof header | `midnight:proof-versioned` |
| Proof SHA-256 | `d3e55109ab00bcf242d2032f0d0dc26527aca340a49c40e264095d96c6485074` |
| Peak server RSS | 3,738,588 KB (3,828,314,112 bytes) |
| Lowest RAM left | 32,768 KB |
| Contract address in the proof | local dummy address |
| Circuit | previous optional-rotation spend, 480 instructions |
| Preview submission | not sent |
| tNIGHT moved | no |

An earlier `/prove` on this machine was killed with signal 137 when a second worker and the parameter download ran together. One worker finishes. It is tight.

The 10,588-byte proof above was not submitted. It is not a Preview state change.

Later deploys did land. hybrid-1 register is block 377172 and its spend is block 377189, both SUCCESS. hybrid-2, including `data-set`, `data-move`, and a second key's spends, is indexed. The hashes are in [claim-audit.md](./claim-audit.md). Those runs are not this 10,588-byte proof. `persistentHash` is SHA-256, per the Compact 0.35.0 notes. This measurement used `keccak256`, not `persistentHash`.
