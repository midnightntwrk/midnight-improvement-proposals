# Attribution designs

Three designs answer the question
[MPS-0025](https://github.com/midnightntwrk/midnight-improvement-proposals/blob/main/mps/mps-0025-shielded-source-of-funds.md)
asks: how a custodian — a regulated firm deciding whether to accept an incoming
shielded asset — obtains source-of-funds evidence without making shielded
transfers traceable.

Design A checks who the sender is and prevents spending when the rule rejects
them. An excluded party can receive and hold the token, but cannot spend it
while excluded. Design B seals spend records to audiences selected by the
sender. Design C re-issues an asset that carries no rule as one that does, so
that the transfer into the custodian is gated.

All three use the contract-bound spend rules outlined in
[the proposal](../mip-0028-custom-spend-logic.md) and assume wallet-held coins:
a contract-held coin has no holder to carry a credential, and attributing one
falls to the issuer's registry.

## What they share

A spend rule is a condition on the coin moving. A sender who omits what the rule
asks for has not made a non-compliant transfer; they have failed to transfer. So
the coin does not move without a record, and a sender the rule rejects does not
move it at all. Design A's rule names the provider that can resolve its
reference. Design B lets the sender choose the disclosure audience. Design C
inherits the wrapped rule's disclosure mechanism. After receipt, a custodian
that cannot read enough evidence, or cannot relate it convincingly to its coin,
can reject it for its business purposes. That decision does not prevent the coin
from arriving.

All three are sender-side mechanisms serving a receiver-side problem: MPS-0025
is about incoming assets, and the circuit that authorizes a spend sees no
outputs; what a gate — the code a rule runs — is handed is the payee the sender
names, a claim about who is being paid. All three run the gate as a contract, so
it holds state the issuer revises under published governance: the providers it
trusts, the parties it will not let spend, the lists a compliance rule actually
turns on. The price is named in the proposal — a holder relies on the gate's
governance as well as its code — and it buys evidence that the rule was
consulted at every hop since the mint.

The axis between them is where the evidence travels. Design A publishes a
reference nobody can read and has the identity provider resolve it. Design B
publishes the evidence itself, sealed to a sender-selected audience that need
not have received a coin. Design C carries whichever of the two the wrapped
token is given, and its point is reach rather than evidence: an asset whose
issuer never adopted a rule can still arrive under one. MPS-0025's hard case is
an asset from a party the custodian has never met, and none of the three has to
ask that party for anything.

## Design A — checking who the sender is

Design A is the shape regulated tokens already use elsewhere:
[ERC-3643](https://eips.ethereum.org/EIPS/eip-3643), the T-REX standard, where
an identity registry and a set of compliance rules together decide whether a
transfer may happen at all. The holder proves who they are to an identity
provider once and receives a credential naming their key. The gate asks for
proof of that credential on every spend, and for anything else the issuer's
rules require — that the sender is not on a sanctions list, that the credential
has not been revoked or expired.

A sender who fails a check does not make a non-compliant transfer: the transfer
does not happen. That is the design's strength, and it is about the token's
whole history rather than the payment in front of you — the rule ran on every
spend since the mint. An excluded or unidentified party may receive and hold the
asset, but cannot spend it while the rule rejects them. Passing the sender
checks does not establish that the funds were clean; the checks are only as good
as the provider's registry and the lists the issuer keeps. ERC-3643's other
half, gating who may receive, does not translate, which leaves the check on the
party letting go of the coin.

Design A, end to end. The credential comes once from the provider, and the
custodian resolves the sender without ever asking the sender.

```mermaid
sequenceDiagram
    participant Issuer
    participant IdP as Identity provider
    participant Wallet as Sender's wallet
    participant Chain
    participant Custodian
    Issuer->>Chain: mints the token, publishing its rule with it
    Wallet->>IdP: proves who the holder is, once, not per transfer
    IdP-->>Wallet: a credential naming the holder's key
    Chain-->>Wallet: the rule this token carries
    Wallet->>Wallet: proves the credential and passes the rule's checks
    Wallet->>Chain: the transfer, carrying a reference only the provider can open
    Note over Wallet,Chain: a sender the rule rejects cannot transfer at all
    Chain-->>Custodian: the coin arrives
    Custodian->>IdP: hands over the reference it found
    IdP-->>Custodian: the subject that reference names
    Note over Custodian: accept, reject, quarantine or escalate
```

**Making a transfer.** The wallet finds the rule and fetches the gate. The
credential comes once from the provider rather than per transfer. To spend, the
wallet proves it holds a valid one and that the gate's lists do not exclude it.
A holder without a credential cannot produce the proof and so cannot spend:
there is nothing to waive. Expiry and revocation are ordinary cases rather than
gaps, because the gate is a contract and can consult a list the issuer keeps
current.

**What reaches the chain.** One short reference per spend, blinded by a fresh
value and tied to that spend, legible to nobody but the provider the rule names.
The gate proves three things: the credential belongs to the party spending, a
provider the rule names issued it, and the reference opens to that party and
that spend. The circuit that authorizes the spend ties those claims to the coin
— its type is computed from this rule, and the party handed to the gate is the
one whose secret authorizes it. Nothing is asked of the sender afterwards, which
is what lets this design reach a sender the custodian has never met.

**How the custodian learns.** The custodian holds the coin and computes its
token type from the rule it reviewed. That alone says the gate ran at every hop,
before any reference is opened. The custodian still assesses whether that rule
provides the assurances it needs.

The transaction that created the coin lists the nullifiers of the coins spent to
fund it — the one-time markers that prevent double-spending — and nothing says
which funded this coin. The custodian takes the references those spends
published to the provider, which resolves them into the subjects they name. What
it keeps — the reference, the provider's answer, the credential's terms, the
rule's source — a third party can re-check.

The design can use proofs to support its answers without prescribing a
particular proof system. The provider remains trusted for the identity claims it
issues.

## Design B — a sealed record of every transfer

Design B is a gate that seals a record of every spend to an audience named by
the sender. A custodian can read the records sealed to the key behind its
shielded address without arranging disclosure with the sender. It may receive
only part of the evidence for a transaction.

Design B, end to end. No arrow returns to the sender: the custodian reads what
was sealed to it and assesses the evidence for its coin.

```mermaid
sequenceDiagram
    participant Issuer
    participant Wallet as Sender's wallet
    participant Chain
    participant Custodian
    Issuer->>Chain: mints the token, publishing its rule with it
    Chain-->>Wallet: the rule this token carries
    Wallet->>Wallet: seals who is sending and how much, to the address named as payee
    Wallet->>Chain: the transfer, carrying the sealed record
    Chain-->>Custodian: the coin arrives
    Custodian->>Chain: reads the records it can open
    Note over Custodian: opens them with the key it already holds — nobody is asked for anything
    Custodian->>Custodian: assesses the readable evidence for its coin
    Note over Custodian: accept, reject, quarantine or escalate
```

**Making a transfer.** Nothing to obtain beforehand, nobody to ask. The wallet
finds the rule, fetches the gate, and proves as for any guarded coin. The gate
takes the coin, the party spending it and the payee it is handed, and seals the
first two under the payee's key. The holder sees one extra proving step, no
ceremony.

**What reaches the chain.** The sealed record, one per spend. The gate proves it
a well-formed sealing, under the key it was handed, of the party spending and
the coin's value it was handed, so a wallet cannot seal a convenient lie in
their place. The circuit that authorizes the spend fixes those two as the coin's
own.

The disclosure address is the sender's choice. In a transaction with multiple
inputs and outputs, the custodian may therefore see only part of the available
evidence. A record can be addressed to a party that was never paid; comparing
its contents with a held coin does not prove which input funded that coin. The
proposed gates also require a sealing capability.

**How the custodian learns.** The transaction identifies the spent coins by
nullifier, without a unique funding relation between inputs and outputs. The
custodian considers those spends as candidates. It reads the records sealed to
its own address and no others, then compares their claims with the coin it
actually holds. Gaps can remain because the sender chooses each disclosure
audience. The custodian can reject evidence it finds insufficient after
receiving the token. A readable record says someone in that transaction claims
the payment, not that the coin came from them; a second party can add one. A
contract cannot be an audience at all, having no key to open anything.

The custodian keeps the sealed record, the contents it opened and the rule's
source, again re-checkable by a third party.

One alternative the design does not take: a standing key registered at mint — an
issuer's, or an analytics provider's — which can answer about any spend of that
token for its whole life, and so is a third party in every acceptance decision.

## Design C — a wrapping contract

Design C is a contract that re-issues an asset as one carrying a spend rule. The
sender deposits the original coins and receives a wrapped token in their place;
the custodian accepts only that token. The capture is not in the wrapping —
nothing in a deposit says who made it — but in the transfer afterwards: the
wrapped token carries a rule, and the transfer that pays the custodian is the
one that runs it and hands over the sender.

Transfers of the wrapped token use the ordinary transfer path, including inside
custodial infrastructure. They do not need a custodian-specific contract call
for every payment. The wrapper establishes no history for the asset before
deposit, and the wrapped token retains the disclosures its rule and minting
mechanism require.

Design C, end to end. The payment into the custodian runs the wrapped token's
rule.

```mermaid
sequenceDiagram
    participant Custodian
    participant Sender
    participant Wrapper as Wrapper contract
    participant Chain
    Custodian->>Sender: out of band, the token it will accept
    Sender->>Wrapper: deposits the original coins
    Note over Wrapper: nothing in the deposit says who made it, and nothing needs to
    Wrapper->>Sender: mints the wrapped token, holding the deposit as backing
    Sender->>Chain: transfers the wrapped token to the custodian
    Note over Chain: the wrapped token carries a rule, and this transfer runs it
    Chain-->>Custodian: the coin arrives, the sender captured with it
    Note over Custodian: accept, reject, quarantine or escalate
```

**Making a transfer.** The custodian's shielded address is exchanged out of
band. A token type is derived from the contract that minted it, so it names its
minter unforgeably, and a custodian accepting only that type has what it needs.
What this buys over the other two is that the original asset never had to carry
a rule: an issuer who never adopted one, or an asset minted long before the
mechanism existed, can still reach a custodian that requires one. The price is
the backing the wrapper holds, which splits fungibility and brings back
counterparty risk, solvency and censorship.

**What it establishes, and at what price.** The rule on the wrapped token is one
of the two above, so what the custodian learns is what that rule gives it, and
the capture happens on every hop the wrapped token makes rather than once. What
the wrapper cannot supply is history: the deposit proves nothing about who made
it — a shielded payment on its own never does — so the asset's life before it
was wrapped is cut off at the boundary. The wrapper must also be built so that
what it holds does not give away what each depositor put in. Its own records can
be kept closed; the exposure is the minting, which is public and carries the
amount, so the size of each payment shows unless the design does something about
it.

## Where they differ

Two things all three rest on, before the differences.

A gate is handed a key or a contract's address; neither is a person. Turning one
into a subject takes a registry: someone who attests that this key belongs to
that institution or individual, and answers when asked — Design A's identity
provider; Design B names nobody; Design C inherits whichever of the two its
wrapped token carries. The registry's terms are where the compliance judgment
lives, and are specified nowhere here.

The nullifier identifies the spend. The authorizing circuit fixes the spender
key, and the rule binds its claims to that spend. A registry supplies any
real-world identity assurance; the transaction does not establish which input
funded a received coin.

Four of
[MPS-0025](https://github.com/midnightntwrk/midnight-improvement-proposals/blob/main/mps/mps-0025-shielded-source-of-funds.md)'s
requirements fall out of the mechanism rather than any one design: that a
custodian can obtain evidence when it needs it; that shielded transfers do not
all become publicly traceable; that regulated workflows need no bespoke
agreement per transfer; and that permissionless transfers stay usable outside
regulated contexts.
[The shared-requirements appendix](source-of-funds-by-construction.html#shared-requirements)
assesses them. Four discriminate.

| Requirement                                                              | Design A                                                                                                                                                                                   | Design B                                                                                                                                                                            | Design C                                                                                                                                    |
| ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| The evidence supports a decision — accept, reject, quarantine, escalate  | A named subject and the claims about it, resolved through the provider — and every earlier spender passed the same checks, so an excluded holder cannot spend while the rule rejects them. | Sender and coin value in records sealed to the custodian; it can open them without asking, but may have incomplete evidence.                                                        | Whatever the wrapped token's own rule gives — but nothing about the asset's life before it was wrapped.                                     |
| Sender, recipient, amount and transaction graph stay shielded by default | A constant-size blinded reference per spend, legible to nobody but the provider; the blinded reference does not disclose the amount.                                                       | Sender and the coin's value become readable to whoever holds the address the sender names, and nobody else; the key named is the wallet's, so what it sees reaches past this asset. | As the rule the wrapped token carries, except that each mint publishes its amount, so payment sizes show unless the design works around it. |
| Disclosure reaches only the parties and the context that require it      | Per asset, at the moment it is asked for; the default is nothing, and only the provider can open a reference.                                                                              | A disclosure reaches only the address the sender names, and only its holder can read it; a custodian assesses whether the readable claims provide enough evidence for its coin.     | As narrow as the rule the wrapped token carries; the wrapper itself learns nothing about who deposited.                                     |
| The custodian can retain audit evidence for the decision it made         | The reference, the provider's answer and the rule's source, each re-checkable later.                                                                                                       | The readable records and the custodian's assessment; sender-selected audiences can leave gaps, and readable claims do not prove a unique funding relation.                          | What that rule leaves behind, plus the wrapper's public mint record.                                                                        |

## Where each breaks

**A fresh start at the wrapper.** Design C rules the wrapped token's hops and
none of the ones before it. Coins of unknown history go in; the custodian
receives the wrapped rule's evidence with its attribution limits. That evidence
establishes no history before wrapping and does not guarantee a resolved sender
identity or a unique funding relation.

**What none of them reaches.** None lets a recipient refuse an incoming coin. A
spend rule decides who may spend and never to whom — the payee a sender names is
a claim about who is being paid — so declining to be paid is a separate
construction, sketched in the proposal's _Guarding receipt as well as spending_.
And all three end at a key rather than a name: the registry resolving one into
the other is unspecified here, and the component most worth attacking.
