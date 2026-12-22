---
MIP: "0036"
Title: Post-Quantum Note Encryption for Zswap
Authors:
  - David Nevado (davidnevadoc)
Status: Draft
Category: Core
Created: 2026-11-26
Requires: none
Replaces: none
MPS: MPS-0050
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

Zswap delivers each shielded coin by encrypting its contents to the recipient.
The key that protects that delivery is established with a Diffie-Hellman
exchange over the Jubjub curve, which a cryptographically relevant quantum
computer (CRQC) breaks. Because every note ciphertext is recorded on chain, the
exposure is harvest-now-decrypt-later: ciphertexts collected today can be
decrypted once a CRQC exists.

This MIP replaces the key-establishment step with X-Wing, a standard hybrid key
encapsulation mechanism (KEM) that combines ML-KEM-768 with X25519, so the note
stays protected while either primitive holds. The note contents are encrypted
with ChaCha20-Poly1305 instead of Poseidon. A version tag on the ciphertext and
new address types free both formats from a single primitive and let old and new
coexist during a transition window. The change is confined to note delivery.
Coin ownership, value commitments, balancing and proof soundness are untouched,
and the hash-based ownership layer that keeps spend-linkage private is already
post-quantum.

The migration protects only outputs sent in the new format. Ciphertexts already
on chain stay exposed, since no upgrade can re-encrypt them. Its main cost is
size: a lattice ciphertext and public key are far larger than a curve point,
which grows transactions and addresses but, because encryption sits outside the
proof, leaves the proving circuit unchanged.

## Motivation

Every shielded output on Midnight carries a note ciphertext that tells the
recipient the coin's value, token type and nonce. The confidentiality of that
ciphertext rests on a Jubjub Diffie-Hellman exchange between the sender and the
recipient's published encryption key. Shor's algorithm recovers the recipient's
secret from that public key, after which every note ever sent to the recipient
decrypts. The full threat model, including what does and does not leak, is set
out in the originating MPS,
[MPS-0050](/mps/mps-0050-post-quantum-confidentiality-zswap.md)
(Post-Quantum Confidentiality for Zswap).

Note delivery is the only confidentiality exposure whose cost accrues while we
wait. A ciphertext recorded today can be harvested and stored now and decrypted
the day a CRQC exists, so the secrecy of past transactions depends on migrating
before that day, not on reacting to it.

The current scheme offers no way to migrate in place. The delivery primitive is
hardwired to Jubjub. The ledger versions its serialized types as a whole, the
ciphertext included, but a ciphertext carries no identifier of its own and an
output accepts a single ciphertext type. The address payload is the two keys
concatenated, and only its Bech32m type names the format. A post-quantum
primitive cannot be introduced without changing those formats, and on chain
there is no hook that lets a second primitive coexist with the first during a
transition.

## Specification

Today a coin is delivered as follows. The sender draws an ephemeral Jubjub
scalar, runs a Diffie-Hellman exchange against the recipient's Jubjub encryption
key and derives a symmetric key from the shared secret with Poseidon. The note
(nonce, token type and value) is five field elements. It is encrypted with
Poseidon in counter mode together with a leading zero-valued check element, six
field elements in total. The ciphertext, an ephemeral Jubjub point plus those
six field elements, is published in the output. Encryption happens outside the
zero-knowledge circuit: the output proof binds only a hash of the ciphertext as
a public input, and the recipient confirms a decrypted note is genuine by
recomputing the coin commitment and matching it against the one on chain. The
circuit never encrypts and never checks that the ciphertext decrypts correctly.

**Key establishment with X-Wing.** The sender encapsulates to the recipient's
X-Wing public key, producing a ciphertext and a 32-byte shared secret; the
recipient decapsulates with their secret key to recover the same secret. X-Wing
is specified in draft-connolly-cfrg-xwing-kem-11, which this MIP pins together
with its test vectors. It runs ML-KEM-768 (FIPS 203) and X25519 (RFC 7748) side
by side and combines their outputs with SHA3-256. Its public key is 1216 bytes,
its ciphertext 1120 bytes and its secret key a 32-byte seed. X-Wing is used as
specified, so existing implementations and test vectors apply unchanged.

**X-Wing combiner.** The shared secret is

```
ss = SHA3-256(ss_M || ss_X || ct_X || pk_X || XWingLabel)
```

where `||` is byte concatenation. Every input has a fixed length, so no length
fields are needed:

- `ss_M`: the 32-byte ML-KEM-768 shared secret.
- `ss_X`: the 32-byte X25519 shared secret.
- `ct_X`: the sender's 32-byte ephemeral X25519 public key.
- `pk_X`: the recipient's 32-byte X25519 public key.
- `XWingLabel`: the 6 bytes `0x5c2e2f2f5e5c`.

X25519 values are 32-byte little-endian u-coordinates (RFC 7748) and ML-KEM
values are encoded as in FIPS 203. The X-Wing ciphertext is `ct_M || ct_X`
(1088 and 32 bytes) and the public key is `pk_M || pk_X` (1184 and 32 bytes).

**No Midnight label in the combiner.** We propose dropping the
`midnight:zswap-note-key[v1]` separator of the merged draft. The alternative is
to deviate from X-Wing and add the label to the combiner input. That would bind
the key to Midnight explicitly, but at a cost:

- The result is no longer X-Wing. Existing implementations expose only the
  final secret, so the combiner would have to be rebuilt from ML-KEM and X25519.
- The draft-11 test vectors no longer apply, and Midnight would maintain its
  own.
- The published security analysis covers X-Wing, not the modified combiner,
  which would need its own argument.

It also gains little. The X-Wing key is derived from the wallet seed under a
Midnight domain and used for nothing else, and Midnight's context is bound
elsewhere (see Domain separation). We do not recommend it.

**Hybrid key establishment.** Confidentiality holds as long as either ML-KEM or
X25519 is unbroken, which hedges against a future weakness in ML-KEM while it
is still comparatively young. This is current practice for
harvest-now-decrypt-later confidentiality. Against ML-KEM-768 alone, the cost is
32 bytes per ciphertext and per address and one X25519 operation. Pure ML-KEM
remains an option if review finds the hedge not worth that cost.

**Note encryption with ChaCha20-Poly1305.** The note is encrypted with
ChaCha20-Poly1305 (RFC 8439), keyed directly with the X-Wing shared secret.

- **Plaintext.** The note is encoded in a fixed 80 bytes, in the field order of
  the ledger's coin info: nonce (32 bytes), token type (32 bytes) and value (16
  bytes, little-endian). The ledger's own serialization writes the value as a
  variable-length integer. A fixed width is used instead because the
  ciphertext length would otherwise reveal the size of the value.
- **Nonce.** Each key encrypts exactly one note, so the nonce is twelve zero
  bytes.
- **Associated data.** The ASCII string `midnight:zswap-note[v1]` followed by
  the ciphertext's discriminant byte. This ties each ciphertext to Zswap note
  delivery and to its format version.
- **Output.** 96 bytes: the encrypted 80-byte note and a 16-byte tag.

ChaCha20-Poly1305 is chosen because wallets decrypt in software, including in
WebAssembly in the browser, where ChaCha20 is fast and constant-time without
hardware support. AES needs dedicated processor instructions to be both. If the
symmetric layer must be FIPS-approved, AES-256-GCM (FIPS 197 and SP 800-38D) is
the alternative. It has the same key, nonce and tag sizes, so nothing else in
this specification changes. The approval status of X-Wing is a separate
question, discussed in the Rationale.

**Authentication tag.** The tag rejects a wrong key and any modification of the
ciphertext. It does not prove the note is genuine: the sender holds the key and
can encrypt false contents. The recipient still accepts a note only if it
reproduces the coin commitment on chain.

**Wire format and version tag.** The ciphertext and the address use Midnight's
existing serialization formats. This MIP adds no encoding of its own.

On chain the ciphertext is serialized in the ledger's container format (ledger
specification, transaction format, section 7.1). It becomes a versioned enum in
the ledger's standard enum encoding: a one-byte discriminant, numbered from 0
in variant order, followed by the variant's fields in order. The discriminant
is the version tag. Fixed-size byte arrays are written as raw bytes with no
length prefix.

| Discriminant | Variant | Fields, in order |
|---|---|---|
| 0 | legacy | today's ciphertext, unchanged |
| 1 | X-Wing | X-Wing ciphertext (`[u8; 1120]`), encrypted note (`[u8; 96]`) |

The X-Wing variant is 1217 bytes. Unknown discriminants are rejected. The enum's
type tag is assigned by the ledger, as for any layout change. The current format
carries no identifier, so the tag is added rather than repurposed. It lets
legacy and new ciphertexts coexist on chain and be told apart, and lets a later
primitive be added the same way.

Addresses and keys are a wallet format, not a ledger one: Bech32m strings with
the prefix `mn_<type>` and, outside mainnet, a network suffix. The type names
the payload, so the new keys get new types, each a plain concatenation of fixed
lengths:

| Type | Payload |
|---|---|
| `shield-addr-v2` | coin public key (32 bytes), X-Wing public key (1216 bytes) |
| `shield-epk-v2` | X-Wing public key (1216 bytes) |
| `shield-esk-v2` | X-Wing secret key, the 32-byte seed |

`shield-cpk` is unchanged. The existing types keep their meaning for legacy
keys, and software that does not know the new types rejects them. The names
are a proposal for the wallet maintainers to confirm.

X-Wing fixes ML-KEM-768. ML-KEM-1024 may be the right conservative choice.
Notes must stay confidential for decades, and the asymptotic quantum attacks on
module lattices published in November 2026, while not practical at standard
parameters, grow costlier with the module rank. The CFRG drafts define no
hybrid of ML-KEM-1024 with X25519. Taking it means replacing X-Wing with
MLKEM1024-P384 from the CFRG concrete hybrid KEM draft, which combines
ML-KEM-1024 with the P-384 curve in the same structure. Its ciphertext and
public key are 1665 bytes each, so the cost is 545 bytes more per ciphertext
and 449 bytes more per address.

**Proof binding.** The output proof must keep binding the published ciphertext
so it cannot be swapped after proving. Today this is a single public-input field
element, the ciphertext hash, computed natively by both the prover and the
verifier; the circuit itself does not hash or inspect the ciphertext. Preserving
that arrangement means the larger ciphertext is hashed natively to one field
element and the circuit is unchanged. The KEM ciphertext is not verified inside
the circuit.

The binding hash stays Poseidon, the ledger's transient hash, now taken over
the bytes of the serialized ciphertext, discriminant included:

```
h = Poseidon(e_0, e_1, ..., e_n)
```

- `e_0`: the separator `midnight:zswap-ciphertext[v2]`, 29 ASCII bytes read as
  a little-endian integer.
- `e_1` to `e_n`: the ciphertext bytes, packed 31 bytes per field element as
  the ledger packs byte strings. If the length is not a multiple of 31, `e_1`
  holds the trailing remainder. The following elements hold 31-byte chunks
  taken from the end of the string towards its start. Each chunk is read as a
  little-endian integer.

For the 1217-byte X-Wing variant, `n` is 40 and `e_1` holds the last 8 bytes.
The reference for the packing is the ledger's implementation of the field
representation of byte strings (see References). The legacy variant keeps
today's binding hash.

**Address and key derivation.** A user's address bundles two keys, a hash-based
coin public key and an encryption public key. The encryption key becomes an
X-Wing key. The Jubjub encryption key is no longer part of new addresses; it is
kept only to decrypt legacy outputs. The encryption secret key is also the
viewing key that wallets give to services that scan on their behalf, such as the
indexer, so those services accept the new `shield-esk-v2` type. The coin public
key is hash-based, already post-quantum and left as is.

**X-Wing seed from the wallet seed.** The X-Wing secret key is a 32-byte seed
`sk`, derived from the 32-byte Zswap wallet seed `seed` with the byte-sampling
procedure the ledger already uses for today's encryption key:

```
sk = SHA-256(sep || SHA-256(LE64(0) || seed))
sep = "midnight:zswap-esk-xwing[v1]"
```

`LE64(0)` is the round counter 0 as 8 little-endian bytes and `sep` is the
separator in ASCII. One round suffices for 32 bytes. X-Wing then expands `sk`
as draft-11 specifies: `SHAKE256(sk, 96)` gives the two ML-KEM-768
key-generation seeds (bytes 0 to 31 and 32 to 63) and the X25519 secret key
(bytes 64 to 95).

**Migration through a dual-support window.** The upgrade opens a window during
which the ledger accepts both legacy Jubjub ciphertexts and the new X-Wing
ciphertexts, told apart by the version tag. Wallets scan for both. A sender
uses the new format when the recipient's address carries an X-Wing key, and the
legacy format otherwise. Once the ecosystem has migrated, a later upgrade stops
accepting legacy ciphertexts in new outputs. Outputs already on chain stay
valid and decryptable in either case.

**Note (migration):** the length of the window, how wallets, indexers and
other services handle the coexistence and the conditions for closing the
window need input from engineers familiar with the rest of the Midnight stack.

**Wallet scan.** A wallet still trial-decrypts every candidate output: it
decapsulates the X-Wing ciphertext and decrypts the note. For an output that is
not its own, the authentication tag fails and the output is discarded. For one
that decrypts, the wallet recomputes the coin commitment to confirm the coin is
its own, as today.

**Domain separation.** X-Wing's combiner carries its own fixed label, which
Midnight does not change. Midnight's context enters at the other hash use sites,
each with a separator in the form set by MIP-0021: the `midnight:` namespace,
segments naming the construction and a version suffix. The proposed separators
are `midnight:zswap-esk-xwing[v1]` for the derivation of the X-Wing seed from
the wallet seed, `midnight:zswap-note[v1]` in the associated data of the note
encryption and `midnight:zswap-ciphertext[v2]` for the binding hash. The legacy
derivation and binding keep their current separators.

## Rationale

The KEM-DEM shape matches the existing structure. Zswap already delivers notes
as key establishment followed by symmetric encryption, the shape HPKE
(RFC 9180) standardizes. This MIP keeps the shape and replaces both halves.

A standard hybrid KEM is used rather than a construction of our own. A Jubjub
hybrid would need its own key combiner, test vectors and review. X-Wing comes
with a specification, a security analysis, test vectors and several
implementations. Every component (ML-KEM, X25519, SHA3 and ChaCha20-Poly1305)
is a published standard.

The Poseidon payload is replaced because its original reason no longer applies.
A field-native payload made sense if the circuit might encrypt. It does not: the
proof binds a native hash, which works as well over bytes. Poseidon would also
remain a single, younger assumption that the hybrid does not hedge, and on the
measurements in midnight-ledger issue 797 its native evaluation appears to
dominate today's trial decryption. Poseidon stays where it serves the proof
system, in the binding hash.

The note cipher is keyed directly with the X-Wing shared secret, with no
further key derivation. The secret is a SHA3-256 output: 32 uniformly random
bytes, the size of the cipher's key. It is used for one encryption only, so a
single key and a fixed nonce suffice, and X-Wing hashes its shared secrets so
that it is usable outside HPKE. HPKE (RFC 9180), where X-Wing has a registered
KEM identifier, would instead derive the key and nonce through an HKDF key
schedule, for a ciphertext of the same size. It is not used because the key
schedule adds a step and a dependency for features this delivery does not need,
such as several messages under one key. Midnight's context is bound through the
associated data and the seed derivation instead.

Binding a native hash rather than proving encryption in-circuit follows what
Zswap already does. Non-malleability needs only a commitment to the ciphertext,
not a proof that it decrypts correctly, and lattice verification inside the
proof system would be prohibitively expensive.

Hybrid key establishment is proposed over pure ML-KEM because the exposure is
harvest-now-decrypt-later: a ciphertext published today must stay confidential
for decades, and a weakness later found in ML-KEM could not be repaired for
notes already on chain. The hedge also covers implementation flaws in the
ML-KEM dependency, not only a break of the underlying problem.

X-Wing's combiner has the form NIST SP 800-227 section 4.6.2 approves: an
approved KEM (ML-KEM) combined with a non-approved one (X25519) under an SHA3
key derivation. NIST encourages combiners that also hash the post-quantum
ciphertext; X-Wing omits it, relying on a property of ML-KEM that its authors
analyse. Whether a FIPS validation accepts X-Wing's exact input encoding is not
settled here.

A version tag is the minimum agility needed to introduce a second primitive and
to let it coexist with the first. It also covers X-Wing's draft status: if the
final text changes, it is adopted under a new tag. A dual-support window, rather
than a single cutover, lets wallets and services migrate without a flag day, at
the cost of keeping both paths for a while.

The scope is delivery only because Zswap's guarantees rest on separate
assumptions with separate quantum fates. Confidentiality of delivery falls to a
CRQC, coin ownership does not and integrity is out of scope here.

## Path to Active

### Acceptance Criteria

- X-Wing, the versioned ciphertext and address formats and the native proof
  binding are implemented in the ledger and merged.
- The wallet SDK and WASM bindings generate and decode the new keys and
  ciphertexts and scan for both formats.
- Test vectors cover seed-to-key derivation, X-Wing (draft-11 vectors), note
  round-trip and rejection of the wrong version, a failed tag or a malformed
  ciphertext.
- Size and performance benchmarks for transactions, blocks, proving and scanning
  are recorded and judged acceptable against network limits.
- The construction receives external cryptographic review.
- The change is deployed and exercised on a test network.

### Implementation Plan

1. Introduce the versioned ciphertext and address formats, X-Wing and the
   ChaCha20-Poly1305 note encryption behind the version tag.
2. Wallets and the SDK gain X-Wing keys, issue the new addresses and scan for
   both formats.
3. A network upgrade opens the dual-support window: the ledger accepts both
   formats and senders use the new one for recipients with an X-Wing key.
4. A later upgrade closes the window and stops accepting legacy ciphertexts in
   new outputs.

## Backwards Compatibility Assessment

This is a breaking change that requires a network upgrade. The new output and
ciphertext serialization and the new address format are not backward compatible
with current nodes and wallets. Under the native binding proposed here, the
output circuit and its verifying keys are unchanged, because the proof binds
only a natively computed hash of the ciphertext.

The version tag lets the two formats coexist during the dual-support window.
Outputs created before the upgrade keep their Jubjub ciphertexts and are still
decrypted on the legacy path, so no on-chain data is migrated or re-encrypted.
Wallets keep their Jubjub key for that path. Historical ciphertexts therefore
stay exposed to harvest-now-decrypt-later; this sunk exposure is inherent and is
discussed in the originating MPS.

The parts of Zswap outside note delivery are unaffected. The coin public key,
coin commitments, nullifiers, value commitments, balancing and proof soundness
are unchanged, so ownership and integrity guarantees carry over as they are.

## Performance and Network Impact

The proving circuit does not change. Note encryption in Zswap runs outside the
zero-knowledge circuit; the output proof binds only a hash of the ciphertext as
a public input, and the circuit neither encrypts nor inspects the ciphertext.
X-Wing key establishment stays outside the circuit, so the output circuit, its
proving time and its verifying keys are unaffected by the larger ciphertext.
This holds as long as the KEM is not verified in-circuit; proving lattice
operations inside the proof system would be a far more expensive proposition,
which is why this MIP keeps the native binding.

The dominant cost is size. Measurements in midnight-ledger issue 797 put today's
note ciphertext at about 230 bytes serialized: a 32-byte Jubjub point and six
field elements. The new ciphertext is 1217 bytes: the discriminant, the
1120-byte X-Wing ciphertext and the 96-byte encrypted note. A shielded output
grows by roughly one kilobyte. An address grows from 64 bytes to 1248 with the
1216-byte X-Wing public key. Pure ML-KEM would save 32 bytes on each.
ML-KEM-1024, as MLKEM1024-P384, would add 545 bytes per ciphertext and 449 per
address.

That size growth is where the network feels the change.

- **Block space and chain growth.** Every shielded output is about a kilobyte
  larger, so blocks hold fewer transactions at the same byte budget and the
  chain grows faster. Block-size and per-transaction limits may need revisiting.
- **Bandwidth and storage.** Full nodes propagate and store larger transactions
  and a larger ledger, and indexers and light-wallet backends carry more per
  output.
- **Address length.** A 1248-byte address encodes to about 2000 Bech32m
  characters, which affects how addresses are displayed, copied and shared, for
  example as QR codes.
- **Fees.** If fees are size-sensitive, shielded transfers become more
  expensive, and the fee schedule should reflect the larger outputs.
- **Verification.** The verifier recomputes the ciphertext hash natively over a
  larger input. Hashing about a kilobyte to a field element is cheap next to the
  proof verification it accompanies, so per-output verification cost rises only
  marginally.
- **Wallet scanning.** A wallet runs one X-Wing decapsulation and one
  ChaCha20-Poly1305 decryption per candidate output, in place of today's Jubjub
  scalar multiplication and Poseidon step. An X-Wing decapsulation is an
  ML-KEM-768 decapsulation, an X25519 operation and a hash. Measurements in
  midnight-ledger issue 797 (Apple M4, one thread) put the ML-KEM-768 part at
  about 33 microseconds, against about 259 for a full trial decryption today.
  The X25519 part is not in those measurements. If the Poseidon step dominates
  today's figure, as those measurements suggest, scanning gets faster. This is
  to be confirmed by measurement. The larger data a wallet must fetch and store
  is the real change.

The migration is therefore viable without touching the proving system, and the
engineering question is size rather than circuit complexity. The size increase
is significant in aggregate, and its effect on block limits, fees and storage
should be measured on a test network before the switch.

## Security Considerations

**Exposure closed for new outputs.** Notes sent in the new format are no longer
harvest-now-decrypt-later targets. Legacy-format notes sent during the
dual-support window stay exposed, so the window should be as short as the
ecosystem allows.

**Residual historical exposure.** Notes delivered before the upgrade stay
decryptable by a future CRQC. This cannot be remedied after the fact and should
be communicated plainly.

**KEM assumption.** X-Wing is IND-CCA secure if SHA3 behaves as a random oracle
and either ML-KEM-768 is IND-CCA secure or the gap Diffie-Hellman problem is
hard on Curve25519. Against a CRQC, confidentiality rests on ML-KEM's
module-lattice hardness; the X25519 half hedges against a classical break of
ML-KEM. The combiner omits the ML-KEM ciphertext, which is sound for ML-KEM but
not for KEMs in general, so the ML-KEM component cannot be swapped without
changing the combiner.

**Draft status.** X-Wing is an Internet-Draft, not a published standard. This
MIP pins draft-11 and its test vectors. A later revision is adopted only under
a new version tag.

**Symmetric layer.** ChaCha20 has a 256-bit key, which leaves about 128 bits of
security against Grover's algorithm. Each key encrypts one note, so the fixed
zero nonce is never reused under the same key. ChaCha20-Poly1305 does not
commit to its key; this is harmless here because every key is fresh and
ownership is decided by the coin commitment. The fixed-width plaintext keeps
every encrypted note the same length.

**Delivery integrity.** The tag stops anyone without the key from altering a
note, and the proof binding stops a ciphertext from being swapped once proven.
The only party able to send a malformed note is the sender, who holds the key
anyway and can at most make the coin unrecoverable. The coin-commitment check
catches that case.

**Binding.** The native ciphertext hash used for non-malleability must stay
collision and second-preimage resistant over the larger input.

**Denial of service through size.** Larger ciphertexts and addresses raise the
cost of flooding the network with shielded outputs. Size limits and fees must
price the new outputs so oversized or malformed ciphertexts cannot grief nodes.

**Key domain separation.** The X-Wing seed must be derived under its own seed
domain, distinct from the coin key, the legacy Jubjub key and any other derived
key, so seed material is never reused across primitives.

## Implementation

- **Transient crypto.** The delivery primitive gains X-Wing and
  ChaCha20-Poly1305. The Jubjub exchange and the Poseidon payload are retained
  only for the legacy path.
- **Zswap ledger.** The coin-ciphertext structure and its serialization gain the
  X-Wing ciphertext and the version tag; the native ciphertext-hash binding is
  extended to the new format; output construction and verification carry the new
  ciphertext; key derivation, the wallet-facing key types and the scan path
  handle both formats. The output circuit does not change under the native
  binding. The versioned ciphertext follows the pattern the ledger already uses
  for proofs, where a leading discriminant lets two proof versions be verified
  side by side within one ledger version.
- **WASM and SDK.** The wallet-facing encryption key types and the address
  assembly are updated, along with the key-derivation test vectors. The address
  format package gains the three new Bech32m types.
- **Indexer.** The viewing-key interface accepts `shield-esk-v2` keys and scans
  for both formats.
- **Dependencies.** A vetted X-Wing implementation (or ML-KEM, X25519 and SHA3
  to assemble it) and a vetted ChaCha20-Poly1305 implementation are added,
  checked against the draft-11 and RFC 8439 test vectors.

## Testing

- **Unit.** Seed-to-key derivation vectors for X-Wing keys; X-Wing
  encapsulation and decapsulation against the draft-11 vectors; note encryption
  and decryption round-trip; version-tag parsing; rejection of a wrong version,
  a failed tag and malformed or oversized ciphertexts.
- **Integration.** End-to-end creation, scanning and spending of a shielded
  output across a network round trip; coexistence of legacy Jubjub and new
  X-Wing outputs in one wallet and one ledger state; proof binding against the
  new ciphertext.
- **Performance.** Benchmarks for transaction and block size, proving time,
  verification time and wallet scan time, and their effect on block-size and fee
  limits, recorded on a test network.
- **Conformance.** The ledger and the SDK agree on key derivation, wire format
  and scanning against shared test vectors.

## References

- Originating MPS:
  [MPS-0050](/mps/mps-0050-post-quantum-confidentiality-zswap.md)
  (Post-Quantum Confidentiality for Zswap).
- F. Engelmann, T. Kerber, M. Kohlweiss, M. Volkhov. *Zswap: zk-SNARK Based
  Non-Interactive Multi-Asset Swaps.* Proceedings on Privacy Enhancing
  Technologies 2022(4). IACR ePrint 2022/1002.
  <https://eprint.iacr.org/2022/1002>
- NIST FIPS 203: *Module-Lattice-Based Key-Encapsulation Mechanism Standard*
  (ML-KEM), August 2024. <https://doi.org/10.6028/NIST.FIPS.203>
- NIST SP 800-227: *Recommendations for Key-Encapsulation Mechanisms*,
  September 2025. Section 4.6 covers composite KEMs and approved key combiners.
  <https://doi.org/10.6028/NIST.SP.800-227>
- RFC 9954: *Hybrid Key Exchange in TLS 1.3*, July 2026. The hybrid
  construction deployed in TLS, combining a classical and a post-quantum key
  exchange. <https://www.rfc-editor.org/info/rfc9954>
- D. Connolly, P. Schwabe, B. E. Westerbaan. *X-Wing: general-purpose hybrid
  post-quantum KEM*, Internet-Draft draft-connolly-cfrg-xwing-kem-11, September
  2026, work in progress.
  <https://datatracker.ietf.org/doc/draft-connolly-cfrg-xwing-kem/11/>
- D. Connolly, R. Barnes, P. Grubbs. *Hybrid PQ/T Key Encapsulation
  Mechanisms*, Internet-Draft draft-irtf-cfrg-hybrid-kems-12, July 2026, work in
  progress. The generic combiners, for parameters X-Wing does not cover.
  <https://datatracker.ietf.org/doc/draft-irtf-cfrg-hybrid-kems/>
- D. Connolly, R. Barnes. *Concrete Hybrid PQ/T Key Encapsulation Mechanisms*,
  Internet-Draft draft-irtf-cfrg-concrete-hybrid-kems-04, July 2026, work in
  progress. The concrete instances, among them MLKEM1024-P384.
  <https://datatracker.ietf.org/doc/draft-irtf-cfrg-concrete-hybrid-kems/>
- NIST FIPS 202: *SHA-3 Standard*, August 2015.
  <https://doi.org/10.6028/NIST.FIPS.202>
- RFC 7748: *Elliptic Curves for Security* (X25519), January 2016.
  <https://www.rfc-editor.org/info/rfc7748>
- RFC 8439: *ChaCha20 and Poly1305 for IETF Protocols*, June 2018.
  <https://www.rfc-editor.org/info/rfc8439>
- NIST SP 800-38D: *Galois/Counter Mode (GCM) and GMAC*, November 2007. The
  FIPS-approved alternative, with AES-256 (FIPS 197).
  <https://doi.org/10.6028/NIST.SP.800-38D>
- RFC 9180: *Hybrid Public Key Encryption* (HPKE), February 2022. Prior art for
  a KEM followed by a symmetric layer; here "hybrid" means KEM plus symmetric
  encryption, not classical plus post-quantum. X-Wing is registered as HPKE KEM
  0x647A. <https://www.rfc-editor.org/info/rfc9180>
- Related MIPs: [MIP-0001](/mips/mip-0001-mip-process.md) (proposal process);
  [MIP-0003](/mips/mip-0003-ecdsa-support.md) (ECDSA support), a precedent for
  adding a scheme with its own key derivation and domain separation; and
  [MIP-0021](/mips/mip-0021-domain-separation.md) (domain-separation
  convention).
- K. Ryan. *Answering your questions about Anthropic's lattice cryptography
  results*, Trail of Bits, December 2026. An assessment of the November 2026
  asymptotic quantum attacks on module lattices.
  <https://blog.trailofbits.com/2026/12/01/answering-your-questions-about-anthropics-lattice-cryptography-results/>
- Size and timing measurements: midnight-ledger issue 797.
  <https://github.com/midnightntwrk/midnight-ledger/issues/797>
- Ledger implementation (`midnightntwrk/midnight-ledger`, branch `ledger-9`),
  evidence trail: `transient-crypto/src/encryption.rs`,
  `zswap/src/structure.rs`, `zswap/src/lib.rs`, `zswap/src/keys.rs`,
  `zswap/src/construct.rs`, `zswap/src/verify.rs`, `zswap/src/local.rs`,
  `zswap/zswap.compact`, `ledger/src/structure.rs`,
  `serialize/src/serializable.rs` and `serialize-macros/src/lib.rs`
  (serialization of byte arrays and enums),
  `transient-crypto/src/hash.rs` and `transient-crypto/src/repr.rs` (the
  transient hash and the packing of bytes into field elements).
- Ledger specification (`midnightntwrk/midnight-ledger`, branch `ledger-9`):
  `spec/transaction-format.md`, section 7.1, the container serialization
  format.
- Wallet address format (`midnightntwrk/midnight-wallet`):
  `packages/address-format/src/index.ts`, the Bech32m types.

## Copyright Waiver

All contributions (code and text) submitted in this MIP must be licensed under
the Apache License, Version 2.0. Submission requires agreement to the Midnight
Foundation Contributor License Agreement, which includes the assignment of
copyright for your contributions to the Foundation.

Portions of this document were drafted with the assistance of a large language
model. The named author reviewed all content and is solely accountable for it.
