# User onboarding

This page is for a person trying one profile. It is not a financial product and it is not a mainnet wallet guide.

## What Q-VITRN is

Q-VITRN is a versioned authorization standard for fungible tokens, NFTs, semi-fungible assets, and Expressed Terms records. It binds each authorized state change to a specific profile, contract, issuer, asset family, object, previous state, and one-time nonce.

A user authorizes one specific action. That authorization cannot be reused for another asset family. A failed authorization leaves state unchanged. Q-VITRN does not store private keys, secrets, or preimages on-chain. The current implementation is local research plus separate Midnight Preview evidence. It is not a mainnet financial product.

The post-quantum piece, where a profile has one, is a Keccak-256 secret preimage. Ed25519 is a classical check on the same intent. The Compact proof is an elliptic-curve zk-SNARK. A spend is not post-quantum end to end. Mode 2 does not use Keccak. It uses Compact `persistentHash`. That is the REV-shaped profile. It is not ML-DSA.

## Who it is for

| User | Use |
|---|---|
| Token holder | Test issue, transfer, and burn on one fungible profile |
| NFT owner | Test ownership where the collection is part of the token |
| SFT operator | Test lot quantities and a partial transfer |
| Data/ET controller | Register a schema and commit an Expressed Terms record |
| Developer | Integrate one profile and check a receipt |
| Auditor | Re-read a receipt and the state it names |
| Institution | Read the limits. Two keys are not an institution |

## What you need

- A disposable test account. Not a wallet you use anywhere else.
- Test funds only, and only if a profile already has a contract on that network.
- The network name, written down before you start.
- One profile. Not several profiles treated as the same contract.
- The contract address for that profile. If the address is none, stop.
- The profile version.
- The reference client or the local tests.
- A backup plan for the authorization secret, kept off GitHub.

> Never use a mainnet seed, private key, recovery phrase, or production secret in a test. Never paste secrets into GitHub issues, chat, logs, screenshots, or evidence files.

## Network labels

```text
local       = local compilation and model tests
Preview     = Midnight Preview network
Preprod     = separate pre-production network
mainnet     = production network
```

Preview evidence must never be described as Preprod or mainnet evidence.

## First-time flow

Do this for one profile. Then stop. Do not carry the same wallet, address, or receipt to another profile.

1. Choose one profile.
2. Confirm the network name.
3. Confirm the contract address.
4. Read the asset family and profile version.
5. Connect a disposable test wallet.
6. Obtain test funds from the appropriate faucet.
7. Register the holder if the profile requires registration.
8. Perform one small test action.
9. Save the transaction ID and block number.
10. Read the resulting state back from the indexer.
11. Verify the receipt.
12. Remove test secrets from the local environment after testing.

Token-1, the NFT profile, the SFT profile, and the ET profile have no contract address and no transaction. For those four, stop at step 3. The local tests are the path that exists. This page does not send a transaction.

Mode 1, Mode 2, Grade 2, hybrid-4s, hybrid-5, hybrid-6, and Hybrid-7 already have their own Preview rows. Read those rows. Do not treat one of them as token-1. Do not open a new spend from this page.

## Fungible token-1

Token-1 is local only. The checks below are circuit tests, not Preview transactions.

A tester covers register, issue, transfer, burn, the wrong asset, a zero amount, a self-transfer, an unregistered recipient, stale state, replay, the wrong profile, the wrong issuer, the wrong contract, and a supply-cap breach.

Valid operations change state. Invalid operations are refused and do not change balances, supply, nonce, or cursor. `issued` is the lifetime minted quantity. Burn does not reduce `issued` and does not free cap room. Migration authorization does not move balances.

## NFT

The token key includes the collection and the token id. The same token number in two collections is two tokens.

A tester covers a mint in collection A, the same token number in collection B, a transfer in collection A, collection B's authorization used against collection A, the wrong owner, stale state, and replay.

Token identity includes the collection. The token id alone is not sufficient. These checks are local. The NFT profile is not deployed.

## SFT

A lot is bound to the holder, the collection, and the token. A transfer subtracts the amount from the sender and adds it to the recipient. A partial amount leaves the rest. A closed lot cannot be minted or transferred again. A fungible authorization does not move an SFT lot. Stale state and replay are refused. A failed operation does not change quantities. The SFT profile is not deployed.

## ET

ET means Expressed Terms. An ET record is a committed data record, not a bearer token. The terms themselves are not stored on the ledger. The record stores a metadata commitment.

A tester covers registering a schema, creating a record, the metadata commitment, the wrong schema version, a duplicate commitment, retiring the record, a later write, and `moveRecord`.

Lifecycle is `unregistered → active → retired`. Retention is `no-deletion`. Retirement is not deletion. `moveRecord` stays refused. A retired record is not written again. An ET write does not change an SFT quantity or a fungible balance. The ET profile is not deployed.

## Safety

Do not use a production wallet secret. Do not publish a preimage. Do not put a secret on a command line, in a CI log, or in a screenshot. Do not reuse a Preview wallet on mainnet. A contract address is not protocol acceptance. A receipt is not legal ownership. A local test is not Preview evidence. Preview evidence is not Preprod evidence. Token-1 evidence would not prove Mode 1, Grade 2, or Hybrid-7, and those Preview rows do not prove token-1.
