# Preview deploy of the mandatory-rotation circuit

This is the Keccak-256 preimage plus Ed25519 circuit with mandatory next-key rotation. It is not ML-DSA-65. It is not Pretzel. It is not a chain-enforced spend.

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
| Deploy transaction | `004230590333afd62907fda28a8e0890f0cc3a81e0e77ead9bebf81696c7f42654` |
| Indexed | yes |
| Register | not accepted |
| Spend | not submitted |
| Why register failed | proof server killed at about 3.86 GiB RSS on a 4 GiB machine with no swap |

The deploy proves the constructor. It does not prove the hybrid checks. Dust on the funding wallet read `49973803606910201253` before the register attempt.

The earlier address `25fef0599242b650adff4d56f52c02c71a23aad7b3e1128f1d4deba5f01966bc` is the optional-rotation circuit. It is not this bytecode.
