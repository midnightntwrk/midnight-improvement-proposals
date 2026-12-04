# hybrid-3 claim audit

Address `19c218c88a833da92abcb62987ec75cd2bef7773908806855a68846aa2bf209b`.
Job [47211050829](https://github.com/BikramBiswas786/qvitrn-prove-run/actions/runs/47211050829).

## What landed

| Step | Hash |
|---|---|
| Deploy | `713ab3b2ca5a4b9a26d31791380a2b2ff410f4cd4d560ba7cc5300da6ae66c7a` (block 385967) |
| Register | `6cf312c6a823144d233d40ac108a47babed642516efafb780a18ebefeaa1f471` (block 385995). Script identifier `004a7cff…`. |
| Issue 25 | `caef14d98ac81564cc1ca931c02f64e5238ea960491a315370937e6889797035` (block 386061). Script identifier `00e148f3…`. |
| keyHash after register | `61c760fe3cb18108001d39459e084f376362856c6cdd07410ecda3a8ba58ac0f` |
| Commitment after issue | `c50f4aa3017ed262806bc92d4a84764fb4042c88c22e0949ff7c875151d62df4` |
| Second register (`user`) | `c283b074c32d8e4616ee0ef69f9d86b5cb42a5f9f553208b92b7f41ab003f462` (block 389610) |

The issue rotated the commitment. The secret is a witness and is not in state. The fee was DUST. No tNIGHT moved.

## What this profile enforces

- `keyOf` binds `kernel.self().bytes` and the account. A commitment from hybrid-1 or hybrid-2 does not open a hybrid-3 account.
- Every spend requires a fresh next commitment. An empty next key, or a next key equal to the current one, is refused.
- The constructor pins the minter account name and its Ed25519 public key. Only that name may issue, and only with the pinned key.
- The classical Schnorr maintenance authority must be rotated to a destroyed key before any issue.
- No `approve` or `draw`. Delegated spend is out of scope.

## What is not yet evidenced

- A second wallet registering a different account on this address and spending once.
- NFT, SFT, and data spends on this address. Those ops are in the circuit and were evidenced on hybrid-2.
- A 4 GB phone or browser proving this spend. The Keccak + Ed25519 spend is a ~529 MB prover key.

## Boundary

The post-quantum property is the Keccak-256 preimage. The Compact proof is still an elliptic-curve zk-SNARK until Midnight replaces the prover. The stored Ed25519 point does not become post-quantum.
