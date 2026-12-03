# hybrid-3 claim audit

Address `19c218c88a833da92abcb62987ec75cd2bef7773908806855a68846aa2bf209b`.
Job [47211050829](https://github.com/BikramBiswas786/qvitrn-prove-run/actions/runs/47211050829).

## What landed

| Step | Hash |
|---|---|
| Deploy | (constructor; address above) |
| Register | `004a7cff34c8ce1c0a57f75b4d5b6f6b00b46d3ad607e670e1d84ca7c09f62583e` |
| Issue 25 | `00e148f31e9088073241b7b5c43648af403f3f6fee8dd54f057688930951ad19c9` |
| keyHash after register | `61c760fe3cb18108001d39459e084f376362856c6cdd07410ecda3a8ba58ac0f` |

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
