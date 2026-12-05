# hybrid-3 claim audit

Two Mode 1 addresses are on Preview. One is the asset evidence. One earlier address is not conforming.

## Mode 1 asset evidence

Address `f125cd8d14d0d13f43e779508ad74a026401c123f09e7493de87a94122a8561c`.

Job [47347481270](https://github.com/BikramBiswas786/qvitrn-prove-run/actions/runs/47347481270) completed green. The identifiers below were read back with `transactions(offset: { identifier })` on `https://indexer.preview.midnight.network/api/v4/graphql`.

| Step | Block | Identifier | Indexer hash |
|---|---|---|---|
| Deploy | 395534 | `0054dd0e2a7b88bc49096b8281673f373e9f6084e551f9e3cec694b6afacae5a52` | `3e5dfe4da1d1c0eecfa60dd46ea9df9665e3f59cbc66278435a4eab773793c8f` |
| Authority replaced | 395537 | `00df811decb28e5e54f65b3630631b86781179ef273e80985a47578f56e48d0e6b` | `09851a1bbc754c569c8e6df7d0165136115659f1bf004b171e6248ee0e1540e0` |
| Register | 395563 | `00ea7261c7744bc76fda386ca1bdc09c9f0960f3bd8a95d437e28ebc2fad80c9da` | `3a295c3d8a398e432a706bcb6aa805253c9280bb211734dfcaa88f1f9f15b5fb` |
| Issue 25 | 395627 | `0064fea128f190aa0a90b61a323eed3f1b8538604cf7a63eb881916bae0c2c1e3c` | `f956fff2225abdb2949af7e7b17abb0ada9818aa93a0e29dd7e01a0005cf8012` |
| Register `account-user` | 395660 | `00afdd612d39a229fed083b90daf213d45f3e7f440aed6f84520efe41420ba8d80` | `80d1a7350b84434f1b9bd4ba07aa9c5f7e2d73f0149c9e24745b44ed4312a1d2` |
| `nft-mint` | 395728 | `0015e4b4da8e16f8ffb532463cfda0242c0b59586d194de4e19286c7fc61bab667` | `a6c350d33e0da8bb658318834c06e1349e2ad7fe5a23c64ebe34eaf36cf1767c` |
| `sft-mint` | 395795 | `007c5717d7101e58dc4adfa468f1c4af03b47815ba277c1406509badd3f15eb44d` | `0c6382674fa6d57088e28fafb9628268664417066a1c8d833ec3e13bcd17836f` |
| `data-set` | 395865 | `00529d9a1f3963d43f31f6e3b431383de41237a2901def746e085f46fe9882a789` | `e13db77f652c240c4d2a2e4db0e3743e087dbb2329873f8608e9f0ad6b379a8c` |
| `transfer` | 395928 | `000f237ce4a20baf0be390d6a7c80adcdb8ed937cdc677a75974aeef3ffcbbfeda` | `ec426aa5b61517805ee4f2fe463430713b0b415ba44e002ed94caf1843d506a3` |
| `nft-move` | 395995 | `00a120316acbcc8f9a58b98ad36b1d795adcafd7d4b077b850b14e5361eac16882` | `f3a4f72bffe9e82e0fe8e086241bd36f9d55e570448f3aa627ba2b7b4f5bdc01` |
| `sft-move` | 396057 | `00291cc02c8e4db813cc0efa03e1703d320f768de51f978f6a02b01de80d41669d` | `37f11bc21fcfb3b5537052b1e8bde1e3ab973fab1dd686bb32aba7bd225f78b5` |
| `data-move` | 396123 | `0085ae37ed7df5d2c6f9252c2648968cc539b55827f12bfb3fcf62502720bd2851` | `40d96c8b504d578513062cf1e7a0a53c0290ea70e16a9b4191ee4979cb39269a` |

The authority update is a `ContractUpdate` at block 395537, before the issue at 395627. The replacement secret is not stored. The spends in that job are the minter key, `account-a`. `account-user` was registered there and received the transfer, the NFT, the SFT lot, and the data record. It did not spend in that job. A later register created a different account named `user` (`000dac97…`). That account holds nothing. The fee was DUST. No tNIGHT moved. This is not mainnet.

## Holder spend

`account-user` opened its own commitment and transferred 1 fungible back to `account-a`. Job [47433490084](https://github.com/BikramBiswas786/qvitrn-prove-run/actions/runs/47433490084), green. This is the missing holder proof. It is not a minter spend.

| Step | Block | Identifier | Indexer hash |
|---|---|---|---|
| `account-user` transfer 1 | 400443 | `009c71e8d6724303a42e15569f4359e5e4b9f1e5382b5bb195e6bcd70cfb03248c` | `a2a15a32c304932bd293d10495562c3f2e8c706830ff43d9da6e3f4f2f72b5e6` |

The contract state after that call stores `account-user` with commitment `b7f7e9ec2add66249dcf68f57af222d7ef0f5c5610c0552e217d92239fec0d06`. That is the next key the spend opened. The account named `user` is still registered at `79ca3dd5…` and still has not spent. `account-user` can spend again only if the next preimage from this job is kept. The artifact `secrets-live.json` holds it. It is not in this file.

`deployTx` on this job is the identifier above. It is not null.

## Conforming fungible, not the asset evidence

Address `b458df1847f5b5f07a070f1a01a5e309a50c7c5ce6e0f68aefda01c680880cbc`. Job [47315331125](https://github.com/BikramBiswas786/qvitrn-prove-run/actions/runs/47315331125).

| Step | Block | Identifier |
|---|---|---|
| Deploy | 393435 | `0047d841bacbee0e2a3a5ea31a80bd104417849863da87656c782f1f8589c71798` |
| Authority replaced | 393438 | `00c146462b54e4db7e6c4eac1c13e7af9e4a19180d2b0e1f746081a618775c5e19` |
| Register | 393460 | `003749130c0e92d6a82cc116022a542a357af4338f9830ce0a30422b5533ad02cd` |
| Issue 25 | 393509 | `00628d68c41ba7c5d67165131942c82096a86f0929a9fde620b4d5fc9d13fba2cc` |
| Register `user` | 393647 | `005931518f908f1d858f152bfe323b05a014b7ba34ed78091210771392b0cbf724` |

The next preimage was not kept, so the minter cannot spend again. NFT, SFT, and data were not called. The deploy identifier is set. It is not null.

## Not a conforming deploy

Address `19c218c88a833da92abcb62987ec75cd2bef7773908806855a68846aa2bf209b`.
Job [47211050829](https://github.com/BikramBiswas786/qvitrn-prove-run/actions/runs/47211050829) printed DONE and was later cancelled because the process did not exit. The chain calls stand. The maintenance authority was not destroyed. Do not cite this address as the standard.

| Step | Hash |
|---|---|
| Deploy | `713ab3b2ca5a4b9a26d31791380a2b2ff410f4cd4d560ba7cc5300da6ae66c7a` (block 385967) |
| Register | `6cf312c6a823144d233d40ac108a47babed642516efafb780a18ebefeaa1f471` (block 385995). Script identifier `004a7cff…`. |
| Issue 25 | `caef14d98ac81564cc1ca931c02f64e5238ea960491a315370937e6889797035` (block 386061). Script identifier `00e148f3…`. |
| keyHash after register | `61c760fe3cb18108001d39459e084f376362856c6cdd07410ecda3a8ba58ac0f` |
| Commitment after issue | `c50f4aa3017ed262806bc92d4a84764fb4042c88c22e0949ff7c875151d62df4` |
| Second register (`user`) | `c283b074c32d8e4616ee0ef69f9d86b5cb42a5f9f553208b92b7f41ab003f462` (block 389610) |

The script's `deployTx` field was null on that job because `idOf` did not read `deployTxData.public`. The indexer still has the deploy. Later jobs write the identifier. Null in that artifact is not the current deploy.

## What this profile enforces

- `keyOf` binds `kernel.self().bytes` and the account. A commitment from hybrid-1 or hybrid-2 does not open a hybrid-3 account.
- Every spend requires a fresh next commitment. An empty next key, or a next key equal to the current one, is refused.
- The constructor pins the minter account name and its Ed25519 public key. Only that name may issue, and only with the pinned key.
- The constructor pins the minter account name and its Ed25519 public key. Only that name may issue, and only with the pinned key. The maintenance update on `f125cd8d…` and `b458df18…` left one Schnorr key. It did not leave an empty committee. `19c218c8…` did not replace its key.
- No `approve` or `draw`. Delegated spend is out of scope.
- No officer threshold. The #461 desk is application governance.

## What is not evidenced

- A spend by the account named `user`. It registered and holds nothing. The holder proof is `account-user`, above.
- A 4 GB phone or browser proving either spend. The measured Mode 1 spend key is 553,678,623 bytes (`ls -h` prints 529M). Mode 2's job printed `553M`, which is a larger `ls -h` figure, not that byte count.
- Mainnet. A post-quantum zk proof. ML-DSA-65 inside the circuit.

Mode 2 (`qvitrn-rev-3`) is indexed at `7e676d25a54e02e9a2861e6ac010c50296412ee557c4ddf1142714527e6133d2`, job [47417212317](https://github.com/BikramBiswas786/qvitrn-prove-run/actions/runs/47417212317). It is optional, not canonical, and not lighter. The second account there registered and did not spend. Hashes are in [rev-status.md](./rev-status.md).

## Boundary

The post-quantum property is the Keccak-256 preimage. The Compact proof is still an elliptic-curve zk-SNARK until Midnight replaces the prover. The stored Ed25519 point does not become post-quantum.
