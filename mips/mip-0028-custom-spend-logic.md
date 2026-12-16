---
MIP: "0028"
Title: Custom spend logic
Authors:
  - Andrzej Kopeć (kapke)
Status: Proposed
Category: Core
Created: 2026-09-04
Requires: MIP-0002, Proof Verification in Compact (MIP number unassigned)
Replaces: none
MPS: MPS-0013
License: Apache-2.0
---

<!--
 Copyright Midnight Foundation

 Licensed under the Apache License, Version 2.0 (the "License");
 you may not use this file except in compliance with the License.
 You may obtain a copy of the License at

     https://www.apache.org/licenses/LICENSE-2.0

 Unless required by applicable law or agreed to in writing, software
 distributed under the License is distributed on an "AS IS" BASIS,
 WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 See the License for the specific language governing permissions and
 limitations under the License.
-->

## Abstract

Implementing a compliant, feature-rich shielded token falls short on several
fronts. The biggest gap lies in a contract's inability to govern token movement
once it reaches a user's wallet. This proposal, dubbed "custom spend logic",
lets an issuer set a rule that governs a shielded token after it leaves the
minting contract. The rule is part of the token type, and every spend must
satisfy it. It can act as an authorization gate, a compliance hook, a
requirement for a credential or an approval, or simply enforceable transfer
prevention for "only this person" tokens.

The proposal adds a guarded spend circuit that verifies the issuer's guard
proof, alongside a plain circuit for types without a rule. Both derive the
coin's type from its minting preimage, so a spender cannot substitute another
rule or omit one. A non-zero coin of a guarded type is therefore evidence that
its rule governed every spend since the mint. A recipient still decides whether
that rule and the minting contract provide the assurances it needs.

The mechanism addresses, at least partially, the enforcement gap in
[MPS-0013](https://github.com/midnightntwrk/midnight-improvement-proposals/blob/main/mps/mps-0013-zswap-business-logic.md)
and supports attribution and custodian workflows in
[MPS-0025](https://github.com/midnightntwrk/midnight-improvement-proposals/blob/main/mps/mps-0025-shielded-source-of-funds.md)
and
[MPS-0024](https://github.com/midnightntwrk/midnight-improvement-proposals/blob/main/mps/mps-0024-custodian-safe-shielded-spends.md).
The proposal also outlines expected extensions (to be proposed separately),
which collectively address all requirements stated by the MPS-0013, all while
providing the builders with choice to opt more on the privacy or expression.

## Motivation

Many practical use cases require that token movement is guarded by more logic
than "is my wallet the owner of this token?" Compliance is an obvious one.
Plenty of platforms have a "stop" switch to prevent token usage in the case of a
serious bug. Another real use case is authentication — tokens are very
convenient for it, but the possibility of transferring a token to another wallet
address is sometimes unacceptable.

Compliance is an especially complex and broad topic, where the tension between
extending native protocol capabilities and the ability to comply with many
different rules at the same time is most visible. Examples fitting under this
umbrella include:

- a regulated entity such as a custodian needs a proof of the tokens' compliant
  origin, or a way to verify it;
- a regulated entity needs the ability to traverse the transaction graph for
  anomaly detection;
- there are lists of addresses that are not allowed to spend or receive tokens;
- the sender's identity needs to be known to the receiver to comply with the
  travel rule.

But for non-monetary use cases, compliance can take entirely different forms.
Proofs of being a human, an adult or a resident are all valid requirements.

Observing this, one could argue that the protocol should have primitives
allowing each of the requirements to be enforced separately, so that a user or
developer can choose the best subset for their use case. This MIP rejects that
direction, because of the churn it would introduce in a particularly security-
and privacy-sensitive part of Midnight.

Instead, it proposes a single extension to the protocol, which aims to enable
developers to cover as many use cases as possible.

## Specification

A _spend rule_ is a check a shielded coin must pass before it can be spent. The
issuer fixes its descriptor at mint. The rule is part of the token type: the
type's derivation hashes in a _spend rule descriptor_, so no coin field or
ledger registry holds it.

On every shielded spend, each `Input` of an offer carries a proof from one of
two Zswap `spend` circuits: the _plain circuit_, whose descriptor is always
empty, or the _guarded circuit_, which takes a non-empty descriptor and enforces
its rule. Either proof re-derives the token type from the descriptor. Both
circuits replace today's `spend` in the fork that first allows guarded mints.
Apart from the descriptor and these circuits, Zswap offers and their data types
stay as the ledger specification's
[Zswap chapter](https://github.com/midnightntwrk/midnight-ledger/blob/ledger-9/spec/zswap.md)
describes them.

The descriptor picks one of three authorization modes:

0. No rule.
1. Guarded by a recursively verified circuit.
2. Guarded by a contract call.

In mode 1, the _guard_ is the circuit the issuer writes. This MIP specifies
modes 0 and 1 and outlines mode 2 under
[Outlined extensions](#outlined-extensions).

### Rules are per token type

Each token's type derives from a domain separator its minting contract picks:

```
RawTokenType = SHA256("midnight:derive_token" padded to 32 bytes ‖ domain_sep ‖ contract_address ‖ descriptor)
```

Coins under different rules are different types, and the ledger never has to
decide which rule applies to which coin.

An _unguarded_ type, mode 0, has an empty descriptor, so every type derived
today keeps its derivation byte for byte and existing coins pass re-derivation.
A _guarded_ type appends a descriptor with this Compact definition:

```compact
struct Descriptor {
  mode: Uint<8>;
  version: Uint<8>;
  payload: Bytes<32>;
}
```

Its byte encoding is `serialize<Descriptor, 34>(descriptor)`: mode and version
occupy one byte each, followed by the payload's 32 bytes. Compact serializes the
fields in declaration order without tags or extra padding at this length. This
encoding is the descriptor appended to the byte preimage above. A structural
hash of the descriptor is not a substitute for those serialized bytes.

Mode 1 uses `persistentHash<InnerVerifierKey>` of the guard's key as its
payload. Mode 2 reserves the payload for the contract-bound rule outlined below.

The only accepted mode and version are `mode: 1, version: 1`. Future forks might
enable new modes or versions.

Unshielded mints take no descriptor: unshielded value never passes through
`spend`, so a rule there would never run.

### Binding without lookup

A coin's _color_, the token type it carries, is private: in a Zswap `Input` it
appears only inside the proof. A mint is the exception: the contract's effects
name the type's domain separator and descriptor.

Both spend circuits bind the rule by re-derivation. Each takes the minting
contract's separator and address as private inputs. The guarded circuit also
takes the descriptor and checks that these values derive the coin's type. It
checks the mode, version and key hash from that same descriptor when verifying
the guard. The plain circuit derives the type with an empty descriptor. Neither
circuit can substitute or omit a guarded type's rule.

To enable genesis mints on test networks, such mints are performed under the
all-zero contract address, guarded types included, and preimages need to be
distributed accordingly. No contract can have that address, since an address is
the SHA-256 of its deploy. A contract call keys each shielded mint in its
effects by domain separator and descriptor together, and the ledger derives the
type from these and the calling contract's address; an unguarded mint keeps
today's key and amount.

### Public balances

A contract's public balance can hold a shielded token type. A deposit spends an
existing coin, but a payout creates an output without spending one, so a rule
that only a spend circuit enforces could be bypassed through the balance. A type
guarded by a circuit (mode 1) must therefore be kept out of the pool, while an
unguarded type can still be held there. The ledger enforces this when it
balances the call's public inputs and outputs: it derives each moved type from
its preimage and rejects a guarded one.

To derive the types, the call carries the preimage of every shielded type it
moves into or out of the balance, and the ledger checks each against the type
the transcript names. The proposal extends ledger-9's `ContractCall<P, D>` with
the following field and helper types. The call's existing fields remain part of
the action.

```rust
pub struct SpendRuleDescriptor {
    pub mode: u8,
    pub version: u8,
    pub payload: HashOutput,
}

pub struct ShieldedTokenTypePreimage {
    pub contract_address: ContractAddress,
    pub domain_sep: HashOutput,
    pub descriptor: Option<SpendRuleDescriptor>,
}

pub struct ContractCall<P: ProofKind<D>, D: DB> {
    pub address: ContractAddress,
    pub entry_point: EntryPointBuf,
    pub guaranteed_transcript: Option<Sp<Transcript<D>, D>>,
    pub fallible_transcript: Option<Sp<Transcript<D>, D>>,
    pub communication_commitment: Fr,
    pub proof: P::Proof,
    pub shielded_token_type_preimages:
        storage::storage::Map<ShieldedTokenType, ShieldedTokenTypePreimage, D>,
}
```

The map supplies a preimage for every shielded type in either transcript's
`unshielded_inputs` or `unshielded_outputs` effects. The ledger derives each
type from its preimage and checks it against the map's key. The field is outside
the call's proof, survives proof erasure and is covered by the action's binding
and signature envelope. The field and its serialization are proposed additions
to ledger-9.

An empty descriptor permits balancing as today. Mode 1 and unknown modes make
the transaction invalid on deposit as well as payout, so a guarded coin cannot
enter a balance that cannot release it. When mode 2 is enabled, its
public-balance movements require the contract call the descriptor names, bound
as a claimed call. The check runs whenever balancing is enforced.

This adds no ledger registry of rules. The indexer serves the preimage from mint
effects, and a dApp fetches it before building the call.

### The three authorization modes

**Mode 0 — no rule.** Authorization works as today: the spender knows the coin
secret key or, for a coin a contract holds, is that contract.

**Mode 1 — a guard, verified recursively (this MIP).** A version 1 descriptor
fixes a guard's verifying key, and the guarded circuit verifies a guard proof
against it. It maintains privacy for the guarded spends, at the cost of limited
expressiveness in the guard circuit.

**Mode 2 — a contract call bound to the spend.** The descriptor fixes a contract
address and an entry point, and a spend is valid only if its transaction calls
that entry point, bound to the spend. Every spend runs the rule, as under a
guard. Mode 2 enables all of a contract's expressiveness, including updating the
logic, at the cost of the visibility of the call and of which input it is bound
to.

### What a guard is handed

[The inner-circuit CoIP](https://github.com/kapke/compact/blob/kapke-inner-circuits/coips/coip-xxxx.md)
defines the proposed Compact authoring and verification interface. A guard
implements this public header:

```compact
contract GuardSpec {
  inner circuit guard(
    coin: QualifiedShieldedCoinInfo,
    nullifier: Bytes<32>,
    spender: Either<ZswapCoinPublicKey, ContractAddress>,
    reserved: Vector<16, Field>
  ): [];
}
```

The guarded circuit computes `coin`, `nullifier` and `spender` from its own
witnesses. The spender is the key or contract named in the coin's commitment;
the unused branch of `spender` has Compact's `default` value. A version 1 guard
receives zero in every reserved slot. Later versions may assign meanings to
these inputs. Guard-specific private values come from witness functions and are
bound only by the checks the guard performs.

### The spend circuits

The plain circuit performs the existing commitment, membership, ownership,
nullifier and value checks, together with unguarded token-type derivation. The
guarded circuit performs those checks and guarded derivation, requires mode 1
and version 1, and authenticates the actual verifying key against the
descriptor's payload. It then calls
`verifyProof<GuardSpec.guard>(key, proof, arguments)` with the computed guard
arguments and zeroed reserve. These checks also apply to a transient spend of a
coin created in the same transaction.

Every inner circuit is built with one predetermined _shape_, which fixes the
features it can use and the format of its verifying key. The guarded spend
circuit accepts guards of that shape.

### Wallets get guard proofs from the guarding dApp

Eventually, all contract-specific code is envisioned to be managed with the
Capsule Runtime
([MIP-0025](https://github.com/midnightntwrk/midnight-improvement-proposals/blob/main/mips/mip-0025-capsule-runtime.md)).
At the time of writing this MIP though, it is too early to draw a dependency on
it. Hence, below is provided an alternative approach, which allows to prove
guards without the runtime's availability.

A guard can require private witnesses that the wallet does not have. A type's
_guarding dApp_ is a dApp that can prove its guard, supplying those witnesses.
The wallet asks the type's guarding dApp for proofs through the connector
interface below, and opens the dApp's URL when no page of it is connected; the
type's contract can publish that URL on chain, as the next section describes.
The dApp supplies the proving capability; the wallet checks each returned proof
and its verifying key before proving the spend.

The following connector types and methods are proposed additions. Their coin,
key and contract-address types are existing ledger-9 exports. The prover
converts them to the guard's Compact arguments.

```ts
import type {
  CoinPublicKey,
  ContractAddress,
  QualifiedShieldedCoinInfo,
  ShieldedCoinInfo,
} from "@midnight/ledger-v9";

/** Hex-encoded bytes. */
export type HexString = string;

export type GuardArguments = {
  coin: QualifiedShieldedCoinInfo;
  nullifier: HexString;
  spender:
    | { type: "key"; key: CoinPublicKey }
    | { type: "contract"; address: ContractAddress };
  reserved: bigint[];
};

/** A Bech32m shielded address. */
export type ShieldedAddress = string;

export type GuardedTypeOutput = {
  coin: ShieldedCoinInfo;
  recipient:
    | { type: "shielded"; address: ShieldedAddress }
    | { type: "contract"; address: ContractAddress };
};

export type GuardRequest = {
  spends: GuardArguments[];
  outputs: GuardedTypeOutput[];
};

/** The guard's verifying key and proof, as the ledger serializes them. */
export type GuardProof = {
  verifierKey: HexString;
  proof: HexString;
};

export type GuardProver = {
  /** Returns one proof per spend, in the request's order. */
  proveGuards(request: GuardRequest): Promise<GuardProof[]>;
};

export type GuardedTypePreimage = {
  contractAddress: ContractAddress;
  domainSep: HexString;
  descriptor: HexString;
};

/** Methods added to the wallet's connected API. */
export interface WalletConnectedAPI {
  registerGuardProver(prover: GuardProver): Promise<void>;
  requestGuardingApproval(
    types: GuardedTypePreimage[],
    url: string,
  ): Promise<void>;
}
```

In a request, `reserved` has 16 zero entries.

The wallet sends one _guard-proof request_, a `GuardRequest`, for each guarded
type among the coins it spends in a transaction. It sends each request once its
own inputs and outputs, change included, are fixed. The request lists every
spend of the type that the wallet proves and every output of the type that the
wallet knows the recipient for — if the wallet builds the output or a dApp
describes it over the connector, as the dApp connector specification defines.

Whether a dApp or the wallet started the transaction, the wallet sends a type's
requests only to a prover registered over a connection from the origin of the
type's guarding dApp; if none is registered, it opens that dApp's URL and waits
for the page to connect and register one. Before proving the spends, the wallet
checks each returned proof: its verifying key's
`persistentHash<InnerVerifierKey>` is the descriptor's payload, and the proof
verifies against that key for its spend's arguments. The dApp connector
specification requires the dApp to check, before proving, that its prover key
embeds the verifying key whose `persistentHash<InnerVerifierKey>` is the
payload.

A dApp might self-register as one being able to prove guards for a token type by
calling `requestGuardingApproval`. In such a case it provides a list of token
types it is able to prove guards for and a URL, which must come from the same
origin as the caller's.

A wallet keeps, for each guarded type, a list of dApps that can prove its
guards. They may come from guarding dApp events on chain, dApps self-registering
via `requestGuardingApproval` or the user entering the URL. Whenever a new dApp
registers or a new event is emitted, the wallet must ask the user for their
confirmation. When a type's list holds more than one dApp, the user chooses the
type's guarding dApp. The list may also be empty. The wallet then cannot obtain
a guard proof, so it reports an error to the user and may mark the type
unspendable.

### Discovery: wallets learn the rule from the chain

A contract publishes URLs of dApps that can prove guards for its own guarded
type by emitting a _guarding dApp event_, an
[MIP-0002](https://github.com/midnightntwrk/midnight-improvement-proposals/blob/main/mips/mip-0002-public-contract-log-emission.md)
`Misc` event:

```compact
struct GuardingDAppEvent {
  domainSep: Bytes<32>;
  descriptor: Descriptor;
  bodyVersion: Uint<8>;
  body: Bytes<189>;
}

emit(Misc { name: pad(32, "mip-0028:guarding-dapp"), payload: disclose(serialize<GuardingDAppEvent, 256>(guardingDAppEvent)) });
```

The event names the type that `domainSep` and `descriptor` derive with the
address of the contract that emits it. Only this event sets or changes a type's
URLs, and the ledger neither reads nor checks it. A contract may emit it before
or after the type's first mint, or never. Like an
[MIP-0018](https://github.com/midnightntwrk/midnight-improvement-proposals/blob/main/mips/mip-0018-on-chain-token-metadata.md)
token metadata event, it belongs to a type's creation and to rare updates, not
to a circuit that mints. That limits the load on the chain and the size of each
mint's transaction.

`serialize` writes the fields in order, a `Uint<8>` as one byte. In body version
1, `body` is either all zeroes to unset the value, or UTF-8-encoded
space-separated URLs.

An indexer serves each type's preimage and the URLs of the latest on-chain
guarding dApp event naming the type, in the order the event lists them:

```graphql
type SpendRuleDescriptor {
  mode: Int!
  version: Int!
  payload: HexEncoded!
}

type ShieldedTokenType {
  tokenType: HexEncoded!
  contractAddress: HexEncoded!
  domainSep: HexEncoded!
  descriptor: SpendRuleDescriptor
  guardingDAppUrls: [String!]
  transaction: Transaction!
  block: Block!
}

extend type Block {
  shieldedTokenTypesCount: Int!
}

extend type Subscription {
  shieldedTokenTypes(
    tokenTypePrefixes: [HexEncoded!]!
    startOffset: BlockOffset
    endOffset: BlockOffset!
  ): ShieldedTokenType!
}
```

`guardingDAppUrls` is empty unless the type's latest event defines valid URLs.
An all-zero body resets `guardingDAppUrls` to an empty array.

The indexer keeps every type from genesis on and serves them before the fork
activates.

Both bounds are inclusive; omitting `startOffset` starts at genesis. The
subscription reports matching types whose first mint or guarding dApp update
falls within the range, evaluated as of the selected end block, and completes at
that block. A wallet can obtain a tip block before syncing and use it as the end
of the request. On its next sync it can start at that block, accounting for the
overlap at the inclusive boundary. For a type without an event, `transaction`
and `block` identify its first mint; otherwise they identify its latest event as
of the end block.

`shieldedTokenTypesCount` counts the shielded types registered through the
selected block (each detected by its first mint or a guarding dApp event). It
lets a wallet adjust its prefix length to trade bandwidth for privacy, as in
efficient Dust synchronization. A shorter prefix requests more types and reveals
less about the wallet's own types. The wallet derives each returned type from
its preimage and drops any item whose `tokenType` differs.

### Outlined extensions

This section outlines mode 2, four further extensions and compatibility with
MIP-0017: what each one is, what it depends on and what stays open.

#### Mode 2: a contract call bound to the spend

Mode 2 enables all of a contract's expressiveness, stateful and updatable logic
included, by binding a spend to a contract call. The cost is privacy. The call
is visible, with whatever the rule reads, writes or emits; its arguments
otherwise stay hidden. An observer learns that a particular contract authorized
a particular nullifier, and so learns the coin's type, or the set of types
sharing that rule. The descriptor fixes the contract and entry point, not the
code they run. The contract's maintenance authority can replace that code, so a
holder learns the rule from the contract's current code.

A spend would claim the rule's call the way a contract claims a call it makes:
by address, entry point and communication commitment. The guarded circuit would
prove that the payload hashes the address and entry point, and would recompute
the communication commitment from its own values and the call result it
requires. The ledger would check the claim as it checks a contract's claimed
calls: the claimed address, entry point and commitment must name a call of the
same segment (a guaranteed spend needs a call with a guaranteed transcript, a
fallible one a call of its own segment), and no call may be claimed twice. The
communication commitment binds the call to the spend because the rule's circuit
recomputes it from the same arguments; the spend reaches its rule's contract
without making the coin's type a public input. The specification already
reserves mode 2's number and the width of its payload.

Wallets need the executable and call shape of the rule's contract, so mode 2
depends on the Capsule Runtime (
[MIP-0025](https://github.com/midnightntwrk/midnight-improvement-proposals/blob/main/mips/mip-0025-capsule-runtime.md))
to offer the best user experience.

#### Guarding receipt as well as spending

The same construction could guard the other side of a transfer: a coin cannot be
created unless a designated circuit or contract approves the recipient. That
stops a transfer _to_ a party failing a compliance check, as well as that
party's later spending. It reaches every output, a contract's mint included, and
the ledger enforces it whatever a guard-proof request lists. The type would bind
both rules through its one descriptor, under a mode or version whose payload
hashes the pair.

Receipt guarding depends on the output circuit re-deriving every output's type,
as the spend circuits do, and on the ledger refusing proofs under today's output
key, which never re-derives the type. Open: whether outputs then split into a
plain and a guarded circuit, as spends do, and whether blocking at the output is
worth that cost.

#### Sender-owned spend logic

In this MIP, a guard is the issuer's rule. A holder may want a rule of its own,
a _holder's rule_, over every coin it holds, whatever the type. It may be a
multisig, a custodian's approval, a key kept in a hardware security module or a
recovery arrangement. Such a rule is checked alongside the coin secret key, so
that key alone spends nothing and a backup of it puts no coin at risk.

One direction commits a holder's coins to a _coin address_, derived and used as
follows:

```mermaid
flowchart TD
  Z["Zswap seed"] --> CSK["coin secret key"]
  Z --> ESK["encryption secret key"]
  CSK --> CPK["coin public key, never published"]
  ESK --> EPK["encryption public key"]
  CPK --> A["coin address = hash under a dedicated domain separator"]
  R["holder's rule: its verifying-key hash"] --> A
  V["public values the rule checks, such as a multisig's keys"] --> A
  A --> S["holder's shielded address: the coin address in place of the coin public key, and the encryption public key"]
  EPK --> S
  S --> O["sender's output: its commitment names the coin address, and its coin is encrypted to the encryption public key"]
  O --> D["holder's wallet finds the output with the encryption secret key"]
  ESK --> D
  D --> P["guarded circuit, on spend: recomputes the coin address from the coin secret key, the rule's key hash and the public values, and derives the nullifier from the address, the coin and the coin secret key"]
  CSK --> P
  P --> Q["verifies the holder's rule's proof under the key whose hash it used, handed those values, and the type's guard proof, each receiving the coin address as spender"]
```

The shielded address keeps its layout, so a sender cannot tell a holder with a
rule from one without, and a coin paid to the holder's earlier shielded address
comes under the rule only once the holder spends it to the coin address.

It depends on a guarded circuit that also spends a coin of any type at a coin
address: it recomputes the address, verifies two guard proofs on every spend,
the type's guard and the holder's rule, with a published proof of an
accept-everything guard standing in for a rule the coin lacks, and hashes the
address, the coin and the coin secret key into the coin's nullifier; every coin
not at a coin address keeps today's nullifier. No spend circuit the ledger
accepts may spend a coin without enforcing every rule its type or coin address
binds. Neither the plain circuit nor an earlier guarded circuit can spend a coin
at a coin address, since nobody can find a secret deriving one. A spend under a
holder's rule hides only among the guarded circuit's spends.

#### Seizure

[MPS-0013](https://github.com/midnightntwrk/midnight-improvement-proposals/blob/main/mps/mps-0013-zswap-business-logic.md)
asks for seizure: a transfer by a _seizing authority_, without the owner's key
and with a mandatory public event, on death, by court order or when an owner has
lost its keys. There are multiple open questions and few or no solutions known
that allow for seizures in a privacy-preserving manner.

One direction is to permanently freeze seized assets and mint replacement
tokens. It requires knowing the affected holdings and their amounts. Whether
that information can be obtained without undermining privacy remains open.

#### State access in mode 1

A weakness of mode 1 as defined in this MIP is the inability to use public
state, either for reading or for writing. A possible extension offering better
privacy than mode 2 is to introduce a dedicated ZK-friendly storage space. Such
a space would feature contract-scoped sections writable under a dedicated API,
with the guard having it provided as an abstract data type in place of one of
the reserved inputs.

Such an approach would enable better privacy than mode 2, while keeping some of
its strong points:

- globally available state for reads (like a freeze list);
- updatable guard logic (the descriptor names where the guard's verifying key is
  stored instead of its hash).

#### Compatibility with MIP-0017

[MIP-0017](https://github.com/midnightntwrk/midnight-improvement-proposals/blob/main/mips/mip-0017-shielded-spend-auth/mip-0017-shielded-spend-auth.md)
gives shielded coins a note version whose nullifier is derived by a VRF under
the owner's spending key. For coins a user owns, MIP-0017 replaces today's
`spend` with a circuit that also proves such a note's ownership and nullifier
relation. This proposal replaces today's `spend` for every coin, so their spend
circuits are composed. Adopting MIP-0017 only adds note data types the guard may
have to handle. For an MIP-0017 note, the guarded circuit computes the guard's
`nullifier` and `spender` from the note's ownership and nullifier relation: the
note's nullifier and the key its commitment names.

## Rationale

### MPS-0013, goal by goal

MPS-0013 asks this MIP to meet its Tier 0 criteria, to say for each gap, goal,
expected outcome and Tier 1 criterion whether this MIP delivers it or which
follow-up would, and to give a direction for each Tier 2 criterion where one is
known. A goal or expected outcome that gathers several gaps is answered by their
rows. Several rows rely on an _approval guard_: a guard requiring, on each
spend, the issuer's signature over every argument the guard is handed. The
issuer signs after inspecting the guard-proof request that lists the spend.

| MPS-0013 asks for                                                         | Met | This MIP                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | Outlined extensions                                                                  |
| ------------------------------------------------------------------------- | --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| Bypass prevented (Tier 0 criterion 1)                                     | ●   | Yes, by re-derivation: both spend circuits re-derive the coin's type, the plain circuit with an empty descriptor, so a coin presented as carrying no rule or another rule fails its spend                                                                                                                                                                                                                                                                                                                               | None                                                                                 |
| Eligibility guard (Tier 0 criterion 2)                                    | ●   | Yes, by the guard: it can require a credential, signed by a key it fixes, over the spender the guarded circuit computes, and the guarding dApp supplies the credential as a witness                                                                                                                                                                                                                                                                                                                                     | None                                                                                 |
| Existing tokens unchanged (Tier 0 criterion 3)                            | ●   | Yes, by the empty descriptor: every type derived today keeps its derivation, and on mainnet, where every shielded token was minted under a contract, its coins spend under today's authorization; coins from a test network's genesis become unspendable, as the Backwards Compatibility Assessment states                                                                                                                                                                                                              | None                                                                                 |
| Non-bypassable (Tier 1 criterion 1)                                       | ●   | Yes, by re-derivation: every shielded spend, whoever proves it, re-derives the coin's type and enforces its rule, including a contract's spends and the spend of a coin created in the same transaction; no public balance pays out a guarded type except under its rule                                                                                                                                                                                                                                                | None                                                                                 |
| Permissionless circulation under issuer authority (Tier 1 criterion 2)    | ◐   | Partly: holders keep their own keys, which neither the guard nor the guarding dApp receives, and every spend of a guarded coin passes its rule; missing: a defined way to get guard proofs for a contract's spend when the calling dApp cannot prove the guard itself, and for a wallet that cannot open the guarding dApp's page; mode 2 under MIP-0025's capsule runtime would meet it fully, since a wallet could then run the rule's call itself                                                                    | _Mode 2: a contract call bound to the spend_                                         |
| Freeze; pause (Tier 1 criteria 3, 4)                                      | ◐   | Partly: under an approval guard, the issuer can refuse any spend, so stop a holding, a holder or the whole token, and resume by approving again; missing: a bound on the delay before a freeze takes effect, because a version 1 guard reads no clock and an earlier approval never expires                                                                                                                                                                                                                             | _Mode 2: a contract call bound to the spend_                                         |
| Force transfer (Tier 1 criterion 5)                                       | ◐   | Partly: under an approval guard, the issuer can freeze a holding permanently and the minting contract can mint new units in its place; missing: retiring the frozen units, so total supply still counts them                                                                                                                                                                                                                                                                                                            | _Seizure_                                                                            |
| Issuer visibility (Tier 1 criterion 6)                                    | ◐   | Partly: under an approval guard, the issuer learns each spend it approves, each output of the type that the guard-proof request lists with its recipient, and when the coin is spent, though no amount or recipient's coin key becomes public; missing: the holder of an output that no request lists, until that output is spent, because a request lists only outputs whose recipient its wallet knows and the chain binds no request to the transaction's outputs                                                    | _Guarding receipt as well as spending_; _Seizure_                                    |
| Issuance and redemption under issuer authority (Tier 1 criterion 7)       | ◐   | Partly: only the minting contract's circuits mint the type and burn coins redeemed to it, under the approvals they require, and its calls can publish the amounts; missing: a way to require that holders destroy units only through the issuer's redemption, because balancing lets a spend leave value unpaid and no guard is handed an output                                                                                                                                                                        | _Guarding receipt as well as spending_; _Tightening Zswap rules_                     |
| Threshold approval for privileged actions (Tier 1 criterion 8)            | ◐   | Partly: the minting contract's circuits can require a threshold of signatures for issuance, redemption and events, and so can its maintenance authority, which can replace them; a guard can require one on each spend; missing: a threshold for freezing, pausing or tightening a rule, because the guarding dApp can refuse alone and enough signers can refuse by withholding signatures                                                                                                                             | _Mode 2: a contract call bound to the spend_                                         |
| Holder notice (Tier 1 criterion 9)                                        | ◐   | Partly: an indexer serves each type's descriptor, so a wallet learns whether the type is guarded and that its rule is fixed at mint; missing: a declaration of the issuer's powers, delays, how far it can change what it approves, any recovery arrangement, and what it and the guarding dApp learn, because the descriptor fixes only the guard's verifying key; under mode 2, the rule's contract could declare them as data its rule reads                                                                         | _Mode 2: a contract call bound to the spend_                                         |
| Public audit event per privileged action (Tier 1 criterion 10)            | ◐   | Partly: the minting contract's calls are public, showing each amount minted, and can emit events for redemptions and grants of viewing access; a type's URLs change only through a public event its contract emits; missing: an event for a freeze, a pause, a rule change or off-chain viewing access, because each acts off chain and a guard publishes nothing                                                                                                                                                       | _Mode 2: a contract call bound to the spend_                                         |
| Holder eligibility; verified-counterparty transfer (Tier 2 criteria 1, 3) | ◐   | Partly: a guard can check credentials over the spender, and under an approval guard the issuer checks the spender's credential at the moment of transfer and can refuse on the recipients the guard-proof request lists; missing: a recipient check, since a guard proof does not hold the holder to the outputs its request lists, and a bound on the delay before a removal from the eligibility list takes effect, because a version 1 guard reads no clock, so a credential or an approval it accepts never expires | _Mode 2: a contract call bound to the spend_; _Guarding receipt as well as spending_ |
| Controlled granting of viewing access (Tier 2 criterion 2)                | ◐   | Partly: a contract call can grant viewing access under the approvals its circuit requires, such as two signatures, and emit what it grants as events, and the contract's maintenance authority can require as many; missing: an approval threshold over what the guarding dApp shares of what it learns, because it handles that off chain, where no circuit requires approvals                                                                                                                                         | None                                                                                 |
| Updatable rules without holder migration (Tier 2 criterion 4)             | ◐   | Partly: the guard cannot change after mint, but under an approval guard the issuer changes its rules by changing what it signs, with no redeployment and no new token; missing: changing the rules without the issuer online for every spend; mode 2 would meet it, since whoever holds its contract's maintenance authority can replace the rule's code                                                                                                                                                                | _Mode 2: a contract call bound to the spend_                                         |
| Lost-key recovery (Tier 2 criterion 5)                                    | ○   | No                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | _Seizure_; _Sender-owned spend logic_                                                |

_Tightening Zswap rules_ would require a shielded transaction to balance to
exactly zero for each type, so a spend could not leave value unpaid. It needs a
ledger change.

MPS-0013's goals and expected outcomes:

| MPS-0013 asks for                                                                            | Met | This MIP                                                                                                                                                                                                                                                                                                                                                                                                                          | Outlined extensions                                                                                |
| -------------------------------------------------------------------------------------------- | --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| Privacy (goal 2)                                                                             | ●   | Met to the extent possible: on chain, a guarded spend hides its coin, type and guard among guarded spends, and a guard's witnesses publish nothing. A spend's circuit shows whether a coin is guarded, but the anonymity set of guarded tokens gives enough privacy to make that irrelevant in practice. What the issuer and the guarding dApp learn is not declared, because the descriptor fixes only the guard's verifying key | None                                                                                               |
| Smaller per-issuer audit surface (goal 6); lower cost and faster launch (expected outcome 2) | ◐   | Partly: the protocol binds and verifies every type's guard the same way, and a guard is a Compact circuit that types can share by fixing the same verifying key; missing: a shared guard ready to use, and a stated cost or time to launch                                                                                                                                                                                        | _Mode 2: a contract call bound to the spend_ (improves it: more of the rule lives in the contract) |
| Adopting controls later (expected outcome 3)                                                 | ○   | No: the rule is part of the token type, so a type minted without one never gains one; a type minted under mode 2 with a rule that accepts every spend would gain controls when its contract's maintenance authority replaces the rule's code                                                                                                                                                                                      | _Mode 2: a contract call bound to the spend_                                                       |
| Assets without controls unaffected (expected outcome 4)                                      | ●   | Met: a plain spend verifies no guard proof, so such a type spends under today's authorization and keeps its privacy                                                                                                                                                                                                                                                                                                               | None                                                                                               |

● met; ◐ met in part; ○ not met.

The extensions fit one sequence of hard forks, as MPS-0013 asks: the first fork
reserves inputs and a mode number for the later ones, and the Zswap changes can
ship in one fork with the spend-authorization changes for
[MPS-0035](https://github.com/midnightntwrk/midnight-improvement-proposals/blob/main/mps/mps-0035-shielded-spend-key-exposure.md):

1. Fork 1: this MIP, and a solution to MPS-0035, such as MIP-0017. The MPS-0035
   solution must ship with the guarded circuit, because guard circuits commit to
   the layout of their public inputs.
2. Fork 2: mode 2 with sender-owned spend logic, which both change the guarded
   circuit; mode 2's types also pass through public balances, under
   [Public balances](#public-balances).
3. Fork 3: receipt guarding, if needed, and state access in mode 1.

The guarded circuit is the spend circuit later forks extend, and the plain
circuit stays for coins under no rule. A later fork that extends it need not
retire an earlier guarded circuit as long as other aspects of Zswap do not
change; where it does retire one, a guarded spend hides only among its own
circuit's spends.

[MIP-0017](https://github.com/midnightntwrk/midnight-improvement-proposals/blob/main/mips/mip-0017-shielded-spend-auth/mip-0017-shielded-spend-auth.md)'s
spend authorization, the design MPS-0035 recommends, replaces today's `spend`
too. Fork 1 carries whichever solution to MPS-0035 the network adopts, as
MPS-0013 asks.

## Path to Active

Activation requires interoperable ledger, Compact compiler, indexer, wallet and
dApp releases, followed by a hard fork.

### Acceptance Criteria

The activation criteria are based on MPS-0013's Tier 0 criteria:

- A spend that fails its token's rule is rejected, including an attempt to
  present the token as having another rule or none.
- An issuer can require a credential under its chosen key and reject a spend
  without it.
- Existing non-genesis tokens without a rule retain their token type and
  authorization behavior. The test-genesis exception is covered in the
  compatibility assessment.

### Implementation Plan

First, implement recursive verification and the inner-circuit authoring
interface. Release the Compact compiler, prover, indexer, wallet, connector and
midnight-js support before enabling guarded mints. Validate the acceptance
criteria and the coordinated MPS-0035 integration on a test network, including
the public-balance checks. Activate the new spend keys and action serialization
together in the hard fork. Later outlined extensions require their own
specifications and activation decisions.

## Backwards Compatibility Assessment

From the fork that first allows guarded mints, wallets and dApps supply each
spent coin's separator and contract address, and the ledger refuses proofs under
today's spend key: their public inputs match the plain circuit's, but today's
circuit never re-derives the type, so it would spend a guarded coin without its
rule. A transaction proved before the fork carries proofs under today's spend
key, so one still unapplied when the fork activates fails, and its wallet proves
it again.

On mainnet every shielded token was minted under a contract, so its preimage is
known. On test networks only coins from genesis have no preimage and become
unspendable; a new test-network genesis mints under the all-zero contract
address, including some well-known guarded types.

Calls moving shielded types into or out of public balances use the new action
serialization and supply their type preimages. Unguarded types balance as
before. Mode 1 types cannot enter or leave public balances.

A type's URLs travel in an MIP-0002 `Misc` event, so they change nothing for
existing contracts or for decoders of ledger events. MIP-0018 names a token by
its contract address and domain separator and computes its color from those two.
Describing a guarded type therefore needs a new version of its event that also
carries the descriptor.

Future network upgrades will need to take into account the non-changeable nature
of the guard circuits and limited options to change the guard interface. Token
authors should also take into consideration a need to migrate tokens in the
future.

## Security Considerations

- A valid spend proves enforcement of the token's rule. It does not establish a
  compliance judgment or that every recipient was eligible to hold the token.
  Guards also see zero-value coins, which anyone can create in any type; the
  history guarantee in the abstract concerns non-zero value.
- The accepted guard interface and proof shape are compatibility boundaries.
  Changing either requires an explicit circuit and activation design that can
  still verify existing guards. The reserve provides capacity for additional
  context; spare slots alone do not make a major key, address or hash-format
  change compatible, or give a guard state access.
- A guarding dApp learns every spend and output a request lists. From each
  spend's coin, nullifier and spender's public key, it can find the transactions
  that create and spend the coin. A key that spends or receives several guarded
  types appears in the requests of each type's guarding dApp, so guarding dApps
  that share what they learn can tell that one key holds all of those types.
- A guarding dApp can refuse any spend, even one its guard would accept, but
  cannot withdraw a proof it has given.
- While offline, a guarding dApp stalls its type's coins in every wallet that
  asks it, and in every wallet if its guard requires a witness only it can
  produce.
- A lying indexer can serve wrong URLs and withhold a type's item, so that a
  wallet asking only it cannot spend the type's coins, guarded or not, but it
  cannot change the rule. The lies can be detected by comparing its answers with
  the node's RPC or another indexer.
- A wallet needs to learn a guarding dApp's URL to spend a guarded token. In the
  absence of guarding dApp events, additional knowledge, luck or a dedicated
  integration is needed to enable the spend.
- A guarded spend shows that its coin has a rule, so it hides its coin, type and
  guard only among guarded spends, and every guarded coin of non-zero value is
  among the outputs of transactions that mint a guarded type or carry a guarded
  spend.

## Implementation

The ledger changes take effect in the hard fork that first allows guarded mints.
Wallets, provers, the Compact compiler, the indexer and midnight-js release
before the fork activates.

**midnight-zk, ZKIR v3 and transient-crypto.** The guarded circuit needs
releases that verify a proof under a key it takes as a witness, expose a
randomized accumulator, evaluate every rotation (row offset) the guard's shape
queries and prove a ZKIR circuit over a Poseidon transcript.

**Compact.** It gains inner circuits and `verifyProof`, as the CoIP specifies,
and compiles spend circuits and guards. Its standard library gains guarded
token-type derivation and minting helpers that construct the descriptor.

**Ledger.** It implements the type derivation and mint check of
[Rules are per token type](#rules-are-per-token-type) and the mint encoding of
[Binding without lookup](#binding-without-lookup). It adds the preimage field to
a contract call, in a new serialization version, and the check of
[Public balances](#public-balances) to balancing. The cost model prices a mint's
descriptor and the verification of a guarded-circuit proof or a contract call's
proof, each accumulator's pairing check included. Proofs under every key
accepted before the fork other than today's spend key keep verifying, each on a
midnight-zk release for that key's format, and a contract's key generated on any
of those releases or on the guarded circuit's is accepted. `Input` and
`Transient` carry the guarded circuit's accumulator in their proof. For the
guarded circuit, their constructors take a `GuardProof` and put its verifying
key and proof in the spend's proof preimage.

**Provers.** In a new serialization version, `ProofPreimage` gains a field
naming the verifier its proof targets, the node or a circuit, and a prover picks
the transcript from that field. Every prover proves under every key the ledger
accepts before or after the fork.

**Indexer.** It applies guarding dApp events with their lists of URLs and serves
the `shieldedTokenTypes` subscription as
[Discovery: wallets learn the rule from the chain](#discovery-wallets-learn-the-rule-from-the-chain)
says. It also records the preimage of every type minted by an applied call, from
the effects, and serves it by type.

**dApp connector API.** It adds the proposed types and methods in
[Wallets get guard proofs from the guarding dApp](#wallets-get-guard-proofs-from-the-guarding-dapp),
including the output information required by a guard request. The integration
preserves origin checking, user-approved dApp registration and the prover-key
check.

**Wallets and the wallet SDK.** A wallet implements what
[Wallets get guard proofs from the guarding dApp](#wallets-get-guard-proofs-from-the-guarding-dapp)
and
[Discovery: wallets learn the rule from the chain](#discovery-wallets-learn-the-rule-from-the-chain)
require of it, and checks each guard proof. A wallet that installs the dApp
connector implements `registerGuardProver` and `requestGuardingApproval`.

**midnight-js.** It keeps running contracts compiled before the fork on the
Compact runtime they were compiled against. For a guarded coin a contract holds,
its contract-call builder supplies a `GuardProof` from the calling dApp's own
prover when that dApp proves the type's guard. For a guarding dApp, it provides
a `GuardProver` that runs the prover-key check
[Wallets get guard proofs from the guarding dApp](#wallets-get-guard-proofs-from-the-guarding-dapp)
requires, then proves the guard through a prover, targeting a circuit's
verifier. Its contract-call builder also captures the shielded token types moved
into and out of a contract's public balance, so each call carries their
preimages.

## Testing

Testing covers existing non-genesis unguarded tokens and newly minted unguarded
tokens, with ordinary transfers and contract calls. New test-genesis tokens are
spent through their dedicated dApp or integration.

New guarded tokens are spent through both an event-announced dApp and a
self-registered dApp approved by the user. Each path includes failure to produce
a guard proof, which must prevent the transaction. These cases also exercise
contract calls where applicable. Genesis integrations and guarded-token paths
are tested with the dApp already open and with the wallet opening it.

Protocol tests attempt to omit or substitute a descriptor, use an old spend key,
or bypass the rule through a transient spend or public balance. Public-balance
tests cover both transcript effect sets and reject mode 1 on deposit and payout.
Discovery tests cover bounded synchronization and type-preimage checks. Guard
authoring documentation and examples are deliverables.

## References

- [Inner circuits and in-circuit proof verification](https://github.com/kapke/compact/blob/kapke-inner-circuits/coips/coip-xxxx.md).
- [Attribution designs](mip-0028-custom-spend-logic/attribution-designs.md).
- [Proof Verification in Compact](https://github.com/midnightntwrk/midnight-improvement-proposals/blob/iquerejeta/proof-verification-mip/mips/mip-xxx-proof-verification.md),
  the recursive verification dependency.
- [Proof of Source of Funds: Efficient On-chain Provenance of Cryptoassets](https://arxiv.org/abs/2606.10172).

## Acknowledgements

Thomas Kerber (tkerber), Iñigo Querejeta Azurmendi (iquerejeta) and Alexander
Dalton (AlexShielded).

## Copyright Waiver

All contributions (code and text) submitted in this MIP must be licensed under
the Apache License, Version 2.0. Submission requires agreement to the Midnight
Foundation Contributor License Agreement, which includes the assignment of
copyright for your contributions to the Foundation.
