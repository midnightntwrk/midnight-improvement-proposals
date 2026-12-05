# Grade 2 source

This is a new contract. It is not a mode of `qvitrn-hybrid-3`. Mode 1 state does not migrate.

Compact 0.36.1 accepted [qvitrn-grade2.compact](./qvitrn-grade2.compact) with `compactc --skip-zk` (language 0.28.0, compiler commit `7fa3a117`). The indexed Preview address is `8d15ef411a2824bb37010c69198bb32af60508b92dfc635edd182ef80faf8a0a`. The evidence is [grade2-037.md](./grade2-037.md).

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

`mint` runs only when officer A and officer B each open their current commitment and a fresh next commitment, and each signs one shared intent. Both openings are witnesses of that one proof, so the machine that builds the mint holds both preimages and both next secrets. The two Ed25519 signatures do not split those witnesses. One officer cannot mint. The quantity is added to `issued`. `issue` and `sft-mint` refuse a quantity past the cap. `nft-mint` counts as 1 and refuses any other amount. The units go to an allowlisted registered recipient, not to an implicit treasury.

`allow` admits or drops a 32-byte name. It does not admit a key. Only the compliance officer can call it, and only by opening that officer's commitment. A pinned name cannot be dropped. An unpinned name is first-come: the first `register` of that name wins. `spend` requires the sender to be on the allowlist, so a later `allow` of false stops that name. KYC is not stored. The chain stores a boolean.

`spend` is `transfer`, `nft-move`, `sft-move`, `data-set`, or `data-move`. The sender must be allowlisted. A move also requires an allowlisted recipient. `issue` on this circuit is refused. There is no `approve` and no `draw`.

## What is still outside the source

The Midnight maintenance authority on this address is an empty committee. The indexer shows threshold 1, counter 1, and committee length 0. The update is indexer hash `901f143280ace79c57c9b60f05e70f533421f1b33d9813dc3c2e4f05cf493c50` at block 407855. That is a chain fact. It is not a claim that a secret was thrown away.
