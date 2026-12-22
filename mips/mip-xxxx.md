---
MIP: xxxx
Title: Typed signing for Midnight wallet operations
Authors:
  - Facundo Lerena (faculerena)
Status: Draft
Category: Standards
Created: 2026-12-21
Requires: "MIP-0031: Midnight Message Signing"
Replaces: none
MPS: none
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

A wallet should be able to show “Send 25 base units of this asset from this account to this recipient” and sign precisely the values it showed. Today a Midnight application can request a signature over a digest. The wallet cannot infer the action, and the receiving contract cannot tell whether the user saw an explanation.

This proposal defines an optional `signTypedData` connector method. A wallet recognizes a versioned operation, validates its fields against a trusted local definition, constructs the approval screen, and signs a distinct message format. A verifier independently reconstructs that format from the action it will execute. The signed domain binds the network, verifying contract, requesting origin, scheme and operation schema. Each approval carries a nonce and deadline.

Version 1 covers flat, fixed-width records with deliberately limited display semantics. It supports both Midnight unshielded signing schemes at the connector boundary. A contract chooses which profiles and schemes it verifies. An illustrative unshielded grant withdrawal shows how an account contract could adopt the standard through a separate amendment.

## Motivation

MIP-0031 specifies how to sign bytes. A 32-byte request can represent a login challenge or a withdrawal. Showing a dApp-supplied explanation beside those bytes leaves the wallet unable to check their relationship. Even a correct preview added to one method would be ineffective if the identical signature could be requested through ordinary message signing.

MIP-0033 §3.2 restricts wallet-provider keys using the connector envelope to read access. It explicitly calls for decoded grant calls with per-call confirmation. This proposal supplies a format and wallet behavior for that discussion. It leaves the existing restriction in force.

EIP-712 supplies the model for separating a type, domain and values. This proposal uses Midnight's signing schemes and fixed-width byte encodings. Ethereum signatures are outside its scope.

## Specification

The key words MUST, MUST NOT, SHOULD and MAY are interpreted as in RFC 2119 and RFC 8174. Unless marked informative, the rules in this section are normative.

### 1. Trusted profiles

A profile defines one operation. It fixes its identifier, ordered fields, units, display rules, permitted schemes, verifier semantics and replay state. The wallet MUST match the network, contract and profile to a trusted definition independently of the requesting application. A versioned built-in allowlist is sufficient. A verifier upgrade that changes meaning requires a new profile version and wallet review. A wallet unable to establish that the definition applies MUST refuse.

The canonical schema is ASCII with this grammar. Repetition bounds apply to bytes.

```text
schema  = profile "(" field *15("," field) ")"
profile = name "." name "." version
version = [1-9][0-9]{0,3}
name    = [a-z][a-z0-9_]{0,31}
field   = name ":" type
type    = "bytes32" / "u64" / "u128"
```

Here `*15` means zero to fifteen additional fields. No whitespace or trailing delimiter is permitted. The names within a record MUST be unique. The identifier components are publisher, operation and revision. Publication does not grant authority over a name. Any change to interpretation, field name, type, order or display units requires a new revision. Profiles MUST specify every value needed to understand the authorized effect. Opaque instructions, caller-defined labels, generic “sign this hash” profiles and hidden additional transfers are forbidden.

### 2. Connector boundary

A connected wallet MAY implement the following interface. Absence means unsupported. All fields are required.

```ts
type Scheme = "schnorr_bip340" | "ecdsa_secp256k1_sha256"
type RequestV1 = {
  version: "1"
  scheme: Scheme
  network: string
  contract: string
  origin: string
  schema: string
  nonce: string
  expiresAt: string
  values: Record<string, string>
}
type ApprovalV1 = {
  version: "1"
  scheme: Scheme
  verifyingKey: string
  signature: string
  digest: string
}
type ProfileQueryV1 = Pick<RequestV1, "version" | "scheme" | "network" | "contract" | "origin" | "schema">
type TypedSigningError = {
  code: "InvalidRequest" | "UnsupportedProfile" | "ContextMismatch"
      | "Expired" | "UserRejected" | "SigningFailed"
  message: string
}
interface TypedSigning {
  supportsTypedData(query: ProfileQueryV1): Promise<boolean>
  signTypedData(request: RequestV1): Promise<ApprovalV1>
}
```

Wallets offering version 1 MUST expose both methods on the connected interface. Applications MUST check for both before use. For a valid query matching the connected context, `supportsTypedData` returns true only if the wallet supports that exact schema, scheme and deployment. An unknown profile returns false. Discovery MUST NOT prompt, sign, enumerate profiles or check grant ownership. A positive result neither authorizes a request nor replaces validation at signing time.

For either method the connector MUST take one isolated snapshot. For signing, validate before prompting and use that same snapshot through signing. Accept only plain data records with exactly the specified keys and primitive strings. Reject accessors, duplicate wire keys before JSON object construction, missing or extra fields, unknown versions, unknown schemes, and inputs beyond the grammar. JSON member order has no significance. A request includes no caller-supplied digest, rendering template or arbitrary type definitions. Both methods MUST reject raw bytes in place of the record.

- `network` and `contract` are nonzero bytes32 values. Each deployment MUST publish a single canonical network identifier in its trusted profile metadata, shared by all profiles for that network. Use the 32 bytes of the network's genesis block hash in displayed hexadecimal order. Where networks share a genesis hash or lack a stable one, the deployment MUST instead publish a unique, immutable 32-byte network identifier and its mapping to the network. Wallets and verifiers MUST pin the same mapping independently of the dApp. Network names, RPC URLs and caller-provided mappings are insufficient. `contract` is the raw verifying contract address. The wallet MUST check both independently and reject ambiguous mappings.
- `origin` is the lowercase ASCII RFC 6454 serialization of the requesting HTTPS origin as in MIP-0033 §4.4. Require the browser-observed top-level origin, omit the default port, keep a non-default port and use ASCII IDNA labels. Reject a mismatch, opaque origins, frames and sessions without independently authenticated origin metadata. Version 1 defines no native-app origin assertion.
- `scheme` MUST match the connected unshielded key. Check that key against the connected address using MIP-0003. Never silently switch accounts or schemes. Recheck the connection, network and origin before signing.
- `nonce` is a u64 sequence number in the profile's replay state. `expiresAt` is a nonzero u64 exclusive Unix deadline in seconds. Wallets MUST reject expired requests, including after the prompt, and SHOULD warn on long validity.
- `values` MUST contain exactly the fields in the trusted schema. A bytes32 string is exactly 64 lowercase hexadecimal characters without a prefix. Unsigned integers use shortest ASCII decimal strings, zero or a nonzero digit followed by digits, within the declared range. Floating-point conversion is prohibited.

Both methods MUST reject failures with a `TypedSigningError` record. Use `InvalidRequest` for malformed input and `ContextMismatch` for a disconnected or mismatched origin, account, scheme or network. Signing uses `UnsupportedProfile` for a well-formed but unsupported profile or deployment, `Expired` for a passed deadline and `UserRejected` for declined consent. Use `SigningFailed` for other internal failures. The message is human-readable and MAY be localized. Applications MUST branch on the code alone. Errors MUST NOT include signatures, request values or key material. A caller MUST NOT fall back to `signData` for the same authorization.

### 3. Encoding and signature

Let H be one SHA-256, || concatenation, and quoted text raw ASCII. Each domain tag follows MIP-0021, with no padding or terminator. The literal draft namespace `mip-xxxx` changes upon numbering. Draft signatures and vectors MUST NOT be used in production.

```text
S = H("mip-xxxx:typed:schema[v1]" || ASCII(schema))
O = H("midnight:account:grant:origin:v1" || ASCII(origin))
D = H("mip-xxxx:typed:domain[v1]" || network || contract || O || schemeByte)
V = H("mip-xxxx:typed:values[v1]" || S || encode(values))
M = "mip-xxxx:typed:approval[v1]" || D || V || LE8(nonce) || LE8(expiresAt)
digest = H(M)
```

O reuses the exact MIP-0033 browser origin hash. Scheme byte 0x01 means BIP-340 and 0x02 means ECDSA. Decode bytes32 from hex in written order. Encode values in schema order, without names, lengths or padding. Encode u64 and u128 as exactly 8 and 16 little-endian bytes respectively. No JSON serialization enters the digest.

Sign the 32-byte digest directly as the BIP-340 message or as the ECDSA digest per MIP-0031 §3, replacing only its message construction. Do not hash the digest again or apply the ordinary message prefix. Use MIP-0031 §5 key, signature and low-S rules. Return the digest in bytes32 hex and an explicit matching scheme. The result is a distinct type without the ordinary `data` member. Wallets MUST isolate this signing domain from every other signing API available to the same key.

### 4. Consent and execution

The wallet MUST require a new, explicit confirmation per request. Render from the validated record using the trusted profile. Show the action, observed origin, active signer, network, verifying contract, account being affected, deadline and all effect-bearing fields before approval. Make the exact asset identifier, amount in base units, full destination and authority being used available without trusting a website. Show nonce, scheme, profile revision and technical IDs in accessible details. Do not use dApp-provided icons, token decimals or names as evidence of identity. Reject a request the signing device cannot display faithfully.

A verifier MUST independently obtain the authorized key, permitted scheme, schema, expected origin hash and network. It MUST reconstruct the digest from those values, its own address, the action inputs it consumes and the live nonce. Reject a mismatched response digest if present, bad encoding, wrong key, invalid signature, expired approval or stale nonce. A contract need not receive the connector response object. It MUST verify the signature over its own reconstructed digest, check the underlying authority and consume the nonce atomically with execution. Reject overflow. A renewed authority MUST start a distinct replay domain or preserve the old nonce progression. A failed operation MUST NOT consume the approval. A signature cannot by itself prove that an honest display was used.

### 5. Example profile, informative

```text
passport.withdraw_unshielded.1(grant_id:bytes32,issued_at:u64,color:bytes32,amount:u128,recipient:bytes32)
```

The fixture maps the example network to 32 bytes of `0x11`. The grant is the authority, the verifying contract is the paying ACC, and the recipient is a user address. The example excludes contract recipients, shielded inputs and multi-action requests. A wallet might show the following summary, with the full identifiers in the actual confirmation.

```text
Send 25 base units to a user
Requested by https://coffee.example
Pay from Passport account 22…22 on the example network
Asset 44…44     Recipient 55…55
Use spending grant 33…33, request 7
Expires 2030-01-01 00:00:00 UTC
```

A future MIP-0033 amendment would need a distinct typed credential identity bound to the key, signing mode, scheme, origin hash, slot and ACC. Enrollment would authorize that identity explicitly. The verifier would derive the grant ID, load the live record, match its issuance revision and nonce, enforce expiry and scope, and use exactly the asset, amount and user recipient passed to withdrawal. It would then verify the typed signature and update spend and nonce atomically. Per-call expiry cannot extend a grant. An ordinary envelope-1 grant remains unusable for spending. The example does not allocate an envelope number.

## Rationale

A counterexample motivates the separate method. Suppose the typed API computes a digest and passes that digest to the existing `signData` method. A different site could request ordinary signing of those same bytes. A contract receiving the result would have no way to distinguish the two approval flows. Here the wallet constructs a dedicated preimage beginning with a typed approval tag. A conforming MIP-0031 producer always constructs a different preimage starting with its own prefix.

EIP-712 offers nested application-supplied types. A flat type with a trusted renderer is easier to implement consistently in extensions, hardware devices and fixed-width Compact circuits. It trades generality for a verifiable first profile. The same schema hash can be precomputed by a contract. Arbitrary strings, arrays, optional fields, blind commitments, private inputs and recursive types require separate design work.

The network and verifier identify where an action is valid. The observed origin identifies who requested it. The schema distinguishes a user payment from a contract payment even if the recipient bytes happen to match. A verifier with no independently trusted origin policy cannot claim origin-restricted authorization.

## Path to Active

### Acceptance Criteria

- Two independently maintained wallets and one hardware or constrained-device implementation agree on the approved fields, error behavior and published byte vectors.
- Two independent encoders, including a Compact implementation, agree on positive and negative fixtures. Publish verifiable signatures for both schemes and an end-to-end example for each scheme claimed by a consuming contract.
- A connector integration demonstrates account changes, refusal, expired approval, untrusted origins and the absence of fallback. A verifier demonstrates single use, concurrent submission, reissuance, wrong network and rejected ordinary-message signatures.
- Publish a review of trusted profile distribution, display completeness, signing-domain isolation and the privacy of the first profile. Record proving cost separately from wallet latency.

### Implementation Plan

1. Review the signing boundary and origin model with connector, wallet and hardware implementers. Settle profile distribution and error names. Coordinate with MIP-0031 editors.
2. Assign the final namespace, regenerate vectors and freeze the method, schema grammar and signature formats. Publish a wallet test harness.
3. Pilot one unshielded operation with a dedicated test verifier. Submit separate changes for any MIP-0033 grant use or MIP-0013 and MIP-0030 owner authorization. Measure circuit costs and audit before production use.

## Backwards Compatibility Assessment

This optional method changes neither transactions nor existing `signData` messages, grants or device entries. Existing wallets remain usable for existing methods. A relying application MUST detect support and report an unavailable operation when a wallet lacks the method or profile. Existing credentials do not acquire new privileges automatically. A new format requires a new request version and new versioned tags. Changes to meaning within a profile require a new schema revision. Existing signatures retain their original interpretation.

## Security Considerations

- **Cross-method signing.** The same key must not be exposed through another interface that allows arbitrary signing of the typed digest or unprefixed preimage. Review raw signing, hardware, recovery and remote signing routes. If isolation cannot be established, use a separate key under an appropriate authorization profile or decline support. A compromised wallet can misrepresent the screen.
- **Trust and replay.** A trusted renderer cannot make arbitrary contract code honest. Pin the verifier semantics, including upgrade policy. The authenticated origin can itself be compromised. Nonces prevent repeated execution, but do not cancel a still-valid pending signature. Show the deadline and retain revocation checks. A relayer may submit a signed action until it expires, so execution must be safe independently of the submitter or explicitly bind that submitter.
- **Privacy.** Typed approval reveals displayed values to the wallet. The example excludes viewing secrets, scope salts, private openings and shielded witnesses. Wallets SHOULD avoid storing requests, identifying origins or amounts in logs. Origin hashes are guessable. Reusing a public key across sites can link activity.
- **Display.** Reject unknown asset metadata as a basis for scaling amounts. Show exact units and a full recipient verification path. Never infer that a field called `recipient` is the actual recipient unless the consuming verifier enforces that meaning.

## Implementation

The [Node encoder](https://github.com/midnames/mip-structured-signing/blob/bb718d8028539b36100c982fe4b2f553ecf0fdf0/vectors.mjs) and [Compact digest circuit](https://github.com/midnames/mip-structured-signing/blob/bb718d8028539b36100c982fe4b2f553ecf0fdf0/withdraw.compact) implement the example's byte encoding. The fixture uses a known origin and synthetic identifiers. The Compact function accepts an already computed origin hash. It is a pure encoding example, with no enrollment, authorization, signature verification or ledger effects.

## Testing

[Vectors](./mip-xxxx/vectors.json) include both scheme codes and a wide-integer example. Compare intermediate schema, origin, domain, encoded fields, values hash, final preimage and digest. Run `node vectors.mjs` in the [reference repository](https://github.com/midnames/mip-structured-signing/blob/bb718d8028539b36100c982fe4b2f553ecf0fdf0/README.md). Pass the path to the compiled Compact `contract/index.js` as an argument to compare both implementations.

The [software signing check](https://github.com/midnames/mip-structured-signing/blob/bb718d8028539b36100c982fe4b2f553ecf0fdf0/signatures.mjs) verifies [example responses](./mip-xxxx/signatures.json) for both schemes using @noble/curves 2.5.1. It checks rejection across signing methods with both the digest and preimage as ordinary payloads. The public test key must never hold funds.

Before activation, add hardware and extension signature fixtures, duplicate-key transport tests, prompt cancellation, origin substitution, contract substitution, replay and ordinary-message rejection tests. Test that a wallet never offers a generic signing prompt when the typed method fails. A successful encoder check alone does not demonstrate safe wallet behavior.

## References

- [EIP-712, Typed structured data hashing and signing](https://eips.ethereum.org/EIPS/eip-712)
- [RFC 6454, The Web Origin Concept](https://www.rfc-editor.org/rfc/rfc6454)
- [Midnight DApp Connector specification](https://github.com/midnightntwrk/midnight-dapp-connector-api/blob/main/docs/api/_media/SPECIFICATION.md)
- [MIP-0003, ECDSA support](https://github.com/midnightntwrk/midnight-improvement-proposals/blob/main/mips/mip-0003-ecdsa-support.md)
- [MIP-0013, Account authorisation](https://github.com/midnightntwrk/midnight-improvement-proposals/blob/main/mips/mip-0013-account-authorisation.md)
- [MIP-0021, Domain separation](https://github.com/midnightntwrk/midnight-improvement-proposals/blob/main/mips/mip-0021-domain-separation.md)
- [MIP-0030, ECDSA account authorisation](https://github.com/midnightntwrk/midnight-improvement-proposals/blob/main/mips/mip-0030-ecdsa-account-authorisation.md)
- [MIP-0031, Midnight Message Signing](https://github.com/midnightntwrk/midnight-improvement-proposals/blob/main/mips/mip-0031-message-signing/mip-0031-message-signing.md)
- [MIP-0033, Scoped grants](https://github.com/midnightntwrk/midnight-improvement-proposals/blob/main/mips/mip-0033-scoped-grants.md)

## Acknowledgements

This draft builds on the Midnight message-signing and scoped-grants proposals and the EIP-712 authors' work.

## Copyright Waiver

All contributions (code and text) submitted in this MIP must be licensed under the Apache License, Version 2.0.
Submission requires agreement to the Midnight Foundation Contributor License Agreement, which includes the assignment of copyright for your contributions to the Foundation.
