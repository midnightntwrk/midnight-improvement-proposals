# MPS-XXXX signature support for unshielded spends

# MPS-XXXX: signature support for unshielded spends

```yaml
---
MPS:"00XX"
Title: ML-DSA-87 Signature Support for Unshielded Spends
Authors:
- Karmel (Karmoola)
Status: Proposed
Category: Core
Created: 04-Dec-2026
Requires: none
Replaces: none
MIP: none
---
```

## Abstract

ML-DSA-87 (FIPS 204, NIST security level 5) is the signature scheme CNSA 2.0 requires. The ledger’s signature type is a tagged enum that already holds Schnorr and ECDSA side by side, so a third variant is small work.

## Vision

Every unshielded output can be owned and spent under ML-DSA-87, with the existing Schnorr and ECDSA options unchanged beside it, in the same way ECDSA was added beside Schnorr.

## Problem

### Why now

- [OpenAI and Anthropic](https://openai.com/index/joint-statement-recent-advances-cryptography/) stated that researchers at both labs, testing unreleased models, separately found weaknesses in cryptography that protects the internet, that the weaknesses are in the underlying mathematics, that quantum computers were not involved, and that NIST’s post-quantum standards are not affected. Both labs moved their own migration to the first half of 2027.
- The [NSA advisory PP-26-4956](https://media.defense.gov/2026/Dec/01/2004039413/-1/-1/0/CSA_Immediate_Actions_Push_Toward_PQC.PDF), tells operators to record which algorithms each system uses and to check in particular for algorithms not approved in CNSA 2.0 or CNSA 1.0.

### What this means for Midnight

Spending an unshielded UTXO or creating an unshielded intent is authorized today by one of two signature options, Schnorr (BIP340) or ECDSA, both over secp256k1. Both options stay. We’d like to add a third option. A holder, custodian or partner who wants quantum-secure authorization for unshielded funds has nothing to choose, and the inventory step the NSA advisory asks for would list every unshielded spend under a curve that is not on its approved list, with no alternative to point to. 

The ledger’s signature type is a tagged enum that already holds the two schemes side by side, so the change is an integration of an existing FIPS 204 library rather than new cryptography. The specific scheme matters less than the implementers choosing one and shipping it.

## Use Cases

- **A custodian that reuses unshielded deposit addresses** holds outputs whose keys are already public on chain. It needs to be able to move those outputs to an address of the new type with an ordinary spend signed by its current keys, with no freeze or sweep.
- **A wallet or hardware-signer vendor** must store, display and sign with 2,592-byte public keys and 4,627-byte signatures, through transports built for 64-byte signatures.
- **An indexer or explorer operator** stores every spend. Each post-quantum input adds about 7 KB of permanent storageand the same in gossip.

## Goals

1. **A versioned owner type and an ML-DSA-87 signature kind** beside BIP340 and ECDSA, with every existing address staying valid.
2. **A scheme and purpose tag in every signed context.**
3. **Size, fee and throughput limits set from measurement:** performe a preview load test at the expected unshielded transaction mix, results in the MIP.
4. **A published per-input cost**: bytes, decode and verify time, storage, from measurement on the real transaction shape.

## Expected Outcomes

- Holders of unshielded NIGHT have a third authorization option that is quantum secure, available from activation, with the two existing options unchanged.
- A holder moves to the new option by spending to an address of the new type, in one transaction their current wallet signs. No freeze, sweep or confiscation.
- Wallet, hardware-signer and indexer teams know the per-input sizes and verify times before activation, from the measurements above, and the network’s block and fee limits are confirmed against them on preview.

**Impact Considerations**

**Bytes and verification time per signature**

Measured on one core of an Apple M4, decode plus verify, against the current unshielded spend (harness in References).

| **Scheme** | **Public key (B)** | **Signature (B)** | **Added per input (B)** | **Decode + verify** | **vs today** |
| --- | --- | --- | --- | --- | --- |
| BIP340 Schnorr (today) | 32 | 64 | 0 | 33.4 µs | 1.0× |
| ML-DSA-65 (NIST level 3) | 1,952 | 3,309 | 5,165 | 58.6 µs | 1.75× |
| ML-DSA-87 (NIST level 5, CNSA 2.0) | 2,592 | 4,627 | 7,123 | 95.9 µs | 2.9× |

CPU is not the constraint: verification stays under 0.1 ms. Bytes are the constraint: 74× more per input.

## Recommended MIPs

**Post-quantum signature option for unshielded spends.** One MIP that adds a third variant to the unshielded signature enum, beside Schnorr and ECDSA and in the same pattern ECDSA was added, with ML-DSA-87 as the candidate scheme and the final choice left to the implementers. It covers what is needed to use the new variant and nothing more: a tagged owner commitment and address prefix for the new type, a scheme and purpose tag in the signed context so a signature under one variant cannot be presented as another, the activation rule, and the preview load test that confirms block, extrinsic and DUST fee limits at the new input size. The MIP names the library, its audit or verification status, and the scope of the integration audit. Existing variants, addresses and wallets are untouched. Addresses goals 1 to 4.

## References

- NSA, Cybersecurity Advisory PP-26-4956, *Immediate Actions to Push Toward Post-Quantum*, December 2026. [https://media.defense.gov/2026/Dec/01/2004039413/-1/-1/0/CSA\_Immediate\_Actions\_Push\_Toward\_PQC.PDF](https://media.defense.gov/2026/Dec/01/2004039413/-1/-1/0/CSA/_Immediate/_Actions/_Push/_Toward/_PQC.PDF)
- OpenAI and Anthropic, *Joint statement on recent advances in cryptography*, December 2026. [https://openai.com/index/joint-statement-recent-advances-cryptography/](https://openai.com/index/joint-statement-recent-advances-cryptography/)
- NSA, CNSA 2.0 FAQ v2.1, December 2024. [https://media.defense.gov/2022/Sep/07/2003071836/-1/-1/0/CSI\_CNSA\_2.0\_FAQ\_.PDF](https://media.defense.gov/2022/Sep/07/2003071836/-1/-1/0/CSI/_CNSA/_2.0/_FAQ/_.PDF)
- NIST FIPS 204, Module-Lattice-Based Digital Signature Standard. [https://csrc.nist.gov/pubs/fips/204/final](https://csrc.nist.gov/pubs/fips/204/final)
- NIST IR 8547, Transition to Post-Quantum Cryptography Standards. [https://csrc.nist.gov/pubs/ir/8547/ipd](https://csrc.nist.gov/pubs/ir/8547/ipd)
- Midnight Foundation, *Midnight Network and Compact: Post-Quantum Readiness Evaluation*, 3 December 2026 (internal; source of the signing-path inventory).
- Signature cost measurement harness (Apple M4 figures above). [https://github.com/quantova-inc/midnight-pq-signature-costs](https://github.com/quantova-inc/midnight-pq-signature-costs)
- Cardano CPS-0030, quantum security.

## Acknowledgements

Quantova Inc for the signature cost measurements reused here; the Shielded and Midnight engineers who produced the readiness evaluation’s source inventory.

## Copyright

This MPS is licensed under CC-BY-4.0.