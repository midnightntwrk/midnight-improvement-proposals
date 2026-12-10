---
MIP: "xxxx"
Title: Shielded NIGHT (sNIGHT) Wrapper Standard
Authors:
  - Guido De Vita (dvgui), Sommet Labs
Status: Draft
Category: Standards
Created: 2026-12-01
Requires: none
Replaces: none
MPS: none
License: Apache-2.0
---

<!--
 This file is part of midnight-improvement-proposals.
 Copyright (C) Midnight Foundation
 SPDX-License-Identifier: Apache-2.0
 Licensed under the Apache License, Version 2.0 (the "License");
 You may not use this file except in compliance with the License.
 You may obtain a copy of the License at

     http://www.apache.org/licenses/LICENSE-2.0

 Unless required by applicable law or agreed to in writing, software
 distributed under the License is distributed on an "AS IS" BASIS,
 WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 See the License for the specific language governing permissions and
 limitations under the License.
-->

## Abstract

NIGHT is Midnight's native token and it is unshielded: every NIGHT output and every NIGHT transfer is public.
This MIP specifies **shielded NIGHT (sNIGHT)**, a contract that wraps NIGHT one to one into ordinary [Zswap](https://docs.midnight.network/concepts/zswap) coins.
`shield` takes native NIGHT and mints the same amount as one shielded coin of the wrapper's own color; `unshield` takes such a coin back and pays the same amount of NIGHT to a user address; `unshieldToContract` pays a contract that receives the NIGHT in the same call tree.

A conforming wrapper has no administrator, no fee, no pause, no constructor argument and no ledger state: its NIGHT balance is the sNIGHT supply.
Its last authority, the contract maintenance authority that could replace its verifier keys, is removed ("sealed") before the deployment is announced, and anyone can check that from finalized chain state.
The MIP specifies the three circuits, the coin color, the sealing requirement, and how a wallet or contract verifies that a given address is a conforming wrapper before trusting its coins.
It needs no protocol change: every primitive it uses is in the current Compact Standard Library.

## Motivation

A NIGHT holder today has no private balance and no private transfer in the network's own token.
Shielded value on Midnight exists only for contract-issued colors, so an application that wants a shielded leg denominated in NIGHT (a private payment, a shielded order, a vault deposit that does not expose the depositor's address) has to build its own conversion.

[MIP-0014](./mip-0014-native-unshielded-token.md) names this gap and leaves it open.
It describes NIGHT as the canonical unshielded token, observes that the shielded and unshielded forms of an asset are "distinct colors under distinct primitive families rather than one color with a privacy flag", and states that defining how a shielded representation "is produced and kept in supply lockstep is a separate problem, appropriate for a conversion-focused proposal".
[MIP-0011](./mip-0011-native-shielded-token.md) specifies how an issuer mints and burns a shielded token, and [MIP-0004](./mip-0004-fungible-token-standard-with-utxo.md) specifies conversion for a token whose issuer keeps balances in contract state.
Neither covers NIGHT, which no contract issues.

A wrapper is the obvious construction, and that is the problem: a coin's color is `tokenType(domain, contractAddress)`, so every wrapper deployment is a different token.
Without a standard, each application deploys its own, with its own fee, admin key or upgrade path, and holders of one application's shielded NIGHT cannot use it in another.
Shielded NIGHT is useful as a shared asset only if applications can agree on what a wrapper may and may not do and can verify a deployment against that agreement without trusting its deployer.
Because the wrapper holds other people's NIGHT, the agreement has to be strict: there is no policy to manage, so any administrative power is only a way to stop exits or take the backing.

## Specification

The key words MUST, MUST NOT, SHOULD, SHOULD NOT and MAY are to be interpreted as described in [RFC 2119](https://www.rfc-editor.org/rfc/rfc2119).

### Terminology

- **NIGHT**: the native unshielded token, `nativeToken()`, whose color is the all-zero 32-byte value. Amounts in this MIP are in its base unit.
- **Wrapper**: a contract conforming to this MIP.
- **sNIGHT**: a Zswap coin of the wrapper's color. sNIGHT of two wrapper deployments are different tokens.
- **Sealed**: the contract's maintenance authority is an empty committee with a threshold of at least one, so no maintenance update can ever be authorized.

### Coin color

The token domain is the 21-byte ASCII string `ShieldedNight:coin:v1`, right-padded with zero bytes to 32 bytes (`pad(32, "ShieldedNight:coin:v1")`).

The wrapper's color is `tokenType(domain, kernel.self())`.
It MUST be derived at call time and MUST NOT be stored in ledger state or computed in the constructor ([MIP-0004](./mip-0004-fungible-token-standard-with-utxo.md) documents why: `kernel.self()` resolves differently there).
A wrapper MUST mint exactly one color.

Off chain, the color of the wrapper at `address` is `rawTokenType(domain, address)`.
Ledger `shieldedMints` effects are keyed by the domain, not by the color; a consumer comparing a mint effect with a coin color derives the color first.

### Ledger state and construction

A wrapper MUST declare no ledger state and its constructor MUST take no arguments.
The sNIGHT supply is not a cell: it is the wrapper's native NIGHT balance, which the ledger keeps.

### Circuits

A wrapper exports exactly these three provable circuits and no others:

```compact
export circuit shield(amount: Uint<64>, recipient: ZswapCoinPublicKey, nonce: Bytes<32>): ShieldedCoinInfo;
export circuit unshield(coin: ShieldedCoinInfo, recipient: Either<ContractAddress, UserAddress>): [];
export circuit unshieldToContract(coin: ShieldedCoinInfo, payee: ContractAddress): [];
```

#### `shield`

1. MUST revert if `amount` is zero.
2. MUST revert if `recipient` is the zero key. The zero key is the shielded burn address, so the NIGHT would be locked with no coin to return.
3. MUST revert if `nonce` is zero.
4. MUST call `receiveUnshielded(nativeToken(), amount)`.
5. MUST call `mintShieldedToken(domain, amount, nonce, left(recipient))` and return the resulting `ShieldedCoinInfo`.

`shield` mints to a wallet key only; it has no contract-recipient form.
The nonce is a caller argument and the wrapper stores none.

#### `unshield`

1. MUST revert unless `coin.color` equals the wrapper's color. The protocol-level receive does not check color, so this is the only thing that stops a coin of another token, or of another wrapper, from withdrawing this wrapper's NIGHT.
2. MUST revert if `coin.value` is zero.
3. MUST canonicalize `recipient` (zero the inactive branch of the `Either`), MUST revert if it names a contract, and MUST revert if the user address is zero.
4. MUST call `receiveShielded(coin)`.
5. MUST call `sendUnshielded(nativeToken(), coin.value, right(recipient))`.

`unshield` always takes a whole coin.
The caller funds a new output owned by the wrapper, of the value it wants to unshield, from its own sNIGHT in the same transaction, and passes that output's coin info as `coin`; a partial exit is therefore a wallet-side split whose change stays shielded with the holder.

#### `unshieldToContract`

1. MUST apply checks 1 and 2 of `unshield`.
2. MUST revert if `payee` is the zero address or the wrapper itself.
3. MUST call `receiveShielded(coin)`.
4. MUST call `sendUnshielded(nativeToken(), coin.value, left(payee))`.

The payee is expected to receive the NIGHT in the same call tree, typically because one of its own circuits made this call (for example a vault circuit that takes an sNIGHT coin, calls `unshieldToContract(coin, self)`, receives the NIGHT and credits the depositor).
The wrapper does not and cannot check that the payee has a circuit able to spend NIGHT.

#### What a wrapper MUST NOT have

- Any circuit that spends a shielded coin (`sendShielded`, `sendImmediateShielded`). The coins `unshield` receives stay owned by the wrapper and are never spendable again; this is how they leave circulation.
- Any circuit that sends NIGHT other than steps 5 and 4 above, or mints other than step 5 of `shield`.
- Any fee, rate, allow list, deny list, pause, owner, role, setter, `initialize` circuit or witness.

### Invariants

| Invariant | Why it holds |
| --- | --- |
| Wrapper NIGHT balance = sNIGHT ever minted − sNIGHT unshielded | `shield` receives exactly what it mints; each exit pays exactly the coin it receives |
| Every sNIGHT coin is backed one to one | Only this contract can mint its color, and only `shield` mints, for NIGHT received in the same call |
| No wrapper operation can invalidate another | No circuit reads or writes a ledger cell, so a transcript pins nothing a concurrent operation changes |
| Exits cannot be stopped | No authority exists after sealing, and no circuit takes any input but the coin and its payee |

The NIGHT balance is an upper bound on circulating sNIGHT: a coin sent to the shielded burn address, or lost with its key, leaves its NIGHT in the wrapper forever.

### Sealing

A contract's verifier keys are installed under its maintenance authority, and that authority can replace them.
A wrapper whose `unshield` key can be replaced has an administrator, whatever its source says.

A conforming deployment MUST be sealed: after all three verifier keys are installed, the deployer submits one `MaintenanceUpdate` holding one `ReplaceAuthority` that installs an empty committee with threshold 1 (at the next authority counter).
No set of signatures meets a threshold of one from an empty committee, so the ledger refuses every later maintenance update, including one that would install an authority again.
Storage, balance and installed circuits are unchanged by the seal.

A deployment MUST NOT be announced, listed or accepted as a wrapper before it is sealed.
A deployer SHOULD install the verifier keys of `unshield` and `unshieldToContract` before that of `shield`, so no NIGHT can enter before the exits exist.

Sealing is irreversible. A design change is a new deployment with a new color; holders move by unshielding at the old wrapper and shielding at the new one, which the old wrapper permits forever.

### Verifying a wrapper

A coin's color says which contract minted it, not what that contract does.
Before a wallet presents a color as sNIGHT, or a contract or SDK accepts it as backed NIGHT, the consumer MUST check, at a finalized block:

1. The contract's maintenance authority is an empty committee with a threshold of at least one.
2. The contract's operations are exactly `shield`, `unshield` and `unshieldToContract`, and their verifier keys are byte-identical to those of a published reference build of this MIP (see [Implementation](#implementation)).
3. The color equals `rawTokenType(domain, address)` for that address.

Check 2 is what binds the address to this specification; a deployment built from modified source, or with a different compiler version, has different keys and does not pass, and is a different token.
A contract that accepts sNIGHT MUST bind the wrapper address at its own deployment (for example as a sealed constructor parameter) and compare coin colors against the color derived from it, rather than take a wrapper address from a caller.

### Metadata

sNIGHT metadata is fixed by this MIP and is the same for every conforming wrapper:

| Field | Value |
| --- | --- |
| Name | `Shielded NIGHT` |
| Symbol | `sNIGHT` |
| Decimals | the decimals of NIGHT |

A wrapper emits no events and exposes no metadata circuit (see [Rationale](#why-no-events-and-no-metadata-circuits)).
Wallets SHOULD show the name and symbol only for a color that passes [verification](#verifying-a-wrapper), and SHOULD distinguish the sNIGHT of different wrappers.

### Client requirements

- The `shield` nonce MUST be fresh uniform randomness for every call. With a predictable nonce, an observer who knows the value and the color can test candidate recipient keys against the output commitment.
- A contract-minted output carries no coin ciphertext ([MIP-0011](./mip-0011-native-shielded-token.md#mint-circuit)), so the recipient's wallet does not find it by scanning. The returned `ShieldedCoinInfo` is the only copy: the caller MUST persist it before submitting and, when the recipient is another party, deliver it out of band. Shielding to one's own key and then making an ordinary Zswap transfer avoids the out-of-band step.
- A client SHOULD persist the `unshield` coin info (its nonce in particular) before submitting, so an interrupted submission can be recognized rather than repeated.

### Versioning

Until this MIP is Accepted it is versioned by its revision history.
After acceptance the specification is frozen: the token domain carries the version (`v1`), and any change to a circuit, a check or the domain is a new MIP that lists this one in `Replaces` and defines a new domain (`ShieldedNight:coin:v2`).
Deployed wrappers are sealed and unaffected by later versions.

## Rationale

### Why a wrapper and not a protocol feature

Native shielded NIGHT would be a ledger change, touching the value-balance rules and DUST generation.
The wrapper needs no network upgrade, exists today on public test networks, and does not obstruct a protocol-level path: if one arrives, holders unshield and this MIP is marked Obsolete.

### Why no administrator, and why sealing is part of the standard

The wrapper has no parameter that could need changing.
Every power one could add (pause, fee, upgrade, recovery) reduces to the ability to block exits or redirect the backing, and the value of a shared sNIGHT is that nobody has to evaluate an operator.
The same argument applies to the maintenance authority, which is why conformance is defined over the deployed contract's authority and verifier keys rather than over source code alone.

### Why no ledger state

An earlier iteration of the reference wrapper kept a `shieldedSupply` cell that all circuits read and wrote.
Every operation then pinned that cell in its transcript, so an operation proved against one supply failed at inclusion if any other landed first, and anyone could submit a minimal `shield` each block to make every other user's operation fail for the price of a fee.
The supply cell added nothing: a coin of the wrapper's color already proves its value was received, and the ledger refuses an unshielded contract spend above the balance.
Removing it makes wrapper operations independent of each other and of any contract that composes them.

### Why exits do not send the coin to the burn address

[MIP-0011](./mip-0011-native-shielded-token.md) burns by sending to `shieldedBurnAddress()`.
That standard serves issuers that also hold spendable coins and must distinguish a burn from a holding.
A wrapper holds nothing spendable: it has no circuit that spends a shielded coin and can never gain one, so a coin it has received is already out of circulation.
Skipping the send keeps each exit to one coin operation.
This is a deliberate difference from MIP-0011's burn circuits, and the reason the "MUST NOT spend shielded coins" rule is normative.

### Why two exit circuits

`unshield` refuses contract recipients because NIGHT sent to a contract that has no matching receive, or no circuit to spend it, is lost; the common exit should not be able to do that by a mistaken `Either` branch.
Contract payees are still needed: a vault or settlement contract that accepts sNIGHT must turn it into NIGHT inside one call tree, without the depositor first unshielding to a public address of their own.
A separate circuit makes that choice explicit and leaves the user-address exit and its proof unchanged.
A typed receiver interface (naming the payee's receiving circuit) would be stricter, but Compact cannot express it yet.

### Why no events and no metadata circuits

Everything a lifecycle event would carry is already public in the call's unshielded effects: the NIGHT input of `shield` (amount), and the NIGHT output and claimed spend of each exit (amount and payee).
In the reference build, adding events cost roughly 35,000 to 52,000 rows per circuit, moving all three circuits from k = 14 to k = 16 and each prover key from 22.6 MB to 90 MB.
For the same reason the wrapper does not emit a [MIP-0018](./mip-0018-on-chain-token-metadata.md) `TokenMetadata` event; its metadata is constant and is fixed here instead.
Whether a registry entry or a one-time metadata emission should be added is an open question for review.

### Why this token domain

`ShieldedNight:coin:v1` is the domain of the deployed reference wrappers.
[MIP-0021](./mip-0021-domain-separation.md) notes that the `domainSep` argument of `tokenType` is a token identifier rather than a hash domain separator in its sense, so its `mip-NNNN:` form is not required here.
Changing the string before acceptance (for example to `mip-xxxx:snight[v1]`) is possible and only changes which deployments conform.

### Alternatives considered

- **Relax `unshield` to accept contracts.** Rejected: it changes the plain exit for every holder (see above).
- **Let consuming contracts hold sNIGHT as a second backing.** Rejected in the reference vault: two backings break single-asset accounting and make the consumer's exits depend on the wrapper. `unshieldToContract` lets a consumer hold only NIGHT.
- **Conform to MIP-0011 as a gated issuer.** MIP-0011 requires metadata circuits, immutable metadata set at construction and burn-address sends, and leaves mint authorization to the consumer. A wrapper's "authorization" is payment of NIGHT in the same call and it has no constructor arguments; expressing it as a MIP-0011 profile would add state and circuits without changing behaviour. sNIGHT coins are nevertheless ordinary Zswap coins of a `tokenType` color, as MIP-0011's are.

## Path to Active

### Acceptance Criteria

- The simulator tests and build instructions are published beside the reference contract in [sommetlabs/mip-shielded-night](https://github.com/sommetlabs/mip-shielded-night), with a reproducible build whose verifier keys are listed in this MIP.
- A sealed deployment on a public Midnight test network with finalized `shield`, `unshield` and `unshieldToContract` transactions, and a second independent party reproducing the verifier keys and the [verification](#verifying-a-wrapper) checks against it.
- At least one wallet or SDK other than the reference SDK performing the verification and a shield/unshield round trip.
- An independent security review of the reference contract and of the sealing procedure.

### Implementation Plan

1. Publish the tests and the deployment and sealing tool beside the reference contract (see [Implementation](#implementation)).
2. Add the verifier-key fingerprints of the reference build, and the test-network wrapper address, to this document.
3. Review through the MIP process; settle the open questions (token domain form, metadata emission).
4. At Active, record the canonical wrapper address per network in this document. A mainnet deployment follows the [contract deployment rubric](../deployments/contract-deployment-rubric.md).

## Backwards Compatibility Assessment

Purely additive. No hard fork, no ledger, node, indexer or compiler change.
The wrapper uses `nativeToken`, `tokenType`, `receiveUnshielded`, `sendUnshielded`, `mintShieldedToken` and `receiveShielded` from the current Compact Standard Library; `unshieldToContract` relies on contract-to-contract calls as available on Ledger 9.
sNIGHT coins are ordinary Zswap coins and work with existing wallets, transfers and atomic swaps.

Wrappers deployed before this MIP (including earlier iterations of the reference wrapper, which kept a supply cell or emitted events) are sealed and keep working with their own artifacts; they have different verifier keys and different colors, and are not conforming wrappers.

## Security Considerations

- **Backing.** Solvency rests on three facts: only the wrapper mints its color, only `shield` mints, and each exit pays exactly the received coin's value. The color check in the exits is essential because the protocol-level receive does not validate color.
- **Verifier-key replacement.** An unsealed wrapper can be turned into anything by its deployer. Consumers MUST check the authority on chain, not a deployment record.
- **Look-alike wrappers.** Anyone can deploy a contract with the same circuit names and domain. Only the verifier-key comparison distinguishes a conforming wrapper; a consumer that skips it trusts the deployer.
- **Privacy is bounded by a public entry and a public exit.** `shield` reveals the amount and the shielding wallet's NIGHT inputs; the recipient is hidden in the commitment. Each exit reveals the amount and the payee, not which wallet held the coin. An exact amount that enters and leaves links the two ends: holders SHOULD split or merge with shielded self-transfers before unshielding and pay out to a fresh address. The anonymity set is the set of sNIGHT holders of one wrapper, which is a further reason to converge on one deployment per network.
- **Provers.** A remote proof server sees the recipient key and nonce of a `shield` and the coin of an exit.
- **Contract payees.** A payee with no circuit that spends NIGHT keeps it forever. `unshieldToContract` is the coin holder's own choice of payee and carries the same risk as sending NIGHT to any contract.
- **Lost coin info.** A dropped `ShieldedCoinInfo` strands the coin and its NIGHT.
- **DUST.** NIGHT held by the wrapper generates DUST for nobody, and sNIGHT cannot pay fees. An exit pays a new unshielded output that must be registered for DUST generation again. Holders give up DUST generation for as long as they hold sNIGHT, and wide adoption would remove that NIGHT from DUST generation network-wide; reviewers should weigh this.
- **Amount cap.** One `shield` mints at most 2^64 − 1 base units, the ledger's `shieldedMints` limit; larger amounts take several calls.
- **Composition.** The wrapper reads no state, so it cannot be made to fail by front-running. A caller composing `unshieldToContract` with its own stateful circuit is exposed to its own contention, not the wrapper's.

## Implementation

The reference wrapper is a single Compact contract (language 0.25 or later, built with Compact 0.36.1 for Ledger 9) of three circuits and no ledger declarations.
All three circuits measure k = 14 (9,806, 9,983 and 9,941 rows) with prover keys of about 22.6 MB each; the coin operations bring a 12,547-row lookup table, so they cannot go below k = 14.

It has been deployed and sealed on Midnight preprod at `78eff04206a022bfbfbbd8064bc175f4d9f4d84b613aa7c6d0e9ea83db851f52` (sealed at block 3,565,299), where `shield` and `unshield` finalized on 25 November 2026 and `unshieldToContract` was exercised through a share vault's shielded deposit.

The complete contract source is published by Sommet Labs at [sommetlabs/mip-shielded-night](https://github.com/sommetlabs/mip-shielded-night) under the MIT licence: `contracts/ShieldedNight.compact` and the three small modules it imports (the coin domain, the user-address destination rule and `Either` canonicalization).
The simulator tests, the deployment and sealing tool and the verifier-key fingerprints of the reference build will be added to that repository before this MIP is proposed.
No Midnight component needs modification.

## Testing

- **Simulator tests** for every revert in the specification (zero amount, zero recipient, zero nonce, wrong color, zero-value coin, contract recipient in `unshield`, zero user address, zero payee, payee equal to the wrapper), for the exact public effects of each circuit, and for the backing invariant over sequences of operations.
- **Budget gate**: the build fails if any circuit exceeds k = 14.
- **Funded acceptance** on a local network and a public test network: deploy with the exits installed first, seal, check that a second seal and any other maintenance update are refused, `shield`, `unshield`, balance back to zero, and `unshieldToContract` composed with a receiving contract in one call tree.
- **Concurrency**: several accounts shielding and unshielding in one block all succeed.
- **Verification**: the three checks of [Verifying a wrapper](#verifying-a-wrapper) pass against the reference deployment and fail against an unsealed deployment and against a build with modified source.

## References

- [MIP-0001: MIP Process](./mip-0001-mip-process.md)
- [MIP-0004: Fungible Token Standard with UTXO Conversion Extensions](./mip-0004-fungible-token-standard-with-utxo.md)
- [MIP-0011: Native Shielded Token Standard](./mip-0011-native-shielded-token.md)
- [MIP-0014: Native Unshielded Token Standard](./mip-0014-native-unshielded-token.md)
- [MIP-0018: On-Chain Token Metadata Emission](./mip-0018-on-chain-token-metadata.md)
- [MIP-0021: Domain-Separation Convention](./mip-0021-domain-separation.md)
- [Token standards discussion #142](https://github.com/midnightntwrk/midnight-improvement-proposals/discussions/142)
- [Midnight docs: Tokens](https://docs.midnight.network/tokens), [Zswap](https://docs.midnight.network/concepts/zswap), [The Compact Language](https://docs.midnight.network/compact)

## Acknowledgements

The authors of MIP-0011 and MIP-0014, whose standards define the two token forms this wrapper connects.

## Copyright Waiver

All contributions (code and text) submitted in this MIP must be licensed under the Apache License, Version 2.0.
Submission requires agreement to the Midnight Foundation Contributor License Agreement, which includes the assignment of copyright for your contributions to the Foundation.
