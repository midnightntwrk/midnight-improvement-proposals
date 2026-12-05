# Opposite-side audit of the Preview claim

This is the user-side check of "Q-VITRN is a blockchain-enforced hybrid post-quantum token and asset standard." It uses the indexed state of `7ee02b4c8dc1cd5df5f29e54e876df88c5be576254bcd865ff49f66ad6c23320`, not the client log.

## What the chain is holding

Decoded with the Compact ledger reader for this bytecode.

| Field | Value |
|---|---|
| ready | true |
| balance | 25 |
| keyHash | `fd260fbc9626023ceef7e94348cc9ae471f7763c9c37b0ccf4e1ce825bcd029a` |
| nonce | `ed0fc63a492ada8f21643531a8e921d735e2b4c1cd79ad8ff437a7fb0445e8d4` |
| stateHash | same as nonce |
| owner | 32 zero bytes |
| nfts | empty |
| lots | empty |
| records | empty |

The registered commitment was `03d1cc847900949842b46614c7baca807921d77223fe1fafe69a5aad9ce50a00`. It is not the current `keyHash`. Recomputing `keccak256("qvitrn-hybrid-1" || preview || contract || qvitrn || fungible || state-0 || holder || empty || issue || word(25) || nonce-0 || current keyHash)` produces `ed0fc63a492ada8f21643531a8e921d735e2b4c1cd79ad8ff437a7fb0445e8d4`, which is the stored state hash. The witness for the pre-spend commitment opens that old hash. The secret is not in the ledger.

## Verdict

| Claim | Result |
|---|---|
| Register and one fungible `issue` of 25 were accepted on Preview | Holds |
| The spend rotated the Keccak commitment and stored the intent as the next state | Holds |
| The opened secret is not written | Holds |
| Ed25519 was required by this bytecode | Holds, as a circuit constraint. The public key is not a ledger hash we re-check here. The Ed25519 point itself was not rotated |
| NFT, SFT, and data are chain-enforced on this address | Fails. Those maps are empty |
| A second spend can be made on this address | Fails. The next preimage was a random witness and was not stored. The contract is locked |
| This is post-quantum end to end | Fails. Keccak-256 hides the spend secret against harvest of a public key. Midnight still accepts the transition only because an elliptic-curve zk-SNARK verifies the circuit. A break of that proof system forges the transition without the preimage |
| ML-DSA-65 is enforced | Fails. It is not in the circuit |

The asset branches exist in the source. They were not executed. An empty map is not an NFT standard.

## What would make the asset claim true

Profile `qvitrn-hybrid-2` gives each account its own Keccak commitment and its own Ed25519 point. The spender can debit only that account. `issue`, `transfer`, `nft-mint`, `nft-move`, `sft-mint`, `sft-move`, `data-set`, and `data-move` are separate intents. The next commitment must be opened by a second witness in the same transition. A local Compact execution of that profile passed 17 of 17, including bad preimage, reused key, overdraw, second mint, and a move by the wrong account. That local run is not a Preview transaction. It is not this address.

## Hybrid-2 on Preview

Profile `qvitrn-hybrid-2` is deployed. Account A is registered. The second register was rejected by the node as `Custom error: 138` (`BalanceCheckOverspend`): the wallet balanced it against DUST the first register had already spent. That is a wallet sequencing issue, not a circuit failure. A resume that resyncs DUST between calls is running.

| Call | Wallet identifier | Indexer hash | Block |
|---|---|---|---|
| deploy | `00bab8c3480cc04fcc9c7386b0afbb8fde7c2a673c33d218ab9cf5b8bae9bc4453` | `235bda7c28b97449011ccae57af47869809b53f1d31660e9e3748eba0e8365a1` | 378227 |
| register account A | `0024d9f5376aeb99dbbea7032e5f1a8ed3ee5d8a8487705a0ce3f9531ef8198892` | `3889ec10a88fce246d8ef0ad61eb9e06a1f7c4c59ea80b71c8471a02fdb9ff57` | 378251 |

Address: `926856bddaa9260693e2a9221ebc7c8c297c98b26a654de2e92a1a24b321287a`.

The authorization inside the circuit is a Keccak-256 preimage of the account's commitment plus an Ed25519 signature over the same intent. Midnight verifies that Compact proof with its current elliptic-curve zk-SNARK. When Midnight switches that prover, the Keccak half does not need a rewrite. The Ed25519 point is public, so that half is not post-quantum. hybrid-2 also does not bind the contract into the commitment. That binding is `qvitrn-hybrid-3`, which is not this address.

## Hybrid-2 full asset run, Preview, 2026-12-03

Job [47115974375](https://github.com/BikramBiswas786/qvitrn-prove-run/actions/runs/47115974375) completed. Every call below is indexed. The decoded ledger after the last call is the check that the circuit, not only the wallet, applied the transitions.

Contract `926856bddaa9260693e2a9221ebc7c8c297c98b26a654de2e92a1a24b321287a`.

| Call | Wallet identifier | Indexer hash | Block |
|---|---|---|---|
| deploy | `00bab8c3480cc04fcc9c7386b0afbb8fde7c2a673c33d218ab9cf5b8bae9bc4453` | `235bda7c28b97449011ccae57af47869809b53f1d31660e9e3748eba0e8365a1` | 378227 |
| register issuer | `0024d9f5376aeb99dbbea7032e5f1a8ed3ee5d8a8487705a0ce3f9531ef8198892` | `3889ec10a88fce246d8ef0ad61eb9e06a1f7c4c59ea80b71c8471a02fdb9ff57` | 378251 |
| register user | `006cc2f63f2303edbebb8d89bf711d13cd68b7d4a7b9a0a9bc2bd59855c0509d91` | `2524513c50f069270a69a1d6c47757b52eece6ea29ca7c5f2fc35ff519bf39c0` | 380915 |
| issue 25 | `0067cc55ec5bbe880ff67ca879cbb69affc83da1dda4e2173c540c3ee7a2d3e5c0` | `8f536c2358b97493cf1b66fde66d368f983799b3af4b3561dc63b44b020a66f8` | 380964 |
| transfer 10 to user | `00e3e1180d3fcc7c90124e39b0ab9a3b3104d2eac968aea75a1678c9f9d871c093` | `c54799aab3021e162e5bc04be5ae0e78dd8f7801e3dbaad439e9e8c914f37ba1` | 381020 |
| nft-mint | `008f920202cfc0c7b9195cd4373a4bbd3407fb7f9cc27a1c52d4f37a7347fbd751` | `5d08be0196d939569980540aae9828b87341936013e008e536a33ee156e54c77` | 381075 |
| nft-move to user | `0008d2d2ec7adad64ad08e06e0557ba34f758a3a6006f166954b646f3c362f0da0` | `cce003846a20f13b541b03ae6bcaa9da0adc81c6e06d163b92b78447529d9d41` | 381128 |
| sft-mint 7 | `0000f5f7eb2a8004d9fda2c5a1955d8710ac4b252bbf0630c6157132316d9ca7cf` | `bfda2334e3f151e76a86b918965630b0c622b0cd95e4a8b4429b856e75f9fe0c` | 381176 |
| sft-move 3 | `005170dc53c3590f70180a489fea2da5bc94f9a32b6f2850dffc9cd39565409ae5` | `f556cbf7a645668881fb187447d772b26a6d31da7888446a1a4b64f703bb1c5b` | 381230 |
| data-set | `006c36194f3a9b48a2ff574a409e7be9161e7e19dda1ea385445af962e3c8bb713` | `95087869e576147d4ff42cddb590d618935fc5f72b23d5aaaa0cc3437f173248` | 381278 |
| data-move | `00645ad8237758edea15d52aafc1cd4c6607048638576d0cf0733edd5e55849647` | `ef8b390aece42f29ac60f8c31a3a4403b872d4512b7d098e597ae072558322bc` | 381334 |
| user transfer 4 back | `004b73e619b8272c5c692312f3a9882b9a8b882cc89f711ffdabe27634543b9391` | `e90dfdef20fa1e2e993b99f719c5648b789515f543e17910124298462cf51580` | 381384 |
| user nft-move back | `00525cc66c9c3a8c4c23556cdf18d9802f7aee4ad8d1b7453866e828654261d3da` | `02defe618ecd4439cc620660525347a3a5641a2676f28fcb60cf6677f70d90f8` | 381437 |

Decoded state: issuer balance 19, user balance 6, NFT `nft-1` owned by the issuer again, SFT lot 4 with the issuer and 3 with the user, data record `payload-1` owned by the user. Three key commitments are stored. The user account is a different secret and a different Ed25519 key from the issuer. Its two spends opened its own commitment.

Ownership inside this bytecode is `keccak256` of `pad(32, "qvitrn-hybrid-key")` concatenated with the 32-byte secret, plus Ed25519 over the intent. Compact's `keccak256` hashes that encoding, 64 bytes, with no length prefix. The secret is not written. The Ed25519 point is public. A quantum attacker gets that key from the point. The hash preimage is the half that remains. This address does not hash the contract or the account into the commitment. `qvitrn-hybrid-3` does, and it is not deployed here.


## Review corrections, 2026-12-04

The independent check matched the chain. Four of its "not yet" lines were stale by the time the job finished: `data-set` (block 381278), `data-move` (381334), the user's transfer (381384), and the user's NFT move (381437) are indexed. The six gaps are answered in the canonical profile of the MIP: the commitment now binds `kernel.self()` and the account, the maintenance-authority rule is written, Ed25519 is described as classical, the Compact encoding is written down, the story is Keccak-256 plus Ed25519 with one domain list, and the "did not land" lines in this file's parents are corrected. hybrid-2 on Preview still has the unbound commitment. That is not retroactive.
