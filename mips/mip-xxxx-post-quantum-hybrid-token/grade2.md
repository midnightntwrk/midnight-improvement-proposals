# Grade 2 source

This is a new contract. It is not a mode of `qvitrn-hybrid-3`. Mode 1 state does not migrate.

Compact 0.36.1 accepted [qvitrn-grade2.compact](./qvitrn-grade2.compact) with `compactc --skip-zk` (language 0.28.0, compiler commit `7fa3a117`). Proving keys were not built. There is no Preview address. Until deploy, authority destruction, register, a two-officer mint, an allowlist change, and a holder spend are indexed, this is not institutional.

## The lock

Same post-quantum check as Mode 1, under different domain strings. A Keccak-256 preimage, plus Ed25519 over the same intent. The secret is a witness. The commitment rotates. Shor's algorithm does not invert the hash.

| Domain | Use |
|---|---|
| `qvitrn-g2-key` | `keyOf(contract, account, secret)` |
| `qvitrn-g2-reg` | register message |
| `qvitrn-g2` | holder spend, thirteen blocks |
| `qvitrn-g2-mint` | both officers, fourteen blocks |
| `qvitrn-g2-allow` | compliance officer, eight blocks |

The dummy `keyOf` is `56474fba91eefcde37679de10cdc0213ea9f56627739412504792b3569f0a590`. The Mode 1 value on the same inputs, `c734ab741ad984e219cdc421591e4ac82c10d9f1133167a6c0ff99c56ca139f1`, does not open a Grade 2 account.

## What the circuit does

The constructor pins officer A, officer B, and one compliance officer, each with an Ed25519 point, and a supply cap above zero. Those three names start on the allowlist. There is no circuit that replaces the spend verifier, and no circuit that recovers a lost preimage.

`mint` is `issue`, `nft-mint`, or `sft-mint`. It runs only when officer A and officer B each open their current commitment and a fresh next commitment, and each signs one shared intent. One officer cannot mint. The quantity is added to `issued`. `issue` and `sft-mint` refuse a quantity past the cap. `nft-mint` counts as 1 and refuses any other amount. The units go to an allowlisted registered recipient, not to an implicit treasury.

`allow` admits or drops a subject. Only the compliance officer can call it, and only by opening that officer's commitment. A pinned name cannot be dropped. KYC is not stored. The chain stores a boolean.

`spend` is `transfer`, `nft-move`, `sft-move`, `data-set`, or `data-move`. The sender must be allowlisted. A move also requires an allowlisted recipient. `issue` on this circuit is refused. There is no `approve` and no `draw`.

## What is still outside the source

The Midnight maintenance authority is not destroyed by this file. A conforming deploy still rotates that key to one whose secret is destroyed before the first mint, as Mode 1 did on `f125cd8d…`. Until that transaction is indexed on a Grade 2 address, the hash lock is only as strong as the maintenance key.

Proving keys, a Preview address, and indexer rows do not exist yet. Do not cite a hash for this profile.
