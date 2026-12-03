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

The authorization inside the circuit is a Keccak-256 preimage of the account's commitment plus an Ed25519 signature over the same intent. Midnight verifies that Compact proof with its current elliptic-curve zk-SNARK. When Midnight switches that prover to a post-quantum system, this contract does not need a rewrite: the ownership check is already a hash lock.
