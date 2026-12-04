# Mode 2 status (`qvitrn-rev-3`)

Mode 2 is optional. It is not canonical. It is not deployed.

Mode 1 is `qvitrn-hybrid-3`. The hash is Keccak-256. Preview has indexed it. See the evidence table in the MIP.

Mode 2 is `qvitrn-rev-3`. The hash is `persistentHash`, which is SHA-256. Rotation, the contract and account binding, the pinned minter key, and the refusal of an empty or reused next key match Mode 1. The domain strings are `qvitrn-rev-key3`, `qvitrn-rev-reg3`, and `qvitrn-rev-3`. There is no `approve` and no `draw`.

The REV in closed #461 is not Mode 2. That opening did not rotate. It did not bind the contract or the account. The Preview contract checked only Ed25519. No hash-opening spend of that REV was indexed. `registerRev` was measured at 11 MB. The spend key was 289 MB because of the Ed25519 builtin.

`qvitrn-rev-3.compact` is in this pull request. `vectors-rev3.json` records the rules and says the circuit is written, not compiled, and not deployed. There is no Preview address and no proof size for this circuit.

Until a Preview deploy, a register, and a spend are indexed, a wallet that implements only Mode 1 is conforming. Mode 2 is not a second live spend rule. It is not stronger against a quantum attacker. Both are a 256-bit preimage. Mode 2 is the lower-RAM candidate. That envelope is not measured for this circuit.
