---
MPS: "xxxx"
Title: Inconsistent Casing of Names in Compact Interface Specifications
Authors:
  - Andrew Fleming (andrew-fleming)
Status: Draft
Category: Standards
Created: 15-DEC-2026
Requires: none
Replaces: none
MIP: none
---

<!--
 Copyright 2026 Midnight Foundation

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

Standards MIPs that define Compact contract interfaces do not agree on how to case the names they define.
Some use camelCase (for example, [MIP-0011](../mips/mip-0011-native-shielded-token.md)'s `tokenColor` and `totalSupply`),
and others use snake_case for their circuits (for example, [MIP-0012](../mips/mip-0012-native-asset-custody.md)'s `deposit_shielded` and `withdraw_unshielded`).
The circuits and ledger operators of the Compact standard library use camelCase
(`ownPublicKey`, `persistentHash`, `receiveShielded`, `sendImmediateShielded`).
None of these specifications states a casing rule.

On Midnight, the names a specification defines are part of its interface:
contracts, wallets, and DApps invoke circuits and read ledger fields by name
and the compiler copies those names into the generated TypeScript API exactly as written.
A name fixed by a specification cannot be changed by an implementer without breaking conformance.
Mixed casing is therefore not a style preference that each codebase can resolve for itself.
It is fixed into the interfaces and inherited by every implementation and integration.

Some of these specifications have been Accepted, though none is yet Implemented or Active.
The cost of aligning them rises as specifications are implemented,
extended by downstream MIPs, and hard-coded by wallets and contracts.
This MPS frames the absence of a shared naming convention so that a MIP can address it.

## Vision

A developer reading any Midnight Standards MIP sees the same naming convention for circuits, ledger fields, witnesses, and types.
That convention matches the Compact standard-library circuits their code already calls.
A contract that implements several standards, or a wallet that integrates them,
presents one consistent naming style to its callers without the implementer having to choose between conformance and consistency.
New MIP authors know which convention to follow before they write a specification
and reviewers can check conformance to it as a routine part of review rather than raising it case by case.

## Problem

**Specifications disagree, and no convention exists to settle it.**
No specification includes a naming section that addresses casing,
and the MIP template and [MIP-0001](../mips/mip-0001-mip-process.md) are silent on it.
Both styles have precedent on Midnight.
The Compact standard library itself used snake_case until compiler 0.23.104,
which renamed its circuits and ledger operators to camelCase (`hash_to_curve` became `hashToCurve`, `is_empty` became `isEmpty`)
and shipped a `fixup-compact` tool to migrate existing code.[^stdlib-rename]
That release left the library's struct fields in snake_case pending a runtime change.
Toolchain 0.32.106 took a second step in the same direction,
renaming the fields of the standard event structs to camelCase,[^event-rename] but the other struct fields remain snake_case today (`is_some`, `goes_left`, `mt_index`).
A specification that uses standard-library structs therefore contains some snake_case names whatever its own convention:
[MIP-0011](../mips/mip-0011-native-shielded-token.md)'s references to `mt_index` are an example.
The split in the names specifications define themselves, as of commit `afaaccc` on `main` (16 December 2026), is:

| Convention | MIPs | Example names defined |
|---|---|---|
| camelCase | [MIP-0004](../mips/mip-0004-fungible-token-standard-with-utxo.md), [MIP-0011](../mips/mip-0011-native-shielded-token.md), [MIP-0014](../mips/mip-0014-native-unshielded-token.md), [MIP-0029](../mips/mip-0029-midnight-agent-identity-standard.md), [MIP-0032](../mips/mip-0032-private-credential-registry.md) | `tokenColor`, `totalSupply`, `totalMinted`, `registerPrivate`, `addEvidence`, `proposeIssuer`, `acceptIssuer` |
| snake_case circuits | [MIP-0007](../mips/mip-0007-name-service-registry-and-resolver.md), [MIP-0012](../mips/mip-0012-native-asset-custody.md), [MIP-0013](../mips/mip-0013-account-authorisation.md), [MIP-0022](../mips/mip-0022-account-recovery.md), [MIP-0033](../mips/mip-0033-scoped-grants.md) | `deposit_shielded`, `withdraw_unshielded`, `rotate_enc_key`, `inbox_count`, `add_device`, `issue_grant` |

[MIP-0007](../mips/mip-0007-name-service-registry-and-resolver.md) mixes three styles: its circuits are snake_case (`change_owner`, `assert_is_owner`), some of its ledger fields are UPPER_SNAKE (`DOMAIN_OWNER`, `PARENT_DOMAIN`, `DEFAULT_FIELD`), and others are lowercase (`fields`, `domains`, `domains_owned`).
UPPER_SNAKE is commonly used for constants, but several of these fields are declared as writable `export ledger` fields rather than `sealed` ones.

Accepted specifications now include both conventions: four of the snake_case specifications ([MIP-0012](../mips/mip-0012-native-asset-custody.md), [MIP-0013](../mips/mip-0013-account-authorisation.md), [MIP-0022](../mips/mip-0022-account-recovery.md), and [MIP-0033](../mips/mip-0033-scoped-grants.md)) have been Accepted,
while the other Accepted MIPs that name Compact interface elements use camelCase.[^accepted]

Type names do not show the same split:
where specifications declare structs and enums, they use PascalCase (`DomainData`, `UserAddress`),
as do the standard-library types they reference (`ShieldedCoinInfo`).
The divergence is in value-level names: circuits, ledger fields, witnesses, struct fields, and parameters.

**Specifications mix conventions within their own text.**
A snake_case specification that calls camelCase standard-library circuits mixes both conventions.
[MIP-0012](../mips/mip-0012-native-asset-custody.md) shows this directly:
`deposit_shielded` is specified as claiming the coin through `receiveShielded`
and the custody circuits are specified alongside `sendShielded` and `sendImmediateShielded`.

**Implementers cannot fix it.**
An implementer of a snake_case specification must keep the specified names exactly,
or wallets and contracts written against the specification will not find them.
Names the specification does not fix, such as internal helpers and private circuits,
are free to follow the implementer's house style.
A conforming contract therefore mixes conventions within a single file, and reviewers must work out,
name by name, which names are fixed by the specification and which are not.

**The divergence compounds through dependencies.**
Four of the five snake_case specifications form a single dependency chain with [MIP-0030](../mips/mip-0030-ecdsa-account-authorisation.md), which fixes no Compact names of its own but refers to the chain's snake_case names (`add_device`, `auth_nonce`, `issue_grant`): [MIP-0013](../mips/mip-0013-account-authorisation.md) requires [MIP-0012](../mips/mip-0012-native-asset-custody.md); [MIP-0022](../mips/mip-0022-account-recovery.md) and [MIP-0030](../mips/mip-0030-ecdsa-account-authorisation.md) require [MIP-0012](../mips/mip-0012-native-asset-custody.md) and [MIP-0013](../mips/mip-0013-account-authorisation.md); [MIP-0033](../mips/mip-0033-scoped-grants.md) requires [MIP-0012](../mips/mip-0012-native-asset-custody.md), [MIP-0013](../mips/mip-0013-account-authorisation.md), and [MIP-0030](../mips/mip-0030-ecdsa-account-authorisation.md).
Each extension inherits the convention of the specification it builds on and adds more names under it ([MIP-0033](../mips/mip-0033-scoped-grants.md) alone introduces circuit families such as `add_device_with_jubjub` and `append_inbox_with_k256`).
A later author extending the chain faces a trade-off: diverging from the base specification splits the family, while following it adds more names in a convention that differs from the standard library.
The number of names that a future alignment would touch grows with each extension.

**The names cross language boundaries.**
The compiler copies circuit and ledger names, exactly as written and with no case conversion,
into the generated TypeScript bindings that DApps and wallets consume.[^ts-names]
JavaScript and TypeScript conventionally use camelCase,
so snake_case specifications expose snake_case names to TypeScript callers,
while camelCase specifications do not.
Specification authors already work around this:
[MIP-0007](../mips/mip-0007-name-service-registry-and-resolver.md)'s reference SDK (`@midnames/sdk`) presents its read operations to TypeScript callers in camelCase (`resolveDomain`, `getDomainInfo`, `getDomainFields`),
on top of a contract whose circuits are snake_case.
A DApp or wallet integrating, for example, [MIP-0011](../mips/mip-0011-native-shielded-token.md) tokens and [MIP-0012](../mips/mip-0012-native-asset-custody.md) custody sees both conventions side by side in one client API.

**The cost of addressing this rises over time.**
[MIP-0001](../mips/mip-0001-mip-process.md) expects no substantive changes to a specification once it is Proposed,
so renaming the interface of a Proposed or Accepted specification is a process decision for the MIP Editors or a superseding MIP, not a text edit.
No affected specification is yet Implemented or Active, but reference implementations already exist: [MIP-0030](../mips/mip-0030-ecdsa-account-authorisation.md) links to the Passport account contracts, which implement the account specifications under the names they fix.
Once wallets and deployed contracts depend on the names,
a rename means a transition period during which contracts expose both names and clients support both.
Other ecosystems have paid this cost:
Starknet's community moved its standards from camelCase to snake_case after contracts were deployed,
and widely used libraries shipped both casings of every interface function for a transition period before removing one.

## Use Cases

- **Implementing a snake_case standard with camelCase dependencies.**
  A developer implements [MIP-0012](../mips/mip-0012-native-asset-custody.md) using the Compact standard library and a camelCase contracts library.
  For the reasons set out under *Implementers cannot fix it*, the resulting contract mixes conventions.

- **A wallet supporting several standards.**
  A wallet integrates [MIP-0011](../mips/mip-0011-native-shielded-token.md) shielded tokens and [MIP-0012](../mips/mip-0012-native-asset-custody.md) contract custody, which are designed to be used together ([MIP-0012](../mips/mip-0012-native-asset-custody.md) custodies the native assets that [MIP-0011](../mips/mip-0011-native-shielded-token.md) tokens mint).
  Its client code calls `tokenColor()` and `totalSupply()` on one contract and `deposit_shielded()` and `withdraw_unshielded()` on another, through the same generated TypeScript API.

- **Extending an existing standard.**
  An author writes a new MIP that adds circuits to the custody account family.
  Following [MIP-0012](../mips/mip-0012-native-asset-custody.md)'s snake_case keeps the family internally consistent but widens the gap with the standard library;
  following the standard library's camelCase splits the family.
  Nothing tells the author which consistency matters more.

- **Writing a new standard.**
  A first-time MIP author defines a contract interface and looks for guidance on naming.
  The template is silent,
  and the existing Standards MIPs offer examples of both conventions in roughly equal numbers.
  The author must pick one without guidance, and either choice continues the split.

- **Reviewing a MIP.**
  An editor or reviewer notices that a draft uses a different casing from the specifications it relates to.
  With no convention to cite, the comment reads as a personal preference,
  and the author has no basis for deciding whether to change it.

## Goals

1. **A single convention.**
   There is one documented convention for casing the names that Standards MIPs define in Compact interfaces:
   circuits, ledger fields, witnesses, struct and enum members, parameters, and constants,
   as well as type names, which already agree in practice.

2. **Consistency with the standard library.**
   A conforming implementation that uses the Compact standard library can follow both the specification's names
   and the library's circuit names without mixing conventions in the names it defines.

3. **Clear scope.**
   It is unambiguous which names the convention governs and which it leaves to implementers.
   It is also clear how the convention relates to non-Compact code in MIPs (for example Rust or TypeScript examples), which follows its own language's conventions.

4. **A path for existing specifications.**
   Proposed specifications whose names do not follow the convention have a defined way to align before they are Accepted,
   and specifications that are already Accepted or depended on have a defined migration approach that does not break existing integrations.

5. **Reviewability.**
   Editors and reviewers can check a Standards MIP against the convention and cite it in review,
   so the question does not have to be constantly argued on each proposal.

6. **Timeliness.**
   The convention is settled before the affected specifications are implemented or deployed, while aligning them does not yet affect deployed contracts or wallets.

## Expected Outcomes

- Developers implementing one or several Midnight standards write contracts with one naming convention throughout, and code review no longer has to sort specified names from implementer-chosen ones.
- Wallets and DApps that integrate multiple standards present a consistent client API.
- MIP authors know the convention before they start writing, which shortens review and removes a recurring, low-value point of contention.
- Families of related standards (such as the custody account MIPs) can grow without increasing the cost of a later alignment.
- Midnight avoids a dual-name transition period of the kind other ecosystems went through after deploying standards with inconsistent naming.

## Open Questions

1. **Which names are in scope?**
   Should the convention cover only names a specification fixes (exported circuits, exported ledger fields, struct fields in public signatures), or also names that specifications use illustratively?
   For example, [MIP-0012](../mips/mip-0012-native-asset-custody.md) names an internal authorisation seam `require_authorised()` "hereafter" without making it part of the interface, and [MIP-0013](../mips/mip-0013-account-authorisation.md) and [MIP-0033](../mips/mip-0033-scoped-grants.md) then refer to it by that name.

2. **Does the convention extend beyond Compact?**
   Some Standards MIPs define non-Compact interfaces, such as JSON-RPC methods, DApp connector APIs, and serialized field names (for example [MIP-0015](../mips/mip-0015-wallet-derived-deterministic-secrets.md)'s wallet API and [MIP-0009](../mips/mip-0009-query-contract-state-rpc.md)'s RPC).
   Should those follow the same convention, their own ecosystem's conventions, or be out of scope?

3. **How should specifications that are already depended on migrate?**
   If a specification has been Accepted, or has implementations in use, by the time a convention is agreed, is a superseding specification with renamed interfaces sufficient, or must contracts expose both names for a transition period?

4. **How are dependent specification chains aligned?**
   For a chain such as [MIP-0012](../mips/mip-0012-native-asset-custody.md) → [MIP-0013](../mips/mip-0013-account-authorisation.md) → [MIP-0022](../mips/mip-0022-account-recovery.md) / [MIP-0030](../mips/mip-0030-ecdsa-account-authorisation.md) → [MIP-0033](../mips/mip-0033-scoped-grants.md), should all members align together, and who coordinates that?

5. **Prefixes and abbreviations.**
   Should the convention also address related naming questions that surfaced in the same survey, such as a leading underscore for module-internal circuits ([MIP-0011](../mips/mip-0011-native-shielded-token.md)'s `_mint`, `_burn`) and abbreviations inside names (`enc_key`, `eph_sk`)?
   Or should these be left for a separate effort to keep the convention narrow?

6. **Stability of the reference point.**
   The standard library has moved toward camelCase in two steps (circuits in compiler 0.23.104, event fields in toolchain 0.32.106), and its other struct fields have not yet followed.
   If the convention is tied to the Compact standard library, how should it treat the library's remaining snake_case struct fields, and what happens if the library's naming changes again in a future Compact release?

7. **Enforcement.**
   Is editor review sufficient, or should tooling (for example compiler warnings or a linter) check names in contracts that claim conformance to a standard?

## Recommended MIPs

- **Naming Convention for Compact Interface Specifications** (Standards, to be drafted).
  Should specify the casing convention for the names that Standards MIPs define in Compact interfaces, the scope of names it governs, how it applies to non-Compact interfaces in MIPs, and the migration path for existing Proposed and Accepted specifications.
  It addresses Goals 1 to 6 directly.
  [MIP-0021](../mips/mip-0021-domain-separation.md) (Domain-Separation Convention), which addresses [MPS-0027](./mps-0027-domain-separation.md), is a precedent for settling a cross-cutting convention as a Standards MIP.

How the existing specifications listed in the Problem section align, whether through revisions, superseding MIPs, or by leaving Accepted specifications unchanged, is for that MIP to settle (see Open Question 3).

## References

- [MIP-0001: Midnight Improvement Proposal Process](../mips/mip-0001-mip-process.md), which defines the Standards category as covering "standards and conventions related to application development, smart contract interfaces, data formats".
- [MPS-0027: Domain Separation for Midnight Hash Constructions](./mps-0027-domain-separation.md) and [MIP-0021: Domain-Separation Convention](../mips/mip-0021-domain-separation.md), a precedent for addressing a cross-cutting convention through an MPS and a Standards MIP.
- [Compact compiler changelog](https://github.com/LFDT-Minokawa/compact/blob/main/CHANGELOG_compactc.md): version 0.23.104 (PM 15538) renames standard-library circuits and ledger operators from snake_case to camelCase; version 0.23.111 (PM 9232) stops converting exported ledger-field names to camelCase in generated TypeScript.
- [Compact toolchain changelog](https://github.com/LFDT-Minokawa/compact/blob/main/CHANGELOG.md): toolchain 0.32.106 renames standard event fields to camelCase.
- [PEP 8: Style Guide for Python Code](https://peps.python.org/pep-0008/) and [Rust RFC 430: Finalizing naming conventions](https://rust-lang.github.io/rfcs/0430-finalizing-naming-conventions.html), examples of ecosystems that settled naming through their own proposal processes.
- [The Great Interface Migration](https://community.starknet.io/t/the-great-interface-migration/92107), Starknet discussion to resolve mixed casings.

[^stdlib-rename]: [Compact compiler changelog](https://github.com/LFDT-Minokawa/compact/blob/main/CHANGELOG_compactc.md), compiler version 0.23.104, language version 0.15.103 (PM 15538). The entry is already present in the initial import of the public Compact repository on 30 September 2025; every Standards MIP surveyed here was created in 2026, after the rename.

[^event-rename]: [Compact toolchain changelog](https://github.com/LFDT-Minokawa/compact/blob/main/CHANGELOG.md), toolchain version 0.32.106: "Renames event fields to follow camelCase".

[^accepted]: [MIP-0002](../mips/mip-0002-public-contract-log-emission.md) (Core) specifies the standard Compact event structs with camelCase fields (`contractAddress`, `domainSep`, `tokenType`), matching the toolchain's rename of event fields to camelCase in toolchain 0.32.106. [MIP-0018](../mips/mip-0018-on-chain-token-metadata.md) (Standards) says a contract exposes a metadata circuit, "conventionally `publishMetadata()`", and optionally `setMetadata(...)`. Neither falls within the survey above: MIP-0002 is a Core MIP that fixes event struct fields rather than a contract's circuits, and MIP-0018 suggests a circuit name rather than fixing one.

[^ts-names]: Since compiler version 0.23.111 (PM 9232), the compiler no longer converts exported ledger-field names to camelCase in the generated TypeScript; see the [Compact compiler changelog](https://github.com/LFDT-Minokawa/compact/blob/main/CHANGELOG_compactc.md). Observed with compiler 0.36.1.

## Acknowledgements

To be completed as reviewers and community members contribute feedback.

## Copyright

This MPS is licensed under CC-BY-4.0.
