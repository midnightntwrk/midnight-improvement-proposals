# Preview deploy of the mandatory-rotation circuit

This is the Keccak-256 preimage plus Ed25519 circuit with mandatory next-key rotation. It is not ML-DSA-65. It is not Pretzel. Preview has indexed a `register` and a `spend` of this bytecode.

## Rule

One `spend` changes state only after both of these pass:

1. The witness is the Keccak-256 preimage of the registered key: `keyOf(secret) == keyHash`.
2. Ed25519 verifies the same intent, including the next key hash.

Ed25519 is not optional and it is not removed. If Ed25519 is later broken, an attacker who only forges that signature still fails the preimage check.

Every spend must pass a next key hash. An empty next key is refused (`next key`). A next key equal to the current commitment is refused (`reused key`). The current secret is a witness for that transition only. It is not written. `keyHash` becomes the next commitment in the same transition.

## Compile

Compact 0.36.1. The verifier key is still 3,225 bytes.

| Fact | Value |
|---|---|
| Register instructions | 320 |
| Register prover key | 276,839,502 bytes |
| Spend instructions | 491 |
| Spend prover key | 276,844,480 bytes |
| Previous spend instructions | 480 |
| Previous spend prover key | 276,844,244 bytes |
| Previous proof | 10,588 bytes, SHA-256 `d3e55109ab00bcf242d2032f0d0dc26527aca340a49c40e264095d96c6485074` |

The 10,588-byte proof is the previous circuit. It still allowed an empty next key. It was built against a local dummy address. It was not submitted.

## Preview

| Fact | Value |
|---|---|
| Network | Midnight Preview |
| Address | `7ee02b4c8dc1cd5df5f29e54e876df88c5be576254bcd865ff49f66ad6c23320` |
| Indexer | `https://indexer.preview.midnight.network/api/v4/graphql` |
| Deploy identifier | `004230590333afd62907fda28a8e0890f0cc3a81e0e77ead9bebf81696c7f42654` |
| Deploy indexer hash | `49b39441f3e0ea91156a591d76d2101ca3ef93f99ba073bf63d67791b7cdd837` |
| Deploy block | 367858 at 2026-12-02T16:02:00Z, `ContractDeploy` |
| Register identifier | `00af7ea7e39f2ca79d677fbedec90c65353df8941cb62fe94c368b57f651ae089d` |
| Register indexer hash | `b9dd2db33705fed1c01de01c668026ddc858a254ea4cf356815fe35e51e0b22b` |
| Register block | 377172 at 2026-12-03T07:33:36Z, `ContractCall` entry point `register` |
| Spend identifier | `000497a685d74f61e04aa40e0ae7753ca0041c633804b004dd48c57032360089a5` |
| Spend indexer hash | `9ae08a74affa2d94ab2283a06ff27cea96ee83d005999d0174027e92b1d50abb` |
| Spend block | 377189 at 2026-12-03T07:35:18Z, `ContractCall` entry point `spend` |
| Latest indexed action | `spend` on this address |
| Prover | private GitHub-hosted runner, MemTotal 8,121,080 kB plus existing swap 3,145,724 kB |
| Client log | dust `49978270597690201253`, amount 25, operation `issue` |

The wallet identifiers are 33 bytes. The indexer transaction hash is 32 bytes. Both are listed. The lookup was `transactions(offset: { identifier })`.

An earlier register attempt was killed at about 3.86 GiB RSS on a 4 GiB machine. That attempt was not this indexed `register`.

Decoded ledger after that spend: `ready = true`, `balance = 25`, `keyHash = fd260fbc9626023ceef7e94348cc9ae471f7763c9c37b0ccf4e1ce825bcd029a`. The registered commitment `03d1cc847900949842b46614c7baca807921d77223fe1fafe69a5aad9ce50a00` is gone. `stateHash` equals the recomputed issue intent `ed0fc63a492ada8f21643531a8e921d735e2b4c1cd79ad8ff437a7fb0445e8d4`. `nfts`, `lots`, and `records` are empty. The next preimage was not stored, so this address cannot spend again. The opposite-side audit is [claim-audit.md](./claim-audit.md).

The indexed `register` and `spend` mean a Preview node accepted those two entry points of this bytecode. Midnight still checks the Compact proof with an elliptic-curve zk-SNARK, so end-to-end soundness stays bounded by that assumption. This evidence is one fungible `issue`. It is not an NFT, SFT, or data transition, and it is not mainnet.

The earlier address `25fef0599242b650adff4d56f52c02c71a23aad7b3e1128f1d4deba5f01966bc` is the optional-rotation circuit. It is not this bytecode.
