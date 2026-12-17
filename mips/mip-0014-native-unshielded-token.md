---
MIP: "0014"
Title: Native Unshielded Token Standard
Authors:
  - Jay Albert (@JAlbertCode)
Status: Proposed
Category: Standards
Created: 2026-07-14
Requires: MIP-0018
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

This MIP specifies a standard for native unshielded tokens on Midnight: fungible assets that live as protocol-level unshielded UTXOs, publicly valued and owned by a `UserAddress`. The defining property is that the issuing contract is an issuer, not a custodian. A contract is required to bring a token into existence, because minting is a contract circuit and a token's color is bound to the minting contract's address by `tokenType`. Holding, transfer, receipt, balance inspection, and burning require no contract at all: they are native ledger operations authorized by the owner's signature, with no requirement that a recipient has ever interacted with the issuer. Once minted, a coin never needs its issuer: it moves peer-to-peer for the rest of its life.

The standard specifies:

- how a conforming token derives its color;
- how new supply is minted at the single contract-bound point;
- how value moves natively between holders;
- how a token publishes its name, symbol and decimals, once, through [MIP-0018](https://github.com/midnightntwrk/midnight-improvement-proposals/blob/main/mips/mip-0018-on-chain-token-metadata.md);
- the getters through which other contracts read its color and decimals;
- how a token is burned natively; and
- how supply is accounted for from public ledger data.

It is the transparent sibling of [MIP-0011](https://github.com/midnightntwrk/midnight-improvement-proposals/blob/main/mips/mip-0011-native-shielded-token.md) (native shielded tokens). It deliberately does not cover multi-token issuers, authorization, transfer mediation, post-issuance controls, or conversion between unshielded and shielded representations, each of which lives elsewhere (see [Out of Scope](#out-of-scope)).

## Motivation

Midnight's token-standards effort is organized around six token types ([Discussion #142](https://github.com/midnightntwrk/midnight-improvement-proposals/discussions/142)): shielded native, unshielded native, shielded contract, unshielded contract, and two hybrid types. [MIP-0011](https://github.com/midnightntwrk/midnight-improvement-proposals/blob/main/mips/mip-0011-native-shielded-token.md) specifies the native shielded type and [MIP-0004](https://github.com/midnightntwrk/midnight-improvement-proposals/blob/main/mips/mip-0004-fungible-token-standard-with-utxo.md) an account-based contract token. This MIP fills the native unshielded type, whose canonical example is NIGHT: the [docs](https://docs.midnight.network/tokens) classify NIGHT as an unshielded token, transparent and UTXO-based. NIGHT itself is the protocol's built-in token and is not issued through this standard, but its shape is the shape this standard generalizes for issued assets.

The protocol already supports these tokens directly. `mintUnshieldedToken` mints a coin of a contract-derived color to a `UserAddress`, and a holder spends an unshielded UTXO at the ledger layer under their own signature. What is missing is an agreed convention for how an issued token derives its color, mints, and declares itself, so that wallets, indexers, and bridges recognize and handle it uniformly. Without that, every issuer rebuilds the surface differently and the tokens are not portable.

The distinction from the other token standards is not whether a contract is used to mint. All three use a contract to mint, because minting is always a contract circuit. The distinction is how long the contract stays in the loop after that:

- MIP-0004 (contract token): the contract is the token's home. Balances live in its Map, and every transfer within the Map is a contract call; its conversion circuits can move a balance out as UTXOs and absorb them back, so tokens leave and return through the contract.
- MIP-0011 (native shielded token): the contract mints and burns, then steps out. The coin lives as a shielded Zswap UTXO and moves peer-to-peer with no contract.
- This standard (native unshielded token): the contract mints and publishes metadata, then steps out. The UTXO is publicly valued and owned by a `UserAddress`, and even burning needs no contract.

This is the property [Discussion #142](https://github.com/midnightntwrk/midnight-improvement-proposals/discussions/142) asked for directly: value must move to a recipient known only by `UserAddress`, with neither party first transacting with a contract. A standard that required a contract round trip to recognize or transfer a token would just be describing a contract token, which MIP-0004 already covers.

This proposal follows MIP-0011's native-token structure and its single-token (Fungible) profile, adapted to public values. For metadata it defers to MIP-0018, so every conforming token is discovered the same way as every other contract-issued token.

## Specification

The key words MUST, MUST NOT, SHOULD, SHOULD NOT and MAY are to be interpreted as described in [RFC 2119](https://www.rfc-editor.org/rfc/rfc2119).

### Terminology

- **Native unshielded token**: a class of unshielded UTXOs sharing one color, whose lifecycle is native to the ledger except for issuance (minting and publishing metadata), which goes through its contract.
- **Color**: the 32-byte value `tokenType(domain, contractAddress)` per the [Compact Standard Library](https://docs.midnight.network/compact); the ledger's token type is this value together with its kind. Only the contract at `contractAddress` can mint coins of its colors.
- **Domain (`domain`)**: the 32-byte value that, with the issuer's address, derives the token's color: the `domainSep` of [MIP-0018](https://github.com/midnightntwrk/midnight-improvement-proposals/blob/main/mips/mip-0018-on-chain-token-metadata.md). Despite the standard library calling this parameter a domain separator, it is a token identifier, not a domain separator in the sense of [MIP-0021](https://github.com/midnightntwrk/midnight-improvement-proposals/blob/main/mips/mip-0021-domain-separation.md): `tokenType` applies its own separator internally. Any stable 32 bytes the issuer chooses is valid, such as `pad(32, "acme:gold")`.
- **`UserAddress`**: a user public key address. At the Compact layer it is `struct UserAddress { bytes: Bytes<32>; }`. The ledger derives it by hashing the owner's verifying key: a Schnorr key directly, or an ECDSA key under the `midnight:ecdsa:` prefix ([MIP-0003](https://github.com/midnightntwrk/midnight-improvement-proposals/blob/main/mips/mip-0003-ecdsa-support.md)). Wallets present it Bech32m-encoded with the `mn_addr` human-readable prefix and, except on Mainnet, a network identifier.
- **Issuer contract**: the contract that issues a token: it fixes the token's domain and decimals at deployment, for example in `sealed` fields, mints the token's supply and publishes its metadata. An issuer issues one unshielded token. Holders never need it.
- **Fixed-supply issuer**: a [frozen](#maintenance-authority) issuer that has exactly one minting circuit, which can succeed at most once, and whose only maintenance update, if any, did nothing but replace its authority. Any other issuer is **mintable**.

### Token Lifecycle

A conforming token needs its contract only to mint supply and to publish its metadata. Other contracts may also read its color and decimals from it, read-only (see [Metadata and Discovery](#metadata-and-discovery)). Holding, transferring, receiving, checking balances, and burning happen natively, with no contract involved. The contract is an issuer, not a custodian: no holder needs it to hold or move their tokens.

Contract-bound, at issuance: **mint** and **publish metadata** (see [Metadata and Discovery](#metadata-and-discovery)). Minting is always a contract circuit, `mintUnshieldedToken`, and the color it produces is `tokenType(domain, contractAddress)`, so a color can only originate from the contract whose address derives it. There is no contractless mint. A fixed-supply token mints its whole supply once, at issuance; a mintable token calls back for each later mint.

Contract-free, after issuance:

- **Transfer.** A holder spends unshielded UTXOs of the color and produces outputs to recipient `UserAddress` values, authorized by the holder's signature. No issuer interaction by sender or recipient.
- **Receipt.** A recipient detects an incoming UTXO by scanning the public ledger. No registration, no out-of-band coin delivery.
- **Balance.** Any party reads a color's balance from public ledger state.
- **Burn.** A holder spends a UTXO to an unspendable address (see Burn); the issuer is not involved.

A contract MAY also hold these tokens like any user, for example a DeFi contract, or a treasury, which can follow [MIP-0012](https://github.com/midnightntwrk/midnight-improvement-proposals/blob/main/mips/mip-0012-native-asset-custody.md) for single-account custody. That is an application choice, never a precondition for another party to hold or move the token.

### Color and the Issuer

A conforming token's color MUST be `tokenType(domain, issuerAddress)`, and every unshielded coin its issuer mints MUST use that domain, so an issuer issues one unshielded token. A coin's color never changes once minted, because it is a pure function of the domain and the issuer's address. Wallets and indexers MUST identify a token by its color together with its kind (see below), on its network; `name` and `symbol` are metadata and MUST NOT be used for identity or equality (MIP-0018's symbol grouping, which is presentation only, is unaffected).

The ledger stores a token type as the 32-byte hash together with its kind. A shielded mint by the same issuer under the same domain produces the same 32 bytes; the ledger keeps the two in separate pools by kind, and MIP-0018 treats them as separate token identities (kind 1 and kind 2). A consumer therefore identifies a native unshielded token by its color and its kind, never by the 32 bytes alone.

### Issuance

Every circuit by which an issuer mints unshielded coins follows the rules below, shown on the module function `_mint`, which uses the issuer's domain:

```typescript
export circuit _mint(
  recipient: Either<ContractAddress, UserAddress>,
  amount: Uint<64>
): Bytes<32>
```

1. MUST revert if `recipient` is a zero address (the selected side of the `Either` is all zeroes) or `amount` is 0.
2. MUST revert unless the token's metadata event (see [Metadata and Discovery](#metadata-and-discovery)) has already been emitted.
3. MUST call `mintUnshieldedToken(domain, amount, recipient)`.
4. MAY emit the standard `UnshieldedMint { domainSep: domain, tokenType: color, amount }` event, which, if emitted, MUST carry the domain, the color and the amount minted. The mint effect in the transaction transcript is authoritative and is what MIP-0018 indexers use, so the event is a convenience; wallets, indexers and explorers MUST NOT rely on it in place of the mint effect.

`_mint` is a module-level building block, as in MIP-0011: in Compact, a module's `export` makes it available to the contract that imports the module, not callable on the deployed contract. An issuer's minting circuits usually follow rules 1 to 4 by calling `_mint`; they (for example `mint`, or a one-shot `mintSupply`) are the issuer's own, and their names and signatures are illustrative.

An unshielded mint is publicly valued: recipient, color, and amount are visible, and the recipient's wallet detects the UTXO by scanning. A wallet recipient is `right<ContractAddress, UserAddress>(address)`. A contract recipient is `left<ContractAddress, UserAddress>(address)`; the ledger then requires that contract to receive the coin, for that amount, in the same intent and the same part, guaranteed or fallible, so minting to a contract needs that contract's cooperation.

A **fixed-supply** issuer mints its entire supply in a one-shot circuit that runs once after deployment, and has no other way to mint. The mint runs after deployment because a constructor cannot mint: the contract has no address until it is deployed. Whoever first calls the one-shot circuit decides the whole supply, so it SHOULD take its recipients and amounts from the contract, such as values set by the constructor, or else be restricted to the deployer.

A **mintable** issuer exposes a minting circuit that calls `_mint` after deployment. Whether that mint is open to anyone or restricted is the issuer's choice (see [Authorization](#authorization)).


#### Authorization

Who may mint or publish metadata is the issuer's choice; this standard does not restrict it. `_mint` carries no authorization of its own, and an issuer that wants to restrict minting composes an access-control policy over it. Open minting is a valid configuration, not an oversight: it suits tokens like a community faucet or a game currency anyone can mint. MIP-0011 requires an issuer to gate its mint and burn circuits; this standard does not, because every unshielded mint is public and supply is exact from ledger data. A restriction holds only if the circuit enforces it (see [Open issuance](#open-issuance)), and whether minting is open is checked as [Mint policy](#mint-policy) describes.

### Transfer

Transfer is a native ledger operation, not a circuit in this standard. A holder spends unshielded UTXOs of the color and produces outputs to one or more recipient `UserAddress` values, authorized by the holder's signature, Schnorr or ECDSA. The issuer is not involved and the recipient need not have interacted with it. The holder still pays the transaction fee in DUST, generated from NIGHT they hold or provided by another party that balances the transaction; the issuer has no part in it.

A conforming wallet MUST be able to construct a transfer given only the color, the amount and the recipient `UserAddress`. The standard introduces no contract-derived per-user account identifier; doing so would add an address the wallet must track and force both parties through the contract before value could move. Because the transfer is a native UTXO spend, one transaction MAY pay several recipients via multiple outputs. That is a property of the ledger transaction model, not an interface defined here.

### Burn

Burning removes coins from circulation permanently, and it is a native operation, not a contract circuit: a holder burns by spending a UTXO to an unspendable address, the all-zeroes `UserAddress` (32 zero bytes). A `UserAddress` is a hash of its owner's verifying key, and no Schnorr or ECDSA key is known to hash to 32 zero bytes, so no signature can authorize a spend. This is an ordinary transfer whose destination happens to be unspendable; the issuer is not involved.

A burned coin stays in the UTXO set as an output to the all-zeroes `UserAddress` that can never be spent. A native burn runs no contract code, so it emits no event; indexers identify burns as outputs of the color to that address (see Supply). Wallets, indexers and explorers MUST NOT count Compact's `UnshieldedBurn` event as a burn, or its `UnshieldedSpend` and `UnshieldedReceive` events as transfers or balance changes, since any contract can emit them for any color. Tools that total a color's balances SHOULD exclude outputs to the burn address. Wallets SHOULD show the all-zeroes `UserAddress` as the burn address and ask for explicit confirmation before sending to it, rather than refusing it, so a defaulted address cannot destroy coins unnoticed.

The standard library has no unshielded burn address: `shieldedBurnAddress()` returns `Either<ZswapCoinPublicKey, ContractAddress>`, so it cannot be passed to `sendUnshielded`, which takes `Either<ContractAddress, UserAddress>`. Compact already defines a standard `UnshieldedBurn` event for coins sent to "the burn address" without defining that address. This standard therefore uses the all-zeroes `UserAddress`, and it stays a burn address permanently. If the standard library later defines a canonical unshielded burn address, a new MIP can adopt it, and burns to the all-zeroes address still count. A burned coin remains a permanent, unspendable entry in the UTXO set; removing it would need a ledger change and is out of scope.

### Metadata and Discovery

A token's on-chain footprint is colored UTXOs; the color is a 32-byte hash, not a name. Metadata is how a wallet shows the token by name, so every conforming token publishes it.

**One event.** An issuer MUST emit exactly one MIP-0018 metadata event with `kind` 2 (unshielded UTXO), naming its token's `domain` as `domainSep`, no later, in MIP-0018's execution order, than the token's first mint (rule 2 of [Issuance](#issuance) puts it first within a call), and every later call that would emit another MUST revert. Any event under MIP-0018's event name, of any version, that names kind 2 in its version's format counts, including one whose records consumers reject. After it, the token MUST have a usable `name`, `symbol`, `decimals` and `standards`, with `standards` listing `mip-0014`, and, if it has a usable `image`, a usable `image_sha256`, so the logo cannot change. Other MIP-0018 fields are optional, and all of them share the event's one 256-byte payload.

Listing `mip-0014` in `standards` claims that the token is a native unshielded token under this MIP: holders transfer and burn it as plain unshielded UTXOs, with no call to the issuer. Like any `standards` entry, it is a claim, not proof of conformance.

A wallet or explorer that has never seen the issuer finds a color's metadata through MIP-0018's lookup, with no registry and no need to run the issuer's code. The derivation and lookup rules are MIP-0018's; this MIP does not restate or alter them.

**Permanence.** A token's metadata is fixed by its one event. Consumers need nothing beyond MIP-0018: the values they apply are the ones the token was published and distributed with. A token that needs a new name or new decimals is a new token, from a new issuer. The guarantee rests on the issuer's circuits, so it holds while no maintenance authority can add a circuit that publishes again (see [Maintenance authority](#maintenance-authority)). Throughout this MIP, a publish or a mint counts only if its part of the transaction took effect (see [Supply](#supply)).

**Publishing circuit.** A constructor cannot emit events, so an issuer publishes from a circuit called after deployment, conventionally `publishMetadata()`. Whoever can call it first decides the token's metadata for good, so it SHOULD take its values from the contract rather than from the caller, or else be restricted to the deployer or another authorized party.

**Getters.** Contracts can call another contract's circuits but cannot read its events, so an issuer MUST expose two of MIP-0011's getters, with MIP-0011's signatures:

```typescript
export circuit tokenColor(): Bytes<32>
export circuit decimals(): Uint<8>
```

`tokenColor()` returns `tokenType(domain, kernel.self())`, so a contract that holds a reference to the issuer can send and receive the token's coins. `decimals()` returns the token's decimals, fixed at deployment as in MIP-0011, and the token's `decimals` after its metadata event MUST equal them, so a contract can convert or compare amounts across tokens with the decimals wallets show. Each getter MUST be callable from another contract. Using MIP-0011's signatures lets a contract on MIP-0011's single-token profile conform to both standards, and lets one call serve shielded and unshielded tokens. Wallets read metadata from MIP-0018 and supply from the ledger, not from getters. This standard defines no `name()` or `symbol()` getters: they would return `Opaque<"string">`, which a contract can only store, pass on or compare, and names are not identity.

### Supply

Because unshielded values are public, supply is exact from ledger data:

- **Issued**: the sum of the color's unshielded mint effects. A shielded mint under the same domain has the same color but is a different kind (see Color and the Issuer).
- **Burned**: the sum of the color's outputs to the burn address (see Burn), plus any surplus of the color. A transaction's surplus is what it takes in of the color as unshielded value (coins it spends, unshielded coins it mints, and unshielded coins contracts send out) beyond what it puts out (new unshielded coins, and unshielded coins contracts receive); shielded value with the same 32 bytes never counts. The ledger accepts a surplus, and no output or contract balance receives it, so it leaves circulation.
- **Outstanding**: issued minus burned. Equivalently, the color's live UTXOs other than burn outputs, plus the color's balance in each contract: unshielded coins a contract receives are held in the balance the ledger keeps for that contract, not as UTXOs. A balance a contract tracks in its own state, such as MIP-0012's mirror, is not used.

Each count includes only the parts of a transaction that took effect: its guaranteed part, and each fallible segment that succeeded. A wallet, indexer or explorer that reports a token's supply MUST compute it this way. Wallet balancing adds change outputs, so in practice a surplus comes only from a transaction built to leave one. Outstanding supply includes coins whose owners have lost their keys, which no one can tell apart from idle coins.

### Conformance

An **issuer** conforms if:

1. Its token's color is `tokenType(domain, issuerAddress)`, and every unshielded coin it mints uses that domain.
2. Every circuit by which it mints unshielded coins follows the rules of [Issuance](#issuance).
3. It emits its token's metadata event, and refuses a second one, as [Metadata and Discovery](#metadata-and-discovery) specifies.
4. It exposes `tokenColor()` and `decimals()` as [Metadata and Discovery](#metadata-and-discovery) specifies.

Items 1 and 3 also cover the issuer's on-chain history: its mints and its metadata events. Otherwise the items describe its current circuits, which an issuer that keeps a maintenance authority can change (see [Maintenance authority](#maintenance-authority)). A **conforming token** is one whose issuer conforms.

Holding, transfer, receipt, balance inspection, and burning of a conforming token then need no interaction with its issuer, since they are native ledger operations.

A **wallet or indexer**, explorers included, conforms if:

1. It identifies tokens by color and kind on their network, never by `name` or `symbol`.
2. A wallet can build a transfer from the color, the amount and the recipient `UserAddress` alone.
3. It never treats Compact's `UnshieldedMint`, `UnshieldedBurn`, `UnshieldedSpend` or `UnshieldedReceive` events as mints, burns, transfers or balance changes, and if it reports supply, computes it as in the Supply section.

### Versioning

Until this MIP is Accepted, it is versioned by its revision history. After acceptance, a substantive change to it requires a new MIP that lists this one in `Replaces`.

### Out of Scope

The following are deliberately not covered by this standard:

- **Authorization.** Whether minting or publishing is open or restricted is left to the issuer (see [Authorization](#authorization)). A standard mechanism for restricting issuance is expected to be its own proposal.
- **Multi-token issuers.** A contract that issues several unshielded tokens, as MIP-0011's Family profile allows for shielded tokens, is left to an extension of this standard. Its tokens still move natively and can publish MIP-0018 metadata, but do not list `mip-0014`.
- **Transfer mediation and post-issuance controls.** Pause, freezing holders' coins, clawback, and transfer restrictions are not representable once a user holds a coin; they depend on protocol capabilities under separate discussion ([MPS-0013](https://github.com/midnightntwrk/midnight-improvement-proposals/blob/main/mps/mps-0013-zswap-business-logic.md), [MPS-0021](https://github.com/midnightntwrk/midnight-improvement-proposals/blob/main/mps/mps-0021-phase2-contract-to-contract.md)).
- **Pairing with a shielded representation.** Moving value between unshielded and shielded forms needs a lock/unlock or burn/mint mechanism and belongs in its own proposal.
- **Balances, allowances, and batch-transfer circuits.** These belong to the account model that [MIP-0004](https://github.com/midnightntwrk/midnight-improvement-proposals/blob/main/mips/mip-0004-fungible-token-standard-with-utxo.md) covers, not to a native bearer token.

## Rationale

### Why the standard is built around native movement rather than an issuer balance

The protocol binds only supply operations to a contract, through `tokenType`; transfer, receipt, and balance are native. A standard could still route these through the issuer for convenience, but doing so would recreate the account model of MIP-0004 and forfeit the one thing this token type offers: a token that behaves as a bearer instrument, moving between holders with no dependency on the issuer being live, cooperative, or even still deployed. Building on the native operations preserves that property; building on an issuer balance would discard it.

### Why one token per issuer

[MPS-0021](https://github.com/midnightntwrk/midnight-improvement-proposals/blob/main/mps/mps-0021-phase2-contract-to-contract.md) describes contract-to-contract use in which a DEX holds a reference to each token's contract and calls the token's circuits. With one token per issuer, that reference names exactly one token, and its getters need no domain argument, as in MIP-0011's single-token (Fungible) profile. A contract that creates tokens as it runs, such as a DEX issuing a share token per pool, cannot deploy a contract per token and needs several tokens in one contract; MIP-0011's Family profile serves that case for shielded tokens. An extension can add it here later and every single-token issuer stays conforming, while narrowing the standard after tokens were issued would not.

### Why supply comes from the ledger, not the contract

The contract never sees a burn or a lost key, so it can count only what it mints. The ledger sees everything else: mints, burn outputs, and contract balances are all public, so issued, burned and outstanding supply are exact from indexed data. The shielded case in MIP-0011 cannot do this, because its values are hidden.

### Why burn is native here but a contract circuit in MIP-0011

[MIP-0011](https://github.com/midnightntwrk/midnight-improvement-proposals/blob/main/mips/mip-0011-native-shielded-token.md) exposes burn circuits: with `_burn` a holder pays a coin into the issuer, which destroys it in the same transaction, and `_burnFromContract` burns coins the issuer already holds. An unshielded holder needs no circuit for this: spending to an unspendable address burns the coin natively, so this standard defines no burn circuit and the issuer stays out of the token's movement after minting. The trade-off is that the contract cannot count burns, which is why burned supply is read from the ledger's burn outputs rather than an on-chain counter.

### Why metadata uses MIP-0018 events

A token's identity, issuance and movement do not depend on metadata, but wallets do: a token they cannot name is shown as a 32-byte hash, so every conforming token publishes its name, symbol and decimals. It does so through MIP-0018, which already solves discovery for every contract-issued token: indexers derive a color from the public mint effect, so the binding between a color and its issuer is computed rather than claimed, and the issuer's own events are the only source that can speak for it. Defining a separate mechanism here would split wallets' discovery path by token standard. Getters are for contracts, which can call another contract's circuits but cannot read its events; `tokenColor()` and `decimals()` serve them, but `Opaque<"string">` names and symbols do not, so the standard defines no name or symbol getters.

### Why metadata is published once

Wallets identify a token by its color, but holders recognize it by its name and logo and read every balance through its decimals. An issuer that could rename a token after distributing it could give it a known asset's name, and one that could change its decimals would change every balance shown. Neither helps a holder. ERC-20 tokens usually work the same way: name, symbol and decimals are set at deployment, and a rebrand is a new token. One event before the first mint is the simplest form of that rule: there are no corrections, partial publications or deletions to order, and every consumer that applies MIP-0018 shows the same values. The rule binds issuers, not consumers. It holds while the issuer cannot publish again; an issuer that keeps a maintenance authority could add a circuit that does, which is one reason wallets show whether an issuer can be updated. The cost is that a mistake in the event, or an `image` link that stops working, cannot be fixed, so an issuer checks its metadata on a test network first.

### Alternatives considered

- Modeling the token as a MIP-0004 contract-Map balance. Rejected: transfers within the Map are contract calls, and native movement needs a contract call to convert first, which defeats the purpose of a native token.
- An off-chain metadata registry keyed by color, with a wallet-side derivation check. Superseded by MIP-0018, which provides the same verifiable binding from public mint effects without a registry.
- Allowing corrections before the first mint. Rejected: no one holds the token yet, but each correction adds states (partly published, deleted) that issuers must guard against and tests must cover, for mistakes an issuer avoids by checking on a test network.
- Having consumers ignore metadata published after a token's first mint, as MIP-0018 allows a token standard to require. Rejected: every wallet and indexer would need a rule for this one standard, a consumer that skipped it would show the token differently from one that applied it, and it would only add protection for tokens whose issuer can still be updated or does not conform, both of which a wallet can see from the issuer's authority and circuits.
- Requiring `domain` to follow the MIP-0021 separator form. Rejected: `tokenType` already supplies its own separator, a `[vN]` suffix would invite changes that split a token into two colors, and the form would rule out digests as identifiers.

## Path to Active

### Acceptance Criteria

- A reference implementation covering fixed-supply and mintable issuers, with a test suite that passes the Unit Tests and, with both issuers deployed on Preview or Preprod, the Contract-free transfer, Burn, Failed segment, Supply accounting and Frozen issuer tests.
- A reference script that computes a conforming token's issued, burned and outstanding supply from public ledger data as [Supply](#supply) defines, and passes the supply checks of the Burn, Failed segment and Supply accounting tests.
- A wallet and an indexer, each independent of the reference implementation: the wallet passes the Contract-free transfer test and all checks of the Wallets and indexers test, and the indexer passes the supply checks of the Burn, Failed segment and Supply accounting tests and all checks of the Wallets and indexers test.
- A conforming token deployed on Mainnet.

### Implementation Plan

1. Land the reference native unshielded token module and the fixed-supply and mintable example issuers, with MIP-0018 metadata emission.
2. Add unit and simulator coverage for all behaviors including revert cases, then validate on Preview or Preprod.
3. Add the supply-reporting script.
4. Test at least one independent wallet and indexer against the wallet and indexer integration tests.
5. Deploy a conforming token on Mainnet.

## Backwards Compatibility Assessment

Purely additive: a new convention over existing primitives. It requires `mintUnshieldedToken` and `tokenType`, both in the Compact Standard Library, and event emission, which the ledger and Compact support since ledger 9. It does not conflict with MIP-0004, MIP-0011, MIP-0012, or MIP-0018; the token standards target different models and can coexist. Passages of MIP-0018 that describe MIP-0014 refer to an earlier revision: this revision defines no `name()` or `symbol()` getters, requires every token to publish its name and symbol through MIP-0018 events, and so requires a publishing circuit; it also limits an issuer to one token and requires `tokenColor()` and `decimals()`. A token minted before its kind-2 metadata was published, such as one issued before ledger 9, cannot conform, and SHOULD NOT list `mip-0014` if it adds metadata later. Tokens issued here are ordinary unshielded UTXOs and interoperate with existing wallets and tooling that handles unshielded coins, whichever signature scheme their owners use.

## Security Considerations

### Open issuance

An issuer's minting and publishing circuits carry no authorization unless the issuer adds it (see [Authorization](#authorization)). An ungated minting circuit that can run repeatedly gives the token unlimited supply, and an ungated publishing circuit lets whoever calls it first set the token's metadata. A restriction holds only if the circuit enforces it from values the proof binds, such as knowledge of a secret checked against ledger state. One based on `ownPublicKey()` restricts nothing: it is a witness the caller supplies, not bound to the proof.

### Color collisions and mint-first impersonation

Identity rests on `tokenType(domain, contractAddress)`. On one network, distinct issuers cannot produce the same color without a hash collision. A contract's address is a hash of its deploy, with no network id, so anyone can replay an issuer's deploy on another network and mint its colors there; this is why identity includes the network. The realistic attack is impersonation by metadata: an attacker deploys their own contract and mints a token whose `name`/`symbol` claims to be a known asset. Its color derives from the attacker's address, not the genuine issuer's, so it is a different token, and an attacker's own contract cannot mint the genuine color: only the genuine issuer's circuits can, under its mint policy. MIP-0018 binds every metadata event to the contract that emitted it, so an attacker can only describe their own token, and since a conforming token's metadata is published once, before its first mint, it cannot take a known asset's name or logo after it has been distributed. Listing `mip-0014` in `standards` does not show that a token conforms, so a holder relies on this only after checking the issuer as [Mint policy](#mint-policy) and [Maintenance authority](#maintenance-authority) describe. Which issuer is canonical for a brand is a trust decision for wallets and lists, not something the token can establish.

### Maintenance authority

A deployed contract can carry a maintenance authority: a committee of keys and a signature threshold. Enough committee signatures to meet the threshold can insert or remove circuits and replace the authority itself. An issuer that keeps an authority can later add circuits that mint, publish new metadata or change stored values such as the decimals, so fixed supply, metadata and decimals hold only while no authority can update the contract.

A contract is **frozen** when its authority has an empty committee and a threshold of at least 1. The ledger accepts only signatures from committee members and rejects an update with fewer signatures than the threshold, so no update can then succeed. A threshold of 0 is the opposite: an update with no signatures meets it, so anyone can update the contract. By definition, a fixed-supply issuer is frozen and has made at most one maintenance update, which only replaced its authority, so its circuits remain the ones it was deployed with. The ledger's default authority is already frozen, so a contract deployed with it needs no update; deployment tooling that adds an authority needs the freeze. Maintenance updates are public, so anyone can check this. The deployer of an issuer meant to be fixed-supply SHOULD freeze it right after deployment, since until then the authority can still change it. The authority is public in contract state, so wallets SHOULD show whether a token's issuer can still be updated.

### Mint policy

This standard does not declare a token's mint policy (fixed, capped or open) in metadata or through a getter, because a declaration is a claim the standard cannot enforce. What a holder can check is public: whether the issuer has, or has used, a maintenance authority, and whether its circuits' verifier keys and the state it was deployed with match an issuer implementation the holder trusts, such as an audited fixed-supply example. Every circuit must match, since any of them could mint, and so must the deployed state, since a deployment carries a state the constructor does not prove. Where an implementation compiles the token's own values, such as its metadata, into a circuit, the holder compiles the audited source with those values and the same compiler version, and compares the keys.

### No post-issuance control

Once minted, coins are unconditionally transferable bearer instruments: no pause, freezing of holders' coins, clawback, or transfer restriction at this layer, which is the direct consequence of the contract-free transfer model. A compliance-bound issuer should treat this standard as a phase-one primitive and track the custom-spend-logic work (MPS-0013, MPS-0021) for restrictions that survive user custody.

### Privacy expectations

Native unshielded tokens are public by design: balances, transfers, and ownership by `UserAddress` are visible on-chain. This standard makes no privacy guarantee for this quadrant. Wallets SHOULD make this clear, particularly for assets mirrored from another chain whose users may carry different assumptions, and for any asset that also has a shielded representation, where users may not realize the unshielded side is fully transparent.

## Implementation

### Components

1. Compact modules: a core native unshielded token module (domain, mint, MIP-0018 metadata and getters) and two example issuers, fixed-supply and mintable, that compose it.
2. In-memory simulators and unit tests exercising the circuits.
3. No protocol or language changes are required; the standard is a convention over primitives already in the Compact Standard Library.

A reference implementation exists at <https://github.com/JAlbertCode/example-mip-0014>; its README states the toolchain versions it is tested with. Common deployment tooling gives every new contract an authority holding one signing key, which it generates or the deployer supplies, with threshold 1, so the deployer of the reference fixed-supply issuer freezes it in a separate transaction right after deployment, replacing the authority with an empty committee and threshold 1. That is the issuer's only maintenance update.

### Dependencies

- Compact Standard Library: `mintUnshieldedToken`, `tokenType`, and the standard `Misc` event (and optionally `UnshieldedMint`).
- [MIP-0018](https://github.com/midnightntwrk/midnight-improvement-proposals/blob/main/mips/mip-0018-on-chain-token-metadata.md), which builds on [MIP-0002](https://github.com/midnightntwrk/midnight-improvement-proposals/blob/main/mips/mip-0002-public-contract-log-emission.md) events.

## Testing

### Unit Tests

- Construction: no circuit can change the issuer's domain or decimals, and every minting circuit uses the domain; a second call to a fixed-supply issuer's one-shot circuit reverts, and it has no other minting circuit.
- `_mint`: returns a color equal to `tokenType(domain, issuerAddress)`; mints the correct value to the recipient, a wallet or a contract; if it emits `UnshieldedMint`, the event carries the domain, color, and amount.
- Minting circuits: each circuit that mints reverts on a zero recipient, on a zero amount, and when the token's metadata event has not yet been emitted.
- Getters: both have MIP-0011's signatures and are callable from another contract; `tokenColor()` returns `tokenType(domain, issuerAddress)`; `decimals()` returns the same value before and after the metadata event, equal to the token's `decimals` after it.
- Metadata: each rule of One event in Metadata and Discovery holds for the token, including that a second publish reverts.

### Integration Tests

- Contract-free transfer: a wallet-to-wallet transfer constructed from color, amount and recipient `UserAddress` alone, with neither party interacting with the issuer; confirm the issuer is not called. Repeat with a recipient whose `UserAddress` is derived from an ECDSA key and, for a wallet that supports ECDSA keys, with an ECDSA-owned sender.
- Burn: a holder spends a UTXO to the all-zeroes `UserAddress`; confirm burned supply rises by the amount and outstanding supply falls by it.
- Failed segment: a transaction whose fallible segment carries a mint and a burn output, and fails; confirm issued, burned and outstanding supply are unchanged.
- Supply accounting: after mints, a burn, a transfer into a contract, and a transaction that leaves a surplus of the color, confirm burned supply includes the surplus, and outstanding supply equals issued minus burned and equals live non-burn UTXOs plus contract balances.
- Wallets and indexers: identity checks, for both: two issuers' tokens with the same name and symbol show as two tokens, the same color and kind on two networks stay two tokens, and a shielded and an unshielded coin with the same 32 bytes stay two tokens, with separate balances and, for an indexer, separate supply (MIP-0018's symbol grouping may still list them together). Event checks, for both: an `UnshieldedMint` event that disagrees with the mint effect, and `UnshieldedBurn`, `UnshieldedSpend` and `UnshieldedReceive` events for the color, change no balance a wallet shows and no supply an indexer reports, and none shows as a mint, burn or transfer, so burned supply changes only by burn outputs and surplus.
- Frozen issuer: after the deployer replaces the fixed-supply issuer's authority with an empty committee and threshold 1, confirm the ledger rejects a maintenance update that inserts a new circuit, signed or unsigned, and that the freeze is the issuer's only maintenance update.

## References

- [MIP-0001: Midnight Improvement Proposal Process](https://github.com/midnightntwrk/midnight-improvement-proposals/blob/main/mips/mip-0001-mip-process.md)
- [MIP-0002: Public Contract Log Emission](https://github.com/midnightntwrk/midnight-improvement-proposals/blob/main/mips/mip-0002-public-contract-log-emission.md) (the event transport MIP-0018 uses).
- [MIP-0003: ECDSA Support](https://github.com/midnightntwrk/midnight-improvement-proposals/blob/main/mips/mip-0003-ecdsa-support.md) (ECDSA-owned `UserAddress` values).
- [MIP-0004: Fungible Token Standard with UTXO Conversion Extensions](https://github.com/midnightntwrk/midnight-improvement-proposals/blob/main/mips/mip-0004-fungible-token-standard-with-utxo.md) (the account-based contract token).
- [MIP-0011: Native Shielded Token Standard](https://github.com/midnightntwrk/midnight-improvement-proposals/blob/main/mips/mip-0011-native-shielded-token.md) (the shielded sibling).
- [MIP-0012: Contract Custody of Midnight-Native Assets](https://github.com/midnightntwrk/midnight-improvement-proposals/blob/main/mips/mip-0012-native-asset-custody.md) (contracts holding these tokens).
- [MIP-0018: On-Chain Token Metadata Emission](https://github.com/midnightntwrk/midnight-improvement-proposals/blob/main/mips/mip-0018-on-chain-token-metadata.md) (metadata publication and discovery).
- [MIP-0021: Domain-Separation Convention](https://github.com/midnightntwrk/midnight-improvement-proposals/blob/main/mips/mip-0021-domain-separation.md) (why `domain` is a token identifier, not a separator).
- [MPS-0013: Zswap Business Logic](https://github.com/midnightntwrk/midnight-improvement-proposals/blob/main/mps/mps-0013-zswap-business-logic.md) (post-issuance controls, out of scope here).
- [MPS-0021: Phase 2 Contract to Contract](https://github.com/midnightntwrk/midnight-improvement-proposals/blob/main/mps/mps-0021-phase2-contract-to-contract.md) (cross-contract calls to any implementation of an interface).
- [Discussion #142: Token Standards](https://github.com/midnightntwrk/midnight-improvement-proposals/discussions/142) (the six-token-type taxonomy; the color-and-`UserAddress` transfer requirement).
- [The Compact Language](https://docs.midnight.network/compact) (the standard library: `tokenType`, `mintUnshieldedToken`, standard events).
- [Midnight docs, Tokens](https://docs.midnight.network/tokens): NIGHT as an unshielded token; shielded and unshielded tokens as separate pools.

## Acknowledgements

This proposal builds on the token-standards taxonomy in Discussion #142, the native-token structure established by MIP-0011, and the metadata model of MIP-0018 by Edward Alvarado and Sebastien Guillemot.

## Copyright Waiver

All contributions (code and text) submitted in this MIP must be licensed under the Apache License, Version 2.0.
Submission requires agreement to the Midnight Foundation Contributor License Agreement, which includes the assignment of copyright for your contributions to the Foundation.
