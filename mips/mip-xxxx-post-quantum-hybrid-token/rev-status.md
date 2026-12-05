# Mode 2 status (`qvitrn-rev-3`)

Mode 2 is optional. It is not canonical. It is indexed. It is not lighter than Mode 1.

Mode 1 is `qvitrn-hybrid-3`. The hash is Keccak-256. Preview address `f125cd8d…`. The measured spend key is 553,678,623 bytes. `ls -h` prints that file as 529M.

Mode 2 is `qvitrn-rev-3`. The hash is `persistentHash`, which is SHA-256. Rotation, the contract and account binding, the pinned minter key, and the refusal of an empty or reused next key match Mode 1. The domain strings are `qvitrn-rev-key3`, `qvitrn-rev-reg3`, and `qvitrn-rev-3`. There is no `approve` and no `draw`.

Preview address `7e676d25a54e02e9a2861e6ac010c50296412ee557c4ddf1142714527e6133d2`. Job [47417212317](https://github.com/BikramBiswas786/qvitrn-prove-run/actions/runs/47417212317).

| Call | Identifier |
|---|---|
| Deploy | `0035968e97eddc4b89f34acfc7d7c30fff1e1421d7f30478b18a9ae733ce2c2040` |
| Authority replaced, key store removed | `00ada2026f9d25bf564df694cadc43c2d0892e36764b534e880a397bd35b6a4216` |
| Register | `001885c8cf7360fc9a7b648b5aae422f7cf5ae54978fa4fd40dc0e2fbfb24c81a4` |
| Issue | `00dee83acf1f83ffd037fe79664c6705b483ff2b6c5791785e55459940b76890db` |
| nft-mint | `006fc75585c01c0350e48a5470b6bf6d56c1481acaeedeb680a85f679dfd064fbd` |
| sft-mint | `00302f847395c8359de8921a74bf69ff83b6c25079e70e4e647e36cc08b8654b13` |
| data-set | `00aa5312aa8074dee916eb569ae298e24f833ffe3de1ff130257b6a5776b265cca` |
| transfer | `00c2bb83ca4854b1f3bdd5ccaab36809029e8482a7eeeaeb22d00dade661cb1219` |
| nft-move | `000c4ae3fabd049b97d0e2bc58678ef63e114ba25d9fdf83d79288fed3b9d8cb47` |
| sft-move | `00a6096da61955c265e9335628911e7ed9f43bcc97638203ba9c1773fb28e7d90c` |
| data-move | `005fb7a5938772d3a5e326ba0704702c364c263a027814859ffdb65d3b3862e152` |
| Second account register only | `0070206b95599583d9a51d54cee0f518400828d2188e2a95e05ca8f5df84cd2146` |

Register prover key printed 277M. Spend prover key printed 553M. Mode 1's measured spend key is 553,678,623 bytes, which prints as 529M. The 553M print is the larger file. Mode 2 is not a 4 GB path.

The REV in closed #461 is not Mode 2. That opening did not rotate. It did not bind the contract or the account. The Preview contract checked only Ed25519.

Mode 2 is not stronger against a quantum attacker. Both hashes are a 256-bit preimage. A wallet that implements only Mode 1 is conforming. The second account on this address registered and did not spend.
