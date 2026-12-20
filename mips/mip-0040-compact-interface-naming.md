---
MIP: "0040"
Title: Naming Convention for Compact Interface Specifications
Authors:
  - Andrew Fleming (andrew-fleming)
Status: Proposed
Category: Standards
Created: 2026-12-17
Requires: none
Replaces: none
MPS: MPS-0059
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

Standards MIPs that define Compact contract interfaces do not agree on how to case the names they fix.
Some use camelCase (`tokenColor`, `totalSupply`) and others use snake_case (`deposit_shielded`, `enc_key`).
[MPS-0059](../mps/mps-0059-compact-interface-name-casing.md) documents the split and what it costs.

Two kinds of name carry that cost.
An exported circuit's name is what other parties call, and a ledger field's name is what they read.
The Compact compiler copies these names unchanged into the TypeScript API it generates for wallets and DApps.
In Compact source they are written beside the circuits of the Compact standard library, which are camelCase.

This MIP specifies a casing convention for those two kinds of name and nothing else.
In a Standards MIP, the exported circuits and the ledger fields that the specification defines must be camelCase,
optionally prefixed with a single underscore.
It leaves open the casing of pure circuits that take no parameters, which a specification can use to expose a constant.

The convention binds new Standards MIPs.
It does not require any Accepted specification to change,
and it says how an existing specification aligns if its authors and the MIP Editors choose to.

## Motivation

A Standards MIP that defines a Compact contract fixes names that every implementation must reproduce exactly.
Two kinds of name matter to everyone who integrates the contract:
the circuits they call and the ledger fields they read.
The compiler copies these names unchanged into the generated TypeScript,
so the names a specification chooses are the API that DApps and wallets program against.

Neither the MIP template nor [MIP-0001](./mip-0001-mip-process.md) says how these names are cased,
and no existing specification states a rule.
The Standards MIPs that define Compact interfaces therefore divide between camelCase and snake_case,
as MPS-0059 sets out.
The result is the position a token standard would be in if one specification defined `transferFrom` and the next defined `transfer_from`.
A wallet that integrates specifications from both groups calls `totalSupply()` on one contract and `deposit_shielded()` on another through the same generated API.
A contract that implements a snake_case specification and calls the standard library,
as [MIP-0012](./mip-0012-native-asset-custody.md)'s custody circuits do, mixes both conventions in one file.
A new author has nothing to conform to, and a reviewer has nothing to cite.

A specification cannot settle this for itself, because its names are used beside names it does not control:
the standard library's and other specifications'.
The decision is cross-cutting, like the domain-separation convention of [MIP-0021](./mip-0021-domain-separation.md),
and belongs in one Standards MIP that other specifications cite.

This MIP is deliberately narrow.
It prescribes casing only for the names that callers and readers of a contract depend on,
and is silent on the rest of a specification's naming.

## Specification

The key words "MUST", "SHOULD", and "MAY" are to be interpreted as described in RFC 2119.

### Terms

A specification **defines** a name when a conforming implementation must declare it exactly as the specification writes it.

An **exported circuit** is a circuit declared with `export`, in a contract or in a module.
A circuit that a specification presents as callable on a contract,
or as exported from a module, is an exported circuit whether or not the specification writes the keyword.

A **ledger field** is any field declared with `ledger`,
whether or not it is also declared `export` or `sealed`.

### Scope

This convention governs the exported circuits and the ledger fields that a Standards MIP defines,
except a circuit declared `pure` that takes no parameters.
It sets no rule for such a circuit, or for any other name.

A name that a specification takes from the Compact standard library, from the Compact language,
or from another specification is not one it defines, and is used as it is spelled there.

The convention applies to Compact.
Interfaces in other languages, such as TypeScript APIs and JSON-RPC methods,
follow the conventions of their own language or protocol.

### Casing rule

1. A name this convention governs MUST be camelCase:
   the name is made of ASCII letters and digits only, begins with a lowercase letter,
   and marks the start of each later word with an uppercase letter.
   Examples: `depositShielded`, `totalSupply`, `encKey`.
2. The name MAY begin with a single underscore, as in `_mint`.
   The rest of the name follows rule 1.
   This MIP assigns the underscore no meaning.
3. A governed name therefore matches `^_?[a-z][A-Za-z0-9]*$`.
   It contains no underscore after its first character and does not begin with an uppercase letter.
4. The rule is the same for every governed name.
   `sealed` ledger fields are not exceptions.

This MIP does not prescribe how acronyms, abbreviations, or digits are cased within a name:
`tokenUri` and `tokenURI` both conform.

### Conformance

A Standards MIP conforms when every name this convention governs follows the [casing rule](#casing-rule).
The one exception is set out under [Extensions of non-conforming specifications](#extensions-of-non-conforming-specifications).

A specification that is not a Standards MIP MAY adopt the convention by citing this MIP.

### Applicability

1. **New specifications.** A Standards MIP that enters Draft after this MIP is Accepted MUST conform.
2. **Draft and Proposed specifications.**
   A Standards MIP that is Draft or Proposed when this MIP is Accepted SHOULD conform before it is Accepted.
   Renaming an interface is a substantive change,
   so for a Proposed specification the MIP Editors decide how the change is reviewed.
3. **Accepted specifications.** This MIP does not require an Accepted specification to change.
   An Accepted specification MAY align through a revision that the MIP Editors approve,
   or through a superseding MIP.

### Extensions of non-conforming specifications

A MIP that adds exported circuits or ledger fields to a contract whose interface a non-conforming specification defines MAY follow that specification's casing for the names it adds to that contract,
so that one contract does not mix conventions.
It MUST say that it does so.
Names it defines in any other contract or module MUST conform.
If the base specification aligns, its extensions SHOULD align with it.

### Aligning an existing specification

The following applies to a specification that renames its interface to conform.

1. Specifications that between them define the interface of one contract SHOULD align together.
2. Where a value is derived from a circuit's name, such as a domain-separation tag,
the specification MUST state the value that results from the new name.

The conversion from snake_case or UPPER_SNAKE is mechanical: split the name at its underscores, lowercase each word, capitalise the first letter of every word after the first, and join them.
For example, `deposit_shielded` becomes `depositShielded`, `add_device_with_jubjub` becomes `addDeviceWithJubjub`, and `DOMAIN_OWNER` becomes `domainOwner`.
A single leading underscore is kept.

### Versioning

Until this MIP is Accepted, it is versioned by its revision history.
After acceptance, a change to the convention requires a new MIP that lists this one in `Replaces`.

## Rationale

### Why exported circuits and ledger fields

These are the names that callers and readers of a contract must use exactly as a specification writes them: a circuit is called by name, and a ledger field is read by name.
They are also where existing specifications disagree.

This MIP is silent on every other kind of name.
A convention is easier to adopt, and to check in review, when it covers what interoperability needs and no more.
If divergence elsewhere proves costly, a later MIP can extend the convention.

### Why camelCase

- **The standard library.** Compiler 0.23.104 renamed the standard library's circuits and ledger operators from snake_case to camelCase (`hash_to_curve` became `hashToCurve`, `is_empty` became `isEmpty`) and provided a tool to migrate existing code.
  A contract that implements a snake_case specification and calls these circuits mixes both conventions.
- **The generated TypeScript.** Until compiler 0.23.111, the compiler converted exported ledger-field names to camelCase in the generated TypeScript.
  It now copies them as written, so a name is camelCase in a client's code only if the specification made it so.
  TypeScript conventionally uses camelCase for functions and properties.
- **Accepted precedent.** [MIP-0018](./mip-0018-on-chain-token-metadata.md) suggests camelCase circuit names (`publishMetadata`, `setMetadata`).
- **Existing specifications.** [MIP-0004](./mip-0004-fungible-token-standard-with-utxo.md), [MIP-0011](./mip-0011-native-shielded-token.md), [MIP-0014](./mip-0014-native-unshielded-token.md), [MIP-0029](./mip-0029-midnight-agent-identity-standard.md), and [MIP-0032](./mip-0032-private-credential-registry.md) already conform.

snake_case has precedent too: Midnight's ledger is written in Rust, and the standard library used snake_case before compiler 0.23.104.
It was not chosen because a specification's names are written beside the standard library's circuits and called from TypeScript, and in both places snake_case would be the exception.

The convention is stated in its own terms and not as "whatever the standard library uses".
A future change to the standard library's naming would not change what this MIP requires; it would be a reason to propose a new MIP.

### Why the underscore prefix is permitted

Specifications that otherwise conform already use it.
[MIP-0011](./mip-0011-native-shielded-token.md) exports its mint and burn circuits as `_mint` and `_burn`: building blocks with no authorization of their own, which a consuming contract must gate.
[MIP-0014](./mip-0014-native-unshielded-token.md) exports `_mint` in the same way.
Forbidding the prefix would make both non-conforming over a marker that does not affect casing, and defining what it means would take this MIP beyond casing.

### Why constant circuits are left open

Compact has no constant declarations outside a circuit body,
so a specification that exposes a constant does so as a pure circuit that takes no parameters.
Libraries name such circuits in UPPER_SNAKE (`DEFAULT_ADMIN_ROLE` in [OpenZeppelin Compact Contracts](https://github.com/OpenZeppelin/compact-contracts)),
as Ethereum's standards do (`DOMAIN_SEPARATOR` in ERC-2612).
No Standards MIP defines one yet, so there is no divergence to resolve,
and a pure circuit is evaluated by the client, not called on the contract.
This MIP therefore sets no rule for them.

`sealed` ledger fields are not treated the same way.
They are ledger values that clients read, and existing specifications already case them both ways:
[MIP-0011](./mip-0011-native-shielded-token.md) in camelCase (`_decimals`)
and [MIP-0007](./mip-0007-name-service-registry-and-resolver.md) in UPPER_SNAKE (`PARENT_DOMAIN`),
beside writable ledger fields that it also names in UPPER_SNAKE (`DOMAIN_OWNER`).
They follow the casing rule like any other ledger field.

### Why Accepted specifications are not required to change

Renaming an implemented specification is not a text edit.
A circuit's name is how a deployed contract is called, so a rename changes every contract that implements the specification and every client that calls it.
For the account specifications it changes more than a label: [MIP-0013](./mip-0013-account-authorisation.md) derives each gated circuit's signing tag from the ASCII string `"midnight:account:auth:v1:<circuit-name>"`, so a rename changes what wallets sign.
[MIP-0001](./mip-0001-mip-process.md) also expects no substantive modification to a specification once it is Proposed.

The MIP Editors have accepted those specifications.
Whether aligning them is worth the cost depends on how far their implementations have progressed, which their authors and the Editors are best placed to judge.
This MIP therefore requires conformance of new work and gives existing specifications a defined way to align.

### How this MIP answers MPS-0059

| Open question in MPS-0059 | This MIP |
|---|---|
| 1. Which names are in scope? | Exported circuits and ledger fields that a specification defines. No other name is prescribed, including internal ones such as [MIP-0012](./mip-0012-native-asset-custody.md)'s `require_authorised`. |
| 2. Does the convention extend beyond Compact? | No. Other languages and protocols follow their own conventions. |
| 3. How should specifications that are already depended on migrate? | They are not required to. One that aligns does so through an approved revision or a superseding MIP. |
| 4. How are dependent specification chains aligned? | Together, when they define one contract's interface. Until then, an extension may follow its base specification. |
| 5. Prefixes. | A single leading underscore is permitted. |
| 6. Stability of the reference point. | The convention is stated in its own terms, so a change to the standard library's naming does not change this MIP. |
| 7. Enforcement. | Review by the MIP Editors. The rule can be checked by pattern (see [Testing](#testing)); tooling is outside this MIP. |

### Alternatives considered

- **No convention.** This is the current position, and MPS-0059 documents its result.
- **snake_case.** Not chosen, for the reasons under [Why camelCase](#why-camelcase).
- **A convention for more kinds of name.** Rules for names that are not called or read, such as parameters and type names, would add points to dispute and names for existing specifications to change, without a comparable benefit to callers and readers.
- **Requiring every existing specification to rename.** Not chosen, for the reasons under [Why Accepted specifications are not required to change](#why-accepted-specifications-are-not-required-to-change).
- **Requiring aliases under both names.** A contract could export a camelCase circuit that calls the snake_case one.
  Not chosen: an alias is a second entry point to the same operation, which adds to what a contract must secure and what a client must choose between.
- **Enforcement by the compiler.** A compiler warning could flag non-conforming names in implementations.
  This MIP governs specifications, and changes to the toolchain are outside its scope.

## Path to Active

### Acceptance Criteria

- The convention is ratified through the MIP process.
- At least one Standards MIP that defines a Compact interface and enters Draft after this MIP is Accepted cites it and conforms.

### Implementation Plan

1. Ratify the convention through the MIP process.
2. MIP Editors and reviewers apply it when reviewing Standards MIPs that define Compact interfaces.
3. Notify the authors of the specifications listed under Backwards Compatibility Assessment, so that they can decide whether to align and, for the Accepted specifications, whether to do so before implementation proceeds further.

## Backwards Compatibility Assessment

This MIP changes no protocol, ledger, compiler, or standard-library behaviour, and requires no hard fork.
It does not by itself change any existing specification.

The following assessment is as of commit `4aa830b` on `main` (16 December 2026).

Standards MIPs that define Compact interfaces and already conform: MIP-0004, MIP-0011, MIP-0014, MIP-0029, and MIP-0032.

Standards MIPs that define Compact interfaces and do not conform:

| Specification | Status | Examples of non-conforming names it defines |
|---|---|---|
| [MIP-0007](./mip-0007-name-service-registry-and-resolver.md) | Proposed | Circuits `change_owner`, `transfer_domain`; ledger fields `DOMAIN_OWNER`, `PARENT_DOMAIN`, `domains_owned` |
| [MIP-0012](./mip-0012-native-asset-custody.md) | Accepted | Circuits `deposit_shielded`, `withdraw_unshielded`; ledger fields `enc_key`, `inbox_count` |
| [MIP-0013](./mip-0013-account-authorisation.md) | Accepted | Circuits `add_device`, `remove_device`; ledger fields `auth_nonce`, `device_epoch` |
| [MIP-0022](./mip-0022-account-recovery.md) | Accepted | Circuits `publish_recovery_session`, `recover_cancel` |
| [MIP-0033](./mip-0033-scoped-grants.md) | Accepted | Circuits `issue_grant`, `revoke_grant`; ledger field `grant_generation` |

[MIP-0030](./mip-0030-ecdsa-account-authorisation.md) defines no circuits or ledger fields of its own.
It refers to names that MIP-0013 and MIP-0033 define, and would follow them if they align.

Under [Applicability](#applicability), MIP-0007 should align before it is Accepted, and the four Accepted specifications may align but are not required to.
MIP-0012, MIP-0013, MIP-0022, and MIP-0033 define one account contract's interface between them, so under [Aligning an existing specification](#aligning-an-existing-specification) they should align together.
Aligning them would mean updating:

- the text of each specification, including the names that the others refer to;
- MIP-0013's per-circuit signing tags, which embed circuit names, and the test vectors built from them;
- reference implementations, such as the Passport account contracts that MIP-0030 links to, which export circuits and ledger fields under the specifications' names (`deposit_shielded`, `enc_key`);
- SDKs and wallets that call the contracts by name;
- any test-network deployments.

Until they align, a MIP that extends the account contract may follow its casing under [Extensions of non-conforming specifications](#extensions-of-non-conforming-specifications).

## Security Considerations

Casing is not a security property, and a conforming name is no safer than a non-conforming one.

One consideration arises when an existing specification is renamed.
Where a specification derives a domain-separation tag from a circuit's name, as MIP-0013 does, renaming the circuit changes the tag.
A signature made for the old name does not verify under the new one, so a wallet and the contract it signs for must change together.
[Aligning an existing specification](#aligning-an-existing-specification) therefore requires a renamed specification to state the new values.

## Implementation

This MIP is a convention that authors of Standards MIPs follow and that MIP Editors and reviewers check.
It introduces no artefact and needs no change to the ledger, the compiler, or the standard library.
For the specifications listed under Backwards Compatibility Assessment, whether to align is a decision for their authors and the MIP Editors.

## Testing

The casing rule can be checked by pattern: every name this convention governs, in a specification's Compact code or in its reference implementation, matches `^_?[a-z][A-Za-z0-9]*$`.

A pattern cannot tell whether a name marks its word boundaries (`depositshielded` matches it), nor which names a specification defines.
Both are checked in review.

## References

- [MPS-0059: Inconsistent Casing of Names in Compact Interface Specifications](../mps/mps-0059-compact-interface-name-casing.md), the problem statement this MIP answers.
- [MIP-0001: Midnight Improvement Proposal Process](./mip-0001-mip-process.md).
- [MIP-0021: Domain-Separation Convention](./mip-0021-domain-separation.md), a precedent for settling a cross-cutting convention as a Standards MIP.
- [MIP-0018: On-Chain Token Metadata Emission](./mip-0018-on-chain-token-metadata.md), an Accepted specification that suggests camelCase circuit names.
- [MIP-0013: Multi-key Account Authorisation for Custody Contracts](./mip-0013-account-authorisation.md), section 5.1, on signing tags derived from circuit names.
- [Compact compiler changelog](https://github.com/LFDT-Minokawa/compact/blob/main/CHANGELOG_compactc.md): version 0.23.104 (PM 15538), standard-library circuits and ledger operators renamed to camelCase; version 0.23.111 (PM 9232), exported ledger-field names no longer converted to camelCase in the generated TypeScript.
- RFC 2119: Key words for use in RFCs to Indicate Requirement Levels.

## Acknowledgements

To be completed as reviewers and community members contribute feedback.

## Copyright Waiver

All contributions (code and text) submitted in this MIP must be licensed under the Apache License, Version 2.0.
Submission requires agreement to the Midnight Foundation Contributor License Agreement, which includes the assignment of copyright for your contributions to the Foundation.
