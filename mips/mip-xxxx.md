---
MIP: X
Title: XRPL Asset Representation, Custody Interoperability, and Ecosystem Connector for Midnight Passport
Authors:
  - Stephanie Mellott (Island-Ghost)
Status: Draft
Category: Standards
Created: 2026-12-28
Requires: MIP-0008, MIP-0011, MIP-0014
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

Midnight Passport's Account Custody Contract (ACC, [MIP-0012](./mip-0012-native-asset-custody.md)) custodies Midnight-native token colors only and explicitly excludes foreign-chain assets from direct contract custody. Meanwhile, the XRP Ledger (XRPL) hosts native XRP, Trust Line fungible tokens (IOUs), and Multi-Purpose Tokens (MPTs, `MPTokensV1`) across millions of accounts, with Xaman serving as a primary self-custodial wallet and xApp runtime. Today, no Midnight standard defines how XRPL assets are deterministically mapped to Midnight token colors, described via on-chain metadata, safely settled into and out of Passport ACCs, or exposed through Passport's multi-chain SDK seams (`adapter-multi-chain` and `mn-passport-ecosystems`).

This MIP specifies an interoperable standards profile for using XRP and XRPL fungible tokens inside Midnight Passport without modifying ACC circuits or requiring a Midnight hard fork. It defines: (1) canonical CAIP-2/CAIP-19 XRPL asset encoding and [MIP-0021](./mip-0021-domain-separation.md)-compliant deterministic `domainSep` derivation for native XRP, Trust Line IOUs, and MPTs; (2) [MIP-0018](./mip-0018-on-chain-token-metadata.md) `TokenMetadata` provenance keys so wallets and indexers verify XRPL asset origin; (3) fail-closed XRPL vault settlement invariants (including `delivered_amount` enforcement, reserve floors, and clawback/freeze policy); (4) atomic ACC deposit/withdrawal composition compatible with [MIP-0033](./mip-0033-scoped-grants.md) scoped grants and zero-DUST sponsorship; and (5) wallet/xApp linking and a post-V1 `@midnightntwrk/passport/ecosystems/xrpl` connector profile aligned with Passport's cross-chain interface (C25).

## Motivation

### The problem

Midnight is positioned as a programmable privacy and selective-disclosure layer across Web3, and Midnight Passport (`MIP-0012`, `MIP-0013`, `MIP-0022`, `MIP-0030`, `MIP-0033`) delivers seedless passkey custody, named accounts (`alice.passport.night`), scoped dApp/agent grants, and zero-DUST onboarding. XRPL is one of the highest-volume payment and tokenization networks in production, with 3–5 second finality, native compliance primitives (`DID` / `XLS-40`, `Credentials` / `XLS-70`), institutional stablecoins (e.g., RLUSD), and Multi-Purpose Tokens (`MPTokensV1`).

Existing Midnight capabilities do not bridge these two ecosystems cleanly:

1. **No canonical XRPL-to-Midnight color mapping.** Without a shared derivation rule for XRP drops, Trust Line `(currency, issuer)` pairs, and 192-bit `MPTokenIssuanceID` values, independent bridge issuers produce incompatible token colors and cannot be verified mechanically by wallets, indexers, or Passport UIs.
2. **No on-chain provenance metadata for bridged XRPL assets.** [MIP-0018](./mip-0018-on-chain-token-metadata.md) (Accepted, read 2026-12-28) establishes the `mip-0018:token-metadata[v1]` event transport, but defines only common display keys (`name`, `symbol`, `decimals`, `standards`, `image`, `image_sha256`). A Passport wallet cannot distinguish a genuine vault-backed wrapped XRP (`sXRP`) or RLUSD token from a spoofed token claiming the same ticker without standardized origin keys.
3. **XRPL-specific settlement hazards.** XRPL has no general-purpose L1 smart contract VM and exhibits protocol behaviors that break naive bridges: Partial Payments (`tx.Amount` vs `meta.delivered_amount`), Trust Line transfer fees and rippling, issuer Freeze and Clawback (`lsfAllowTrustLineClawback`, `tfMPTCanClawback`), account reserves, and the deprecation of `XChainBridge` (marked *Obsolete: To Be Removed* on `xrpl.org`).
4. **Cryptographic incompatibility between XRPL wallets and ACC authorization arms.** Although XRPL supports secp256k1 alongside Ed25519, XRPL signs `SHA-512Half` over prefixed canonical binary transactions (`STX\0`/`SMT\0`), whereas [MIP-0030](./mip-0030-ecdsa-account-authorisation.md) (Accepted, read 2026-12-28) verifies `SHA-256(c)` (envelope 0) for `k1` devices. Self-custodial XRPL wallets such as Xaman cannot sign raw ACC challenges directly; integrators need a safe account-linking, xApp handoff, and multi-chain intent specification rather than ad hoc key-handling workarounds.

### Why existing MIPs are insufficient on their own

- [MIP-0011](./mip-0011-native-shielded-token.md) (Proposed, read 2026-12-28) and [MIP-0014](./mip-0014-native-unshielded-token.md) (Proposed, read 2026-12-28) define how contracts mint native shielded and unshielded tokens, but do not define cross-chain asset identification, XRPL vault invariants, or Passport ACC composition.
- [MIP-0012](./mip-0012-native-asset-custody.md) (Accepted, read 2026-12-28) defines ACC custody of Midnight-native colors and delegates cross-chain vaults to external infrastructure (Passport component C25).
- [MIP-0023](./mip-0023-committee-bridge-consensus.md) (Proposed, read 2026-12-28) specifies a BEEFY/MMR consensus light-client bridge specifically for Cardano (`Plutus V3`), which cannot execute on XRPL L1 because XRPL lacks general-purpose smart contracts.

This MIP supplies the missing application- and wallet-layer standard so bridges, MPC vault networks (such as Midnight Nightmode / MCS or Axelar Amplifier), Xaman xApps, and Midnight Passport clients interoperate over a single deterministic specification.

## Specification

The key words MUST, MUST NOT, REQUIRED, SHALL, SHALL NOT, SHOULD, SHOULD NOT, RECOMMENDED, MAY, and OPTIONAL in this document are to be interpreted as described in [RFC 2119](https://www.rfc-editor.org/rfc/rfc2119).

### 1. Scope and Out of Scope

This MIP specifies:

1. Canonical network and asset identifiers for XRPL assets in Midnight contracts and Passport clients (Section 3).
2. Deterministic `domainSep` and token `color` derivation for XRP, Trust Line IOUs, and MPTs conforming to [MIP-0021](./mip-0021-domain-separation.md) (Section 4).
3. An extension key set for [MIP-0018](./mip-0018-on-chain-token-metadata.md) `TokenMetadata` events carrying verifiable XRPL origin metadata (Section 5).
4. Fail-closed XRPL vault settlement, admission, and accounting invariants for any conforming XRPL-to-Midnight bridge or MPC vault operator (Section 6).
5. Passport ACC deposit, withdrawal, scoped-grant (`MIP-0033`), and zero-DUST sponsorship composition rules (Section 7).
6. Dual-signed Xaman/XRPL wallet linking, xApp WebAuthn handoff, and the `@midnightntwrk/passport/ecosystems/xrpl` connector contract aligned with Passport's `adapter-multi-chain` seam (Section 8).
7. Versioning and amendment rules (Section 9).

**Out of scope:**

- Changes to Midnight consensus, Zswap, Compact language syntax (which belong in CoIPs), or Passport ACC circuits (`MIP-0012`/`MIP-0013`/`MIP-0030`/`MIP-0033`).
- Adding an XRPL `SHA-512Half` or Ed25519 owner authorization arm inside the ACC (deferred to a separate MIP-0030 successor if future demand justifies verifier-key budget).
- Specific consensus or threshold-cryptography internals of an upstream MPC/MCS signing committee (e.g., FROST/NEAR-MPC/Axelar Amplifier internals). This MIP defines the verification boundary and invariants any conforming vault/bridge MUST uphold.
- XRPL NFTs (`XLS-20`) and AMM LP tokens (`XLS-30`); reserved for a future extension version.
- XRPL `ConfidentialTransfer` (`ElGamal` + Bulletproofs) direct bridging, as that amendment is not yet active on XRPL mainnet as of 2026-12-28.
- XRPL `XChainBridge` (`XChainCommit`/`XChainClaim`), which is explicitly excluded because XRPL marks it *Obsolete: To Be Removed*.

### 2. Terminology

- **ACC**: A per-user Midnight Passport Account Custody Contract conforming to [MIP-0012](./mip-0012-native-asset-custody.md) and [MIP-0013](./mip-0013-account-authorisation.md).
- **Bridge Issuer Contract**: A Compact smart contract on Midnight conforming to [MIP-0011](./mip-0011-native-shielded-token.md) (`NativeShieldedTokenFamily` profile) and/or [MIP-0014](./mip-0014-native-unshielded-token.md) that mints and burns Midnight-native colors backed 1:1 by locked XRPL assets.
- **Color**: The 32-byte Midnight native token identifier `tokenType(domainSep, bridgeContractAddress)`.
- **XRPL Vault**: The XRPL L1 custody account(s) holding locked native XRP, Trust Line IOUs, or MPTs backing minted Midnight colors, controlled by an M-of-N `SignerListSet` multisig or threshold-MPC signing key with its master key disabled (`lsfDisableMaster`).
- **Drops**: The atomic integer unit of XRP (`1 XRP = 1,000,000 drops`).
- **Trust Line Token (IOU)**: An XRPL v1 fungible token uniquely identified by `(issuer_account_id, currency_code)`.
- **MPT**: An XRPL v2 Multi-Purpose Token (`MPTokensV1`) uniquely identified by its 192-bit (24-byte) `MPTokenIssuanceID`.
- **Conforming Consumer**: Any Midnight wallet, Passport app, indexer, dApp, or Xaman xApp implementing this specification.

### 3. Network and Asset Identification

#### 3.1 CAIP-2 Network Identifiers

Conforming APIs, metadata payloads, and cross-chain intents MUST identify Midnight networks using [MIP-0008](./mip-0008-caip-2-network-identifiers.md) (`midnight:<network-name>`, e.g., `midnight:mainnet`, `midnight:preprod`) and XRPL networks using the ChainAgnostic XRPL CAIP-2 grammar `xrpl:<network_id>` where `<network_id>` is the unsigned 32-bit integer reported by `server_info`:

| XRPL Network | CAIP-2 Identifier | `xrpl_network_id` (`Uint<32>`, LE4) |
|---|---|---|
| XRPL Mainnet (`livenet`) | `xrpl:0` | `0` (`0x00000000`) |
| XRPL Testnet | `xrpl:1` | `1` (`0x01000000`) |
| XRPL Devnet | `xrpl:2` | `2` (`0x02000000`) |
| Custom / Sidechain | `xrpl:<N>` | `N` (unsigned 32-bit LE) |

Consumers MUST reject cross-network mismatches (e.g., an `xrpl:1` Testnet vault deposit claiming to back an asset on `midnight:mainnet`).

#### 3.2 Canonical Binary XRPL Asset Descriptors

To eliminate Base58 and ASCII/hex representation ambiguity inside Compact circuits and hash preimages, every XRPL fungible asset MUST normalize to one of three canonical binary encodings:

1. **Native XRP (`asset_kind = 0x01`):**
   - `asset_bytes`: empty (0 bytes).
   - Integer unit: `drops` (`Uint<64>`, `decimals = 6`).
   - External CAIP-19 string: `xrpl:<network_id>/slip44:144`.

2. **Trust Line IOU (`asset_kind = 0x02`):**
   - `issuer_id`: 20-byte decoded XRPL `AccountID` (Base58Check decoded, version byte `0x00` and 4-byte checksum stripped).
   - `currency_20`: canonical 20-byte XRPL currency code:
     - For standard 3-character ASCII codes `C0 C1 C2` (forbidden to equal `"XRP"` case-insensitively): 12 zero bytes `0x00..00`, followed by `ASCII(C0, C1, C2)`, followed by 5 zero bytes `0x00..00`.
     - For non-standard 160-bit hex codes: exact 20 bytes, where byte 0 MUST NOT equal `0x00` (per XRPL protocol rules).
   - `asset_bytes`: `issuer_id (20 bytes) || currency_20 (20 bytes)` = **40 bytes**.
   - Precision rule: Because XRPL IOUs use decimal floating point (`mantissa * 10^exponent`) whereas Midnight UTXO values are unsigned integers (`Uint<128>`), each registered IOU MUST fix an immutable `scale: Uint<8>` (`0 <= scale <= 15`) at admission time. Inbound amounts that are not exact integer multiples of `10^(-scale)` MUST be truncated down to the nearest representable integer unit before minting, or rejected (fail-closed default: **reject**; truncation MAY only be enabled if the excess remainder is never credited).
   - External CAIP-19 string: `xrpl:<network_id>/token:<currency_code>.<issuer_r_address>`.

3. **Multi-Purpose Token (`asset_kind = 0x03`):**
   - `mpt_issuance_id`: exact 24-byte (192-bit) big-endian `MPTokenIssuanceID` (`4-byte Sequence || 20-byte Issuer AccountID`, matching XRPL ledger binary layout).
   - `asset_bytes`: `mpt_issuance_id` = **24 bytes**.
   - Integer unit: native MPT integer units (`Uint<64>`, matching XRPL `MPTAmount` max `2^63 - 1`), display `decimals = AssetScale` read from the XRPL `MPTokenIssuance` ledger entry at admission.
   - External CAIP-19 string: `xrpl:<network_id>/xls33:<48-or-64-char-uppercase-hex>` (implementations MUST serialize the canonical 24-byte binary ID in Compact circuits regardless of string display width).

### 4. Domain Separation and Deterministic Color Derivation

All hash constructions in this MIP conform strictly to [MIP-0021](./mip-0021-domain-separation.md) (Accepted, read 2026-12-28): ASCII separators of at most 32 bytes, namespace `mip-xxxx:` (replaced with `mip-NNNN:` upon numbering), colon-delimited lowercase segments, final `[v1]` suffix with no other `]`, placed unpadded as the first element of `persistentHash`.

#### 4.1 Reserved Domain Separators

| Separator String | Length (bytes) | Purpose |
|---|---:|---|
| `mip-xxxx:xrpl:xrp[v1]` | 21 | `domainSep` derivation for native XRP |
| `mip-xxxx:xrpl:iou[v1]` | 21 | `domainSep` derivation for Trust Line IOUs |
| `mip-xxxx:xrpl:mpt[v1]` | 21 | `domainSep` derivation for Multi-Purpose Tokens |
| `mip-xxxx:xrpl:dep[v1]` | 21 | Consumed XRPL deposit nullifier |
| `mip-xxxx:xrpl:slt[v1]` | 21 | Rolling per-period bucketed mint cap slot key |
| `mip-xxxx:xrpl:wid[v1]` | 21 | Deterministic per-withdrawal identifier (`withdrawal_id`) |
| `mip-xxxx:xrpl:mint[v1]` | 22 | Committee mint attestation digest (XRPL → Midnight) |
| `mip-xxxx:xrpl:burn[v1]` | 22 | Burn/withdrawal receipt digest (Midnight → XRPL) |
| `mip-xxxx:xrpl:reg[v1]` | 21 | Committee asset-registration attestation digest |
| `mip-xxxx:xrpl:pau[v1]` | 21 | Guardian pause / committee unpause digest |
| `mip-xxxx:xrpl:ref[v1]` | 21 | Committee expired-withdrawal refund digest |
| `mip-xxxx:xrpl:rot[v1]` | 21 | Committee epoch key-rotation proposal digest |
| `mip-xxxx:xrpl:can[v1]` | 21 | Committee pending key-rotation cancellation digest |
| `mip-xxxx:xrpl:cap[v1]` | 21 | Committee mint-cap reduction / timelocked increase / cancellation digest |
| `mip-xxxx:xrpl:met[v1]` | 21 | On-chain `MIP-0018` asset metadata commitment digest |
| `mip-xxxx:xrpl:sig[v1]` | 21 | Committee JubJub Schnorr signature challenge domain |
| `mip-xxxx:xrpl:link[v1]` | 22 | Off-chain / on-chain XRPL ↔ Passport account link digest |
| `mip-xxxx:xrpl:intent[v1]` | 24 | Cross-chain XRPL intent digest (C22/C25) |

Every separator above is strictly `<= 32` bytes and satisfies every [MIP-0021](./mip-0021-domain-separation.md) grammar constraint.

#### 4.2 `domainSep` and `color` Computation

For a Bridge Issuer Contract deployed at `bridge_addr = kernel.self()`, the 32-byte `domainSep` passed to `mintShieldedToken` (or `mintUnshieldedToken`) MUST be computed as:

```compact
// Native XRP (asset_kind = 0x01)
domainSep_xrp = persistentHash<[Bytes<21>, Uint<32>, Bytes<20>]>(
  ["mip-xxxx:xrpl:xrp[v1]", xrpl_network_id, xrpl_vault_account_id]
);

// Trust Line IOU (asset_kind = 0x02)
domainSep_iou = persistentHash<[Bytes<21>, Uint<32>, Bytes<20>, Bytes<20>, Bytes<20>, Uint<8>]>(
  ["mip-xxxx:xrpl:iou[v1]", xrpl_network_id, xrpl_vault_account_id, issuer_id, currency_20, scale]
);

// Multi-Purpose Token (asset_kind = 0x03)
domainSep_mpt = persistentHash<[Bytes<21>, Uint<32>, Bytes<20>, Bytes<24>]>(
  ["mip-xxxx:xrpl:mpt[v1]", xrpl_network_id, xrpl_vault_account_id, mpt_issuance_id]
);
```

And the resulting Midnight-native token color is the ledger-defined:

```compact
color = tokenType(domainSep, kernel.self());
```

Binding `xrpl_vault_account_id` into `domainSep` ensures that two different XRPL vaults (with different security/custody assumptions) cannot collide even if served by the same contract code, while `tokenType(..., kernel.self())` provides per-contract uniqueness per [MIP-0021](./mip-0021-domain-separation.md).

**Shielded vs. Unshielded Profiles:**
- **Shielded Profile (RECOMMENDED default):** Bridge Issuer Contract conforms to [MIP-0011](./mip-0011-native-shielded-token.md) `NativeShieldedTokenFamily` and mints shielded Zswap coins via `mintShieldedToken`. Recommended ticker prefix: `sXRP`, `sRLUSD`, etc.
- **Unshielded Profile (OPTIONAL):** For transparent institutional settlement, a separate issuer contract conforms to [MIP-0014](./mip-0014-native-unshielded-token.md) and mints via `mintUnshieldedToken`. Because Midnight tokens cannot convert natively between shielded and unshielded ledger pools, a contract MUST NOT claim a single color is both shielded and unshielded.

### 5. On-Chain Provenance Metadata (`MIP-0018` Extension)

When a Bridge Issuer Contract registers a new XRPL asset `domainSep`, an access-controlled registration/publish circuit MUST emit one or more [MIP-0018](./mip-0018-on-chain-token-metadata.md) `Misc` events (`name = pad(32, "mip-0018:token-metadata[v1]")`, header `kind = 1` for shielded UTXOs or `kind = 2` for unshielded UTXOs; never inside a constructor and never during normal mint/burn operations). The events MUST declare `"mip-xxxx"` in the space-separated `standards` field (e.g., `"mip-0011 mip-xxxx"` or `"mip-0014 mip-xxxx"`), the three common keys (`name`, `symbol`, `decimals`), and the following extension keys:

| Key | `MIP-0018` Value Type (`valType`) | Required | Meaning |
|---|---|---|---|
| `standards` | UTF-8 string (`1`) | MUST | Space-separated (`0x20`) list including `"mip-0011"` (or `"mip-0014"`) and `"mip-xxxx"` |
| `xrpl_chain` | UTF-8 string (`1`) | MUST | CAIP-2 chain ID, e.g. `"xrpl:0"` |
| `xrpl_kind` | unsigned integer (`2`), `Uint<8>` | MUST | `1` = XRP, `2` = Trust Line IOU, `3` = MPT |
| `xrpl_vault` | UTF-8 string (`1`) | MUST | Classic `r-address` of the locking XRPL Vault |
| `xrpl_issuer` | UTF-8 string (`1`) | MUST if `xrpl_kind == 2` | Classic `r-address` of the IOU issuer |
| `xrpl_currency` | UTF-8 string (`1`) | MUST if `xrpl_kind == 2` | 3-char ASCII or 40-char uppercase hex currency code |
| `xrpl_mpt_id` | UTF-8 string (`1`) | MUST if `xrpl_kind == 3` | 48-char uppercase hex `MPTokenIssuanceID` |
| `xrpl_clawback` | unsigned integer (`2`), `Uint<8>` | MUST if `xrpl_kind != 1` | `0` = clawback disabled on XRPL; `1` = clawback-enabled (see §6.2) |

**Consumer verification rule:** A Passport wallet or indexer MUST enforce a non-empty `trustedBridgeContracts` allowlist (omitting the allowlist MUST fail closed), verify `event.contractAddress` is allowlisted, verify `decimals === 6` for `xrpl_kind == 1` (and matching scale for IOUs/MPTs), recompute `domainSep` from `(xrpl_chain, xrpl_kind, xrpl_vault, ...)`, and verify that it equals the event header's `domainSep` and that `tokenType(domainSep, event.contractAddress) == color`. Malformed or truncated `MIP-0018` payloads MUST fail closed without unhandled exceptions. Because `MIP-0018` payloads are 256 bytes each, issuers SHOULD split keys across two consecutive `TokenMetadata` events for the same `(domainSep, kind)` when total record bytes exceed 223 bytes.

### 6. XRPL Vault Custody and Settlement Invariants

Any XRPL Vault backing tokens under this MIP MUST enforce the following invariants:

#### 6.1 Vault Account Configuration (Fail-Closed Defaults)
1. **No single-key master custody:** Production vaults (`xrpl:0`) MUST disable the master key (`AccountSet` with `asfDisableMaster`), MUST NOT configure an unapproved `RegularKey` or unexpected delegated permissions, and MUST authorize transactions exclusively via either (a) `SignerListSet` with at least 2 distinct signers, no individual signer weight `>= quorum`, and `quorum > floor(total_weight / 2)` (RECOMMENDED `>= 2/3` of total weight across independent operators), or (b) a threshold-MPC/FROST key with no single-party reconstruction.
2. **Network identity verification:** Relayers MUST query XRPL `server_info` and verify `info.network_id` matches the configured `xrpl_network_id` before attesting or submitting transactions.
3. **No rippling:** Vault accounts MUST NOT enable `asfDefaultRipple` and MUST set `tfSetNoRipple` on every Trust Line created via `TrustSet`.
4. **Reserve floor & backing invariant:** The vault MUST maintain an unbridged XRP buffer strictly greater than `base_reserve + (owner_count + reserve_headroom) * owner_reserve + max_pending_multisig_fees`. The reserve buffer MUST NOT be counted as mintable backing supply, and outstanding wrapped supply MUST NOT exceed reserve-adjusted vault balance.

#### 6.2 Asset Admission Policy (Clawback, Freeze, Transfer Fees)
1. **Clawback fail-closed default:** A Bridge Issuer Contract SHOULD reject admission of Trust Line IOUs whose issuer has `lsfAllowTrustLineClawback` enabled and MPTs with `tfMPTCanClawback` set. Relayer admission policies MUST require explicit, freshness-checked per-asset facts (`registered`, `scale`, `assetFrozen`, `assetClawbackEnabled`, `mptCanTransfer`, `maxMintUnits`) indexed by normalized canonical asset key; missing or stale facts MUST fail closed. If a specialized institutional bridge explicitly opts in (`xrpl_clawback = 1`), it MUST expose an on-chain insolvency/circuit-breaker halt state and Passport UIs MUST display a prominent issuer-clawback risk warning.
2. **Non-transferable & out-of-scope assets:** Vaults MUST reject MPTs where `tfMPTCanTransfer` is unset, invalid 3-character IOU currency codes (outside XRPL's standard 3-char alphabet), `"XRP"` as an IOU code, `0x00`-prefixed 40-hex codes, and `0x03`-prefixed XRPL AMM LP token codes.
3. **Freeze handling & role separation:** If an XRPL issuer freezes the vault's Trust Line or locks its MPT (`tfMPTCanLock`), a dedicated guardian role MAY fast-pause the asset via a non-contending `pausedAssets: Set<Bytes<32>>` accompanied by `pauseRecords` (`reasonCode`, `pausedAt`, bounded review deadline `expiresAt <= 7 days`) and per-asset `pauseNonces` replay protection; pauses MUST remain fail-closed until an explicit M-of-N committee `unpauseAsset` call (`expiresAt` is an operator review deadline, never an automatic unpause), and unpausing, timelocked cap increases, and committee key rotation MUST require M-of-N committee quorum.
4. **Transfer fees:** For IOUs or MPTs with non-zero issuer `TransferRate` / `TransferFee`, the minted amount MUST equal the exact net amount credited to the vault (`delivered_amount`), never the gross amount sent by the user.

#### 6.3 Deposit Verification (XRPL → Midnight)
1. **Finality:** A deposit MUST NOT be attested until the XRPL transaction is in a **validated** ledger (`validated === true`) with `meta.TransactionResult === "tesSUCCESS"`.
2. **Partial Payment defense & exact arithmetic:** Verifiers MUST read `meta.delivered_amount` (never `tx.Amount`) using exact integer decimal and scientific-notation parsing, and reject amounts exceeding the asset's per-tx `maxMintPerTx` cap or Midnight's `Uint<64>` mint limit. Transactions lacking a valid `meta.delivered_amount` MUST be rejected.
3. **Replay protection & threshold committee quorum:** Each XRPL deposit is uniquely identified by `deposit_nullifier = persistentHash("mip-xxxx:xrpl:dep[v1]", xrpl_network_id, xrpl_tx_hash)`. The Bridge Issuer Contract MUST verify an M-of-N threshold committee quorum (e.g., 2-of-3 JubJub Schnorr signatures per `MIP-0013` §5.2 over `mint_digest`), reject zero recipients, enforce unique coin nonces (`usedCoinNonces`), and abort if `deposit_nullifier` was already consumed.
4. **Structured XRPL Memo binding & single-outcome deposit ledger:** Deposits from XRPL MUST carry a Memo with:
   - `MemoType` = hex(`"mip-xxxx/deposit/v1"`)
   - `MemoData` = canonical UTF-8 JSON `{ "net": "midnight:<name>", "to": "<non-zero-32-byte-hex>", "recipientType": "user" | "contract", "mode": "shielded" }` (unsupported modes such as `"unshielded"` MUST be rejected until an unshielded Mint circuit is implemented)
   - Every validated `tesSUCCESS` deposit MUST be persisted in an atomic single-outcome ledger (`APPROVED_FOR_MINT` → `MINTED`, or `APPROVED_FOR_MINT` → `REFUND_PENDING` ONLY after verifying Midnight `deposit_nullifier` non-consumption and mint-period expiry, and `REFUND_PENDING` → `REFUND_SUBMITTED` → `REFUND_RETRYABLE` / `REFUND_SETTLED` with verified XRPL absence/outcome/delivery checks) so a deposit can NEVER be both minted and refunded. Transient admission failures (stale facts, paused/frozen asset, exhausted period cap) MUST return retryable without queueing a refund; permanent admission failures MUST persist a durable `DepositRefundRecord` (preserving `SourceTag` and flagging manual review where required) that permanently blocks future minting.
5. **Mint, fixed-window bucketed cap, & refund attestation preimages:** To prevent both permanent lifetime cap exhaustion after burns and same-asset concurrent mint transcript contention, mint caps MUST use a fixed-window per-period budget (`mint_period_seconds`, total per-period ceiling = `cap_slot_count × max_mint_per_slot`; operators SHOULD size caps accounting for period-boundary bursts) partitioned across up to 8 parallel `cap_slot` buckets (`periodSlotMinted`). Committee attestations MUST bind `committee_epoch`, `coin_nonce`, `recipient_type` (`1` = user `ZswapCoinPublicKey`, `2` = contract `ContractAddress`), `recipient_bytes`, and (for mints) `period_id` + `cap_slot`, and all safety-critical admission fields (`asset_kind`, `scale`, `can_transfer`, `clawback_enabled`, `max_mint_per_tx`, `max_mint_per_slot`, `cap_slot_count`, `metadata_digest`) for registrations:
   ```text
   mint_digest = persistentHash(
     "mip-xxxx:xrpl:mint[v1]",
     bridge_contract_addr,
     committee_epoch_u64,
     xrpl_network_id_u32,
     xrpl_tx_hash_32b,
     domainSep_32b,
     amount_u128,
     coin_nonce_32b,
     recipient_type_u8,
     recipient_bytes_32b,
     period_id_u64,
     cap_slot_u8
   )

   refund_digest = persistentHash(
     "mip-xxxx:xrpl:ref[v1]",
     bridge_contract_addr,
     committee_epoch_u64,
     withdrawal_id_32b,
     coin_nonce_32b,
     recipient_type_u8,
     recipient_bytes_32b
   )
   ```

#### 6.4 Withdrawal Verification (Midnight → XRPL)
1. **Burn finality & durable `SUBMITTED` state machine:** An XRPL release `Payment` MUST NOT be signed until the Midnight burn transaction reaches GRANDPA finality. Before broadcasting any XRPL payment, the relayer MUST persist the withdrawal in a durable store (surviving restarts) in state `SUBMITTED` along with `(txHash, sequence, submitted_ledger_index, LastLedgerSequence)`. Ambiguous submission results (`terQUEUED`, `tefPAST_SEQ`, `tefALREADY`, timeouts) MUST remain `SUBMITTED` and MUST NOT be re-submitted or refunded until either a validated XRPL ledger confirms inclusion or verified absence against an XRPL node whose `complete_ledgers` range covers `[submitted_ledger_index, LastLedgerSequence]` with no gaps (with `validated_ledger_index > LastLedgerSequence`) confirms the transaction was not included (see item 4).
2. **Transient vs. Merkle burn compliance:** Per [MIP-0011](./mip-0011-native-shielded-token.md), when a user sends a shielded coin to the Bridge Issuer Contract in the same transaction (`withdraw_shielded_to_contract` joined with `burn_to_xrpl`), the bridge contract MUST burn the coin via the transient path (`sendImmediateShielded` to `shieldedBurnAddress()`); contract-held coins from prior blocks MUST use the Merkle path (`sendShielded`).
3. **Non-contending per-withdrawal on-chain record:** To prevent concurrent burns, mints, and pauses from invalidating one another's ZK proof transcripts on Midnight, the Bridge Issuer Contract MUST NOT mutate global counters or shared asset structs during `burnToXrpl`. Instead, it MUST validate `xrplDestAccountId != 0`, `xrplDestAccountId != xrplVaultAccountId`, and `(hasDestTag == 1 || destTag == 0)`, derive a deterministic `withdrawal_id`, and insert a full `WithdrawalRecord` (domainSep, amount, destination, tag, `burn_digest`) into `withdrawals: Map<Bytes<32>, WithdrawalRecord>`:
   ```text
   withdrawal_id = persistentHash(
     "mip-xxxx:xrpl:wid[v1]",
     bridge_contract_addr,
     coin_nonce,
     coin_color,
     coin_value_u128
   )

   burn_digest = persistentHash(
     "mip-xxxx:xrpl:burn[v1]",
     bridge_contract_addr,
     withdrawal_id,
     xrpl_network_id,
     domainSep,
     amount_u128,
     xrpl_dest_account_id_20b,
     has_dest_tag_u8,
     dest_tag_u32
   )
   ```
4. **Degraded / Failure Mode, Proof-of-Absence, Refund Recheck, & On-Chain Refund:** Settlement verification MUST verify `tx.Account === expectedVault`, `Destination`, `DestinationTag`, and the exact expected XRPL asset (native XRP drops vs exact IOU currency+issuer vs exact MPT issuance ID). Relayers MUST read finalized Midnight refund status (`refundedWithdrawals.member(withdrawal_id)`) both when registering a burn and immediately before signing/submitting any XRPL release payment so an already-refunded withdrawal is never paid. If a validated XRPL release fails with a non-paying `tec*` code (`tecNO_LINE`, `tecNO_AUTH`, `tecNO_DST_INSUF_XRP`, `tecNO_PERMISSION`, `tecPATH_DRY`), the withdrawal transitions `SUBMITTED` → `RETRYABLE_CLAIM` (distinguishing user opt-in failures from vault liquidity/path alerts) so the user or operator can remediate and retry with a fresh sequence. A `SUBMITTED` withdrawal MUST NEVER transition directly to `REFUND_ELIGIBLE` merely because `LastLedgerSequence` has passed (a payment may have succeeded at or before `LastLedgerSequence`). Before clearing any `SUBMITTED` transaction or signing `refundExpiredWithdrawal`, relayers and every committee signer MUST query the submitted `txHash` against an XRPL node whose `complete_ledgers` range covers `[submitted_ledger_index, LastLedgerSequence]` with no gaps, confirm the transaction is absent from validated history, and preserve every historical `txHash` in an immutable audit trail. Only after verified absence (or validated non-paying `tec*` failure) and the bounded timeout (RECOMMENDED: 72 hours) does the withdrawal become `REFUND_ELIGIBLE` for the single-use `refundExpiredWithdrawal` circuit (`refundedWithdrawals: Set<Bytes<32>>`), transitioning the relayer record to terminal `REFUNDED`.
5. **Timelocked Committee Rotation, Cap Increases, & Liveness Fallback:** Committee rotations and mint-cap increases MUST use a two-step timelocked workflow (`proposeCommitteeRotation` → `executeCommitteeRotation` / `cancelCommitteeRotation`, and `proposeAssetCapIncrease` → `executeAssetCapIncrease` / `cancelAssetCapIncrease`) with a mandatory minimum delay (`>= 3600` seconds via Ledger 9 `blockTimeLte`/`blockTimeGte`). Emergency cap decreases (`reduceAssetMintCaps`) apply immediately and MUST automatically cancel any pending cap increase for that asset; pending cap increases MUST also record `proposed_epoch` and MUST be rejected on execution if `committee_epoch` has rotated. Rotation proposals and cancellations MUST bind a monotonic `rotation_nonce` incremented on every proposal, cancellation, and execution so cancelled rotation approvals can never be replayed, and execution MUST increment `committee_epoch` so pre-rotation epoch approvals cannot be replayed post-rotation. If the committee halts beyond an emergency timeout (RECOMMENDED: 14 days), governance/recovery procedures MUST publish an auditable snapshot of unspent Midnight supply per `domainSep` against locked XRPL vault balances.

### 7. Midnight Passport ACC Composition

#### 7.1 Direct Deposit to Passport ACC
Because [MIP-0012](./mip-0012-native-asset-custody.md) deposits are permissionless:
- For **shielded** bridged XRPL assets (`sXRP`, `sIOU`, `sMPT`), the depositor/relayer reads the recipient ACC's current `enc_key` from the Midnight indexer, seals the 192-byte inbox entry for the minted coin, and joins `Bridge.mint_to_passport(...)` with `ACC.deposit_shielded(...)` in a single transaction via `Transaction.addIntent` (MUST NOT use `Transaction.merge`).
- If the recipient's `enc_key` rotates between sealing and inclusion, the relayer MUST re-read `enc_key` and re-seal before retrying (matching Passport SDK Example 6).

#### 7.2 Spending and Withdrawing via Passport ACC & Scoped Grants
- **Owner spend:** User authorizes `withdraw_shielded_to_contract` (or `withdraw_unshielded`) via any enrolled ACC device arm (`JubJub`, `p256` passkey, or `k256` envelope 0).
- **Scoped Grant spend (`MIP-0033`):** A dApp or AI agent (`@midnightntwrk/passport/agent`) requests a `GrantRequest` scoped strictly to the XRPL asset's `color`, with explicit `perCall`, `total`, `maxCoinValue`, optional `recipient` pin (e.g., pinned to `XrplBridge` or a DEX contract), and `expiry`.
- **Joined transaction rule:** Because a called contract cannot run private witnesses, a shielded withdrawal from an ACC into the Bridge Issuer Contract MUST compose two intents in one transaction using `joinIntents` / `Transaction.addIntent`:
  1. `ACC.withdraw_shielded_to_contract_<arm>` (or `_with_grant_<arm>`) sending `color` to `XrplBridge`.
  2. `XrplBridge.burn_to_xrpl(...)` consuming that same-tx coin via `sendImmediateShielded`.
- **Surviving change coin rule:** Clients MUST persist only the surviving change coin returned live by the transaction, per [MIP-0012](./mip-0012-native-asset-custody.md) §6.3.

#### 7.3 Zero-DUST Fee Abstraction (`C24`)
XRP holders onboarding to Midnight Passport MUST NOT be required to hold NIGHT or DUST:
- Clients balance `['shielded', 'unshielded']` only and hand the proven transaction to a substitutable DUST Sponsor service (`adapter-broadcast` / `sponsorFees`), which balances `['dust']` and submits within the transaction's TTL.
- The sponsor MUST decode `provenTransactionHex` directly (never trusting caller-supplied target contract, circuit, fee, or TTL metadata), recheck remaining TTL immediately prior to submission inside its serialized queue, bound each submission with a finite timeout so one hung submission cannot stall the queue, and enforce queue depth, per-requester quotas, and daily DUST budgets.
- The sponsor MUST NOT be treated as an authorizing party in any Bridge or ACC circuit.
- Sponsors MAY recoup operating costs via a transparent basis-point bridge fee denominated in the bridged XRPL asset (deducted explicitly in-circuit), or via Midnight's Capacity Exchange once its public integration interface is published.

### 8. Wallet Linking, Xaman xApp Interop, and Multi-Chain Connector

#### 8.1 Dual-Signed Account Linking (XRPL Wallet ↔ Passport ACC)
Because XRPL wallets cannot directly sign [MIP-0030](./mip-0030-ecdsa-account-authorisation.md) `k1` envelope-0 challenges, linking an XRPL `r-address` to a Passport account MUST use dual proof-of-possession:
1. The server generates a single-use, session-bound 32-byte `nonce` with finite issued-at and expiry timestamps (TTL `<= 300s`, rejecting non-finite, future-dated, or empty-session requests) and atomically consumes the nonce on verification.
2. **Midnight side:** User completes Passport Signed Sign-In ([MIP-0033](./mip-0033-scoped-grants.md) §10) verified server-side against the ACC and `@midnames/sdk` name registry root.
3. **XRPL side:** User signs a Xaman `SignIn` pseudo-transaction (or CAIP-122 `xrpl` message) carrying `MemoData = persistentHash("mip-xxxx:xrpl:link[v1]", sha256(midnight_network), acc_address, xrpl_network_id, xrpl_account_id_20b, nonce, expires_at_ms)`. The server MUST cryptographically verify the XRPL secp256k1/Ed25519 signature over this exact digest, verify that the signing public key controls the claimed `xrpl_account_id_20b` (accounting for `lsfDisableMaster` and `RegularKey`), and in Xaman xApp mode MUST verify the JWT claim `accountaccess === "FULL"`.
4. **Privacy rule:** The link record SHOULD remain private (stored in encrypted WPP storage or server session) unless the user explicitly consents to publishing a W3C DID binding (`did:xrpl:1:<r-address>` via `DIDSet` referencing `did:midnight`).

#### 8.2 Xaman xApp WebAuthn Handoff Rule
In mobile xApp WebViews where WebAuthn `navigator.credentials` (`p256` passkeys + PRF) is unavailable or restricted:
- The xApp MUST launch Passport onboarding, `signInUrl`, and `requestGrant` redirects in the platform system browser (`ASWebAuthenticationSession` / Android Custom Tabs) and return to the xApp via an allowlisted deep-link `redirect_uri` carrying the raw URL fragment.
- Clients MUST pass the raw callback fragment unmodified to server-side `verifySignIn` (never `JSON.stringify` decoded `Uint8Array` fields).
- A `MIP-0033` spending grant MUST NEVER be accepted as a login credential, and a Signed Sign-In MUST NEVER authorize asset movement.

#### 8.3 Ecosystem Connector (`@midnightntwrk/passport/ecosystems/xrpl`, Post-V1 / C25)
Mirroring the SDK architecture's `mn-passport-ecosystems` packages (`/solana` and `/evm`), a conforming XRPL ecosystem adapter:
- MUST depend only on `mn-passport-protocol` (holding no private keys and no ACC runtime).
- Exposes a lightweight request interface (`connect()`, `signAndSubmitXrplTx(txJson)`, `signMessage(memo)`) to XRPL dApps so Passport appears alongside Xaman and browser wallets.
- Sends the raw `txJson` (requiring `Account`, `TransactionType`, `Fee`, `Sequence`/`TicketSequence`, and `LastLedgerSequence`) plus a fresh 32-byte `nonce` to Passport `owner`. Passport `owner` MUST independently compute the canonical XRPL binary encoding commitment (via `ripple-binary-codec`, never `JSON.stringify`), derive the browser-verified `MessageEvent.origin`, render its own deterministic human-readable transaction summary (never trusting dApp-supplied text), and authorize `persistentHash("mip-xxxx:xrpl:intent[v1]", acc_address, xrpl_network_id, sha256(origin), canonical_tx_commitment, nonce)`. The connector MUST verify that the returned `requestId`, `accAddressHex`, `xrplChain`, `canonicalTxCommitmentHex`, and `intentDigestHex` match the request before resolving.

#### 8.4 Optional Compliance Interoperability (`XLS-70` ↔ Passport ZK Proofs)
Where a dApp requires regulatory compliance:
- **XRPL → Midnight:** An attestor MAY verify an active XRPL `Credential` (`XLS-70`) or Xaman KYC attestation and issue a private leaf into Passport's attestation tree (`C18–C19`), allowing the holder to prove eligibility inside Midnight circuits via ZK selective disclosure (`C20`) without revealing their XRPL `r-address`.
- **Midnight → XRPL:** A holder MAY present a Midnight Passport selective-disclosure proof to an XRPL Credential Issuer, which submits `CredentialCreate` for a fresh XRPL address so the user can participate in XRPL Permissioned Domains and `DepositAuth`-gated pools.

### 9. Versioning and Post-Quantum Evolution (`MIP-0036` & `LFDT-Nightstream`)

This MIP uses two versioning axes:

1. **Wire and hash format version (`[vN]` / `/vN`):** Carried in every [MIP-0021](./mip-0021-domain-separation.md) domain separator (`mip-xxxx:xrpl:*[v1]`) and XRPL memo type (`mip-xxxx/deposit/v1`). Adding optional `MIP-0018` metadata keys or supporting additional XRPL networks (`xrpl:<N>`) is a backwards-compatible amendment requiring no version bump. Changing any `domainSep` preimage, binary asset descriptor layout, or fail-closed settlement invariant MUST increment the version suffix (`[v2]`) via a superseding MIP that lists this MIP in `Replaces`.
2. **Ecosystem adapter & committee auth scheme version:** Follows `mn-passport-protocol` semantic versioning (`PROTOCOL_VERSION`) and explicit `auth_scheme` identifiers (`jubjub-schnorr-v1`, reserving `ml-dsa-65-v2`, `musig-l-nightstream-v2`, and `nightstream-xrpl-ivc-v3`).

#### 9.1 Post-Quantum Readiness & Roadmap
- **Phase 1 (Active in V1):** All deterministic asset derivations, nullifiers, and signing digests use **SHA-256 (`persistentHash`)**, retaining 128-bit post-quantum collision/preimage security, alongside versioned domain separators (`[v1]`) and timelocked epoch rotation.
- **Roadmap — Shielded Note Confidentiality (`MIP-0036`):** [MIP-0036](./mip-0036-post-quantum-note-encryption-zswap.md) (**X-Wing / ML-KEM-768 + X25519** hybrid note encryption for Zswap) is currently a **Draft MIP** targeting future Midnight testnet/mainnet deployment. Because `sXRP`, `sRLUSD`, and `sMPT` are standard `MIP-0011` shielded tokens, they will automatically inherit `MIP-0036` once Midnight deploys it, with zero bridge-contract or asset-color changes.
- **Phase 2 (Post-Quantum Committee & XRPL PQ Keys):** Once Midnight exposes post-quantum signature verification primitives and XRPL activates post-quantum account keys, bridge deployments upgrade committee attestations from `jubjub-schnorr-v1` to lattice-based threshold signatures (**ML-DSA** / **MuSig-L**, as studied in `LFDT-Nightstream/MVE-Planning`) via timelocked epoch rotation without altering canonical `domainSep` or token `color` identities.
- **Phase 3 (Trustless `LFDT-Nightstream` / `Starstream` Proving):** Today, [`LFDT-Nightstream/Nightstream`](https://github.com/LFDT-Nightstream/Nightstream) (Module-SIS lattice IVC folding) is unaudited research code whose v1 proofs are non-zero-knowledge and bounded to 64 steps, so it is intentionally excluded from V1. Once Nightstream reaches audited, zero-knowledge production readiness on Midnight, a superseding `[v2]`/`[v3]` profile can replace committee mint attestations with post-quantum Nightstream IVC proofs of XRPL UNL consensus and `meta.delivered_amount` inclusion.

## Rationale

### Key Design Decisions and Rejected Alternatives

1. **Wrapping XRPL assets as `MIP-0011` / `MIP-0014` native colors instead of modifying `MIP-0012` ACCs.**
   - *Why chosen:* ACC Schema 10 already custodies arbitrary Midnight-native colors (both stateless shielded and unshielded) and enforces `MIP-0033` grants per color. Reusing `MIP-0011` (`NativeShieldedTokenFamily`) yields immediate compatibility with Passport wallets, Zswap atomic swaps, and future C2C calls without touching the ACC's 73 circuits or 15,000-byte per-wave verifier-key budget.
   - *Rejected alternative — `MIP-0004` map-only contract tokens:* Account-based maps expose contract interaction on every transfer and cannot natively reside in an ACC's stateless shielded inbox without extra `toUtxo`/`fromUtxo` conversion hops. (Bridges MAY still pair with a `MIP-0004` wrapper downstream for DeFi protocols that need map balances.)
   - *Rejected alternative — one contract per XRPL token:* Multi-asset XRPL bridges must support XRP plus dozens of IOUs and MPTs. `NativeShieldedTokenFamily` allows a single audited bridge contract to issue deterministic colors per XRPL asset without per-asset contract deployment overhead.

2. **Passkey-owned Passport + dual-signed Xaman linking instead of direct Xaman `k256` ACC signing.**
   - *Why chosen:* Xaman signs XRPL `SHA-512Half` binary transaction blobs, not raw `MIP-0030` envelope-0 (`SHA-256(c)`) digests. Keeping Passport's native `p256` passkey arm preserves seedless UX, multi-device peerage, and `MIP-0022` BUSS recovery while letting Xaman handle native XRPL signing cleanly.
   - *Rejected alternative — adding an XRPL `SHA-512Half` verification circuit to ACC:* In-circuit SHA-512 + canonical XRPL binary parsing would add substantial proving cost (`k`) and verifier-key bytes to every ACC deployment for a single external wallet format.

3. **Excluding `XChainBridge` in favor of `SignerListSet` multisig / MPC vaults (Nightmode/MCS or Axelar Amplifier).**
   - *Why chosen:* XRPL officially marks `XChainBridge` *Obsolete: To Be Removed*. `SignerListSet` (live since 2016, expanded to 32 signers in 2022) and threshold-MPC keys work natively on XRPL mainnet today, require zero XRPL amendments, and match both Axelar Amplifier's live XRPL Gateway and Midnight's Nightmode MPC vault architecture.

4. **Fail-closed default rejecting clawback-enabled IOUs/MPTs.**
   - *Why chosen:* If an XRPL token issuer invokes clawback on the locking vault, the shielded supply on Midnight becomes under-collateralized with no protocol mechanism to forcibly burn shielded Zswap UTXOs held by arbitrary users. Rejecting clawback-enabled assets by default prevents silent insolvency; institutional opt-in requires explicit metadata disclosure (`xrpl_clawback = 1`) and circuit-breaker halts.

### Boundaries with Neighboring MIPs

| Neighboring MIP | Status (read 2026-12-28) | Ownership Boundary |
|---|---|---|
| `MIP-0008` | Proposed | Owns `midnight:<name>` CAIP-2 grammar; this MIP adopts it alongside `xrpl:<id>`. |
| `MIP-0011` / `MIP-0014` | Proposed | Own native shielded/unshielded mint & burn circuit semantics; this MIP specifies the XRPL `domainSep` inputs and bridge invariants. |
| `MIP-0012` / `MIP-0013` / `MIP-0030` / `MIP-0033` | Accepted | Own ACC custody, authorization arms, and scoped grants; this MIP composes with them unchanged. |
| `MIP-0018` | Accepted | Owns `TokenMetadata` event transport; this MIP defines XRPL provenance extension keys on that transport. |
| `MIP-0021` | Accepted | Owns domain-separation grammar; this MIP conforms to `mip-xxxx:...` tags `<= 32` bytes. |
| `MIP-0023` | Proposed | Owns Cardano BEEFY/MMR consensus bridge; this MIP addresses XRPL L1 (which has no smart-contract light client). |

## Path to Active

### Acceptance Criteria

This MIP advances from **Accepted** to **Active** when all of the following objective milestones are met and publicly evidenced:

1. **Reference Bridge Contract & Vault:** At least one open-source Compact Bridge Issuer Contract (`NativeShieldedTokenFamily`) and XRPL `SignerListSet` / MPC vault reference implementation pass all normative test vectors (`A1–A6` and `R1–R10` in [Testing](#testing)).
2. **Independent Consumer Interoperability:** At least **two independent consumers** (e.g., Midnight Passport SDK/wallet UI and an independent indexer or Xaman xApp) decode the `MIP-0018` XRPL provenance events, recompute `domainSep`/`color`, and reject spoofed metadata (`R4`).
3. **End-to-End Testnet Receipts:** Published, reproducible transaction receipts across **XRPL Testnet (`xrpl:1`) ↔ Midnight Preprod (`midnight:preprod`)** demonstrating:
   - Native XRP deposit → shielded `sXRP` inside a Schema-10 Passport ACC (zero-DUST user, sponsored via `C24`).
   - Trust Line IOU and MPT deposits → `sIOU` / `sMPT` inside a Passport ACC.
   - `MIP-0033` scoped-grant spend of `sXRP` and joined `withdraw_shielded_to_contract` + `burn_to_xrpl` → validated XRPL release `Payment`.
   - `RETRYABLE_CLAIM` recovery when the XRPL destination initially lacks a Trust Line (`tecNO_LINE`).
4. **Independent Security Review:** External audit or formal review of the reference bridge contract, XRPL deposit verifier (`delivered_amount` & replay handling), and key/signing boundaries.

### Implementation Plan

Workstreams are designed so each can ship independently with **no breakage** to prior layers:

1. **Workstream 1 — Canonical Encoding & Metadata Library (TypeScript / Rust):** Implement binary XRPL asset normalization, `domainSep` derivation, `MIP-0018` XRPL metadata encoder/decoder, and JSON test vectors. *Ships standalone; no chain dependency.*
2. **Workstream 2 — Compact Bridge Issuer Contract (`xrpl_bridge.compact`):** Implement `NativeShieldedTokenFamily` mint/burn circuits, replay protection, `MIP-0018` emission, and `MIP-0002` withdrawal events. *Depends on Workstream 1; zero changes to ACC.*
3. **Workstream 3 — XRPL Vault & Relayer + DUST Sponsor:** Deploy `SignerListSet` multisig (or Nightmode/MCS MPC) vault on `xrpl:1`, validated-ledger watcher (`delivered_amount`), and serialized DUST sponsor (`C24`). *Depends on Workstream 2.*
4. **Workstream 4 — Xaman xApp & Passport Connect Integration:** Build dual-signed linking (`SignIn` + `verifySignIn`), OS-browser passkey handoff, and `MIP-0033` `sXRP`/`sIOU`/`sMPT` grant flows. *Depends on Workstreams 1 & 3.*
5. **Workstream 5 — Post-V1 Ecosystem Adapter (`@midnightntwrk/passport/ecosystems/xrpl`):** Wire `adapter-multi-chain` once upstream Midnight Nightmode/MCS (C25) stabilizes. *Additive; does not block Workstreams 1–4.*

## Backwards Compatibility Assessment

- **Hard fork required?** No. This is a pure `Standards`-category proposal operating at the Compact contract, `MIP-0018` event, and wallet SDK layers.
- **Impact on existing Passport ACC deployments:** None. Existing Schema-10 ACCs conforming to `MIP-0012`, `MIP-0013`, `MIP-0030`, and `MIP-0033` can receive, hold, grant, and withdraw wrapped XRPL colors with zero circuit upgrades or migrations.
- **Impact on existing `MIP-0018` consumers:** Consumers unaware of `"mip-xxxx"` safely ignore the `xrpl_*` extension keys while still rendering `name`, `symbol`, and `decimals` normally (per `MIP-0018` extensibility rules).
- **Impact on XRPL:** None. Uses only existing XRPL Mainnet features (`Payment`, `TrustSet`, `MPTokenAuthorize`, `SignerListSet`, `DIDSet`, `Credentials`).

## Security Considerations

1. **XRPL Partial Payment Attack (`tfPartialPayment`):** An attacker sends an IOU `Payment` with `tx.Amount = 1,000,000` and `DeliverMin = 1`, delivering only `1` unit. *Mitigation:* Verifiers MUST exclusively trust `meta.delivered_amount` on `validated === true` transactions with `tesSUCCESS` (§6.3).
2. **Issuer Clawback / Freeze Under-Collateralization:** An XRPL issuer with clawback enabled could seize vault holdings while shielded Midnight tokens remain spendable. *Mitigation:* Fail-closed admission rejecting clawback-enabled IOUs/MPTs by default; mandatory `xrpl_clawback` provenance flag and bridge halt circuit-breaker if opted in (§6.2).
3. **Joined-Transaction Coin Stranding:** Merging ACC and Bridge transactions with `Transaction.merge` duplicates claimed outputs or fails balancing; persisting a consumed change coin strands funds. *Mitigation:* Mandatory `Transaction.addIntent` / `joinIntents` composition and `MIP-0012` §6.3 surviving-coin persistence (§7.1–7.2).
4. **Metadata Spoofing:** A malicious contract could emit `MIP-0018` events claiming `symbol = "sXRP"` and `xrpl_vault = <real_vault>`. *Mitigation:* Consumers MUST verify `domainSep` recomputation AND check the emitting `contractAddress` against a trusted bridge registry/allowlist (provenance binds to `(contractAddress, domainSep)`, not ticker string alone).
5. **Cross-Chain Privacy & Linkability Boundary:** XRPL is a public ledger (`r-address`, amounts, memos are public). On deposits, including a user's raw ACC address in an XRPL memo publicly links that `r-address` to the ACC contract address. On withdrawals, persisting `xrplDestAccountId` in on-chain `WithdrawalRecord` (required to prevent stranded funds on indexer loss) exposes the destination `r-address` in public Midnight contract state. *Mitigation:* Deposits SHOULD target an ephemeral stealth/commitment address or one-hop shielded transfer (`MIP-0012` §6.6) before sweeping into the user's ACC; users requiring unlinkable exits SHOULD withdraw to a fresh XRPL address; clients MUST disclose both linkability boundaries to users.
6. **Replay and Double-Minting:** Re-submitting an attested XRPL transaction hash or replaying a cross-network testnet deposit onto mainnet. *Mitigation:* Binding `bridge_contract_addr`, `xrpl_network_id`, and `xrpl_tx_hash` in `mint_digest` plus an on-chain consumed-deposit registry (§4.2, §6.3).
7. **Fee-Payer / Authorization Confusion:** A compromised DUST sponsor could attempt to substitute parameters or claim caller privileges. *Mitigation:* Sponsors receive already-proven transactions and can only attach `['dust']`; circuits MUST never authenticate callers by fee payer (§7.3).
8. **Xaman WebView / Login-CSRF Risks:** Unbound nonces or accepting a `MIP-0033` spending grant as login allow session fixation. *Mitigation:* Atomic, session-bound nonces, raw URL fragment server-side verification, strict JWT `accountaccess === "FULL"` checks in xApps, and separation of sign-in from spending grants (§8.1–8.2).
9. **Vault Key Compromise / Liveness:** Multisig/MPC operator collusion or key loss. *Mitigation:* Master key disabled on XRPL (`asfDisableMaster`), threshold `>= 2/3` independent signers, deterministic epoch rotation, and auditable reserve-vs-supply proof-of-reserves (§6.1, §6.4).

## Implementation

No implementation code is included in this PR per [MIP-0001](./mip-0001-mip-process.md). Conforming implementations span the following components:

- **Compact Contracts:** New `xrpl_bridge.compact` implementing `MIP-0011` (`NativeShieldedTokenFamily`), `MIP-0018` metadata emission, and `MIP-0002` burn logs (reusing OpenZeppelin Compact Contracts).
- **Midnight Passport SDK (`midnightntwrk/midnight-passport-sdk`):**
  - `mn-passport-core`: `MIP-0018` XRPL provenance verifier helper and `Multi-chain` seam (`adapter-multi-chain`) consumer.
  - `mn-passport-ecosystems`: Optional post-V1 `/xrpl` subpath package depending only on `mn-passport-protocol`.
- **External Services (Substitutable per Passport P8):**
  - XRPL Vault (`SignerListSet` multisig or Midnight Nightmode / MCS MPC committee) + validated-ledger relayer.
  - DUST Fee Sponsor service (two-sided `['dust']` balancing per Passport C24).
  - Xaman xApp / Web client using `xumm` SDK + `verify-xrpl-signature` + `@midnightntwrk/passport/connect`.

## Testing

Conforming implementations MUST pass the following normative test suite (machine-readable vectors v4.0.0 published in [`mips/mip-xxxx/vectors.json`](./mip-xxxx/vectors.json), derived with Midnight Ledger 9 `compact 0.38.0` / `language 0.30.0`):

### Normative Must-Accept Vectors (`A1–A6`)
- **A1 (Native XRP `domainSep`):** `xrpl:0` (`0`), known 20-byte vault `AccountID` → exact 32-byte `domainSep_xrp` and `color = tokenType(domainSep_xrp, bridgeAddr)` match across independent TypeScript and Rust implementations.
- **A2 (Standard 3-char IOU `domainSep`):** `xrpl:0`, issuer `rMxCKbEDwqr76QuheSUMdEGf4B9xJ8m5De`, currency `"USD"` padded to `0x00*12 || "USD" || 0x00*5`, `scale = 6` → deterministic `domainSep_iou`.
- **A3 (Non-standard 40-hex IOU `domainSep`):** `xrpl:0`, issuer + 20-byte hex currency (`524C555344000000000000000000000000000000`, `"RLUSD"`), `scale = 6` → deterministic `domainSep_iou`.
- **A4 (MPT `domainSep`):** `xrpl:0`, 24-byte `MPTokenIssuanceID` → deterministic `domainSep_mpt`.
- **A5 (`MIP-0018` provenance verification):** Two-event `TokenMetadata` emission for `sRLUSD` (`xrpl_kind = 2`) decodes cleanly and passes recomputed `domainSep` equality check.
- **A6 (Joined ACC withdrawal + transient burn):** `ACC.withdraw_shielded_to_contract` joined via `Transaction.addIntent` with `XrplBridge.burn_to_xrpl` settles `SucceedEntirely` on localnet/preprod with a zero-DUST user via sponsor, preserving surviving change coin.

### Normative Must-Reject Vectors (`R1–R10`)
- **R1 (Partial Payment inflation):** XRPL `Payment` with `tfPartialPayment`, `Amount = 1000`, `meta.delivered_amount = 10` → minting `1000` MUST fail; only `10` is admissible.
- **R2 (Unvalidated XRPL ledger):** Deposit with `validated: false` or `TransactionResult != "tesSUCCESS"` → MUST reject.
- **R3 (Duplicate deposit replay):** Submitting an already-consumed domain-separated deposit nullifier `persistentHash("mip-xxxx:xrpl:dep[v1]", xrpl_network_id, xrpl_tx_hash)` → Bridge circuit MUST abort.
- **R4 (Spoofed `MIP-0018` provenance / missing allowlist / wrong decimals):** Event whose `xrpl_vault` or `xrpl_issuer` hashes to a different `domainSep`, omitted/untrusted `trustedBridgeContracts`, malformed payload, or `decimals != 6` for native XRP → Consumer MUST fail closed.
- **R5 (Cross-network replay):** Deposit attested for `xrpl:1` (Testnet) submitted to a `midnight:mainnet` bridge expecting `xrpl:0` → MUST reject.
- **R6 (Clawback-enabled asset under default policy):** IOU with `lsfAllowTrustLineClawback` or MPT with `tfMPTCanClawback` submitted to a default bridge → MUST reject.
- **R7 (Illegal IOU currency codes):** `asset_kind = 0x02` with `"XRP"`, invalid 3-char characters (e.g. `"a.b"`), `0x00`-prefixed 40-hex, or `0x03`-prefixed AMM LP token code → MUST reject.
- **R8 (Xaman link forgery / replay):** Read-only xApp JWT (`accountaccess !== "FULL"`), invalid/mismatched XRPL cryptographic signature, unbound `xrpl_account_id`, non-finite/future timestamp, empty/mismatched session, or replayed nonce → MUST reject.
- **R9 (Single-signer mint / cap violation):** Single committee member attempting to mint without M-of-N distinct threshold signatures or exceeding per-asset `maxMintPerTx` → Bridge circuit MUST abort.
- **R10 (Zero recipient / unsupported mode / unsafe burn destination):** Zero 32-byte recipient, unsupported `"unshielded"` deposit mode, zero or vault XRPL burn destination, or `hasDestTag == 0` with `destTag != 0` → MUST reject.

### End-to-End Regression & Failure-Mode Tests
- XRPL Testnet (`xrpl:1`) ↔ Midnight Preprod (`midnight:preprod`) full round-trip for XRP, IOU, and MPT.
- Simulated `tecNO_LINE` withdrawal failure transitioning to `RETRYABLE_CLAIM`, followed by `TrustSet` and successful retry settlement.
- Negative DUST sponsor test confirming sponsor refusal/TTL expiry leaves ACC balances and nonces consistent without stranding shielded change coins.

## References

- [MIP-0001: Midnight Improvement Proposal Process](./mip-0001-mip-process.md)
- [MIP-0002: Public Contract Log Emission for Compact Smart Contracts](./mip-0002-public-contract-log-emission.md)
- [MIP-0008: CAIP-2 Network Identifiers for Midnight](./mip-0008-caip-2-network-identifiers.md)
- [MIP-0011: Native Shielded Token Standard](./mip-0011-native-shielded-token.md)
- [MIP-0012: Contract Custody of Midnight-Native Assets](./mip-0012-native-asset-custody.md)
- [MIP-0013: Multi-key Account Authorisation](./mip-0013-account-authorisation.md)
- [MIP-0014: Native Unshielded Token Standard](./mip-0014-native-unshielded-token.md)
- [MIP-0018: On-Chain Token Metadata Emission](./mip-0018-on-chain-token-metadata.md)
- [MIP-0021: Domain-Separation Convention](./mip-0021-domain-separation.md)
- [MIP-0022: Recovery Paths for Custody Accounts](./mip-0022-account-recovery.md)
- [MIP-0023: Committee Bridge Consensus Integration](./mip-0023-committee-bridge-consensus.md)
- [MIP-0030: ECDSA Authorisation for Custody Accounts](./mip-0030-ecdsa-account-authorisation.md)
- [MIP-0033: Scoped Grants and dApp Connection for Custody Accounts](./mip-0033-scoped-grants.md)
- [MIP-0036: Post-Quantum Note Encryption for Zswap](./mip-0036-post-quantum-note-encryption-zswap.md)
- LFDT-Nightstream (Post-Quantum Lattice Proving System & Starstream): https://github.com/LFDT-Nightstream
- Midnight Passport Architecture & C25 Cross-Chain Interface: https://github.com/midnightntwrk/passport/blob/main/docs/plans/components/C25-cross-chain-integration-interface.md
- Midnight Passport SDK Architecture: https://github.com/midnightntwrk/midnight-passport-sdk/blob/main/docs/architecture.md
- ChainAgnostic XRPL CAIP-2 / CAIP-10 / CAIP-19 Specifications: https://namespaces.chainagnostic.org/xrpl/README
- XRPL Protocol Documentation (Tokens, MPTs, Multi-Signing, DIDs, Credentials): https://xrpl.org/docs/concepts
- Xaman Developer Documentation (Payloads, `SignIn`, xApps): https://docs.xaman.dev/

## Acknowledgements

Drafted with assistance from [MidSkills](https://midskills.sevryn.xyz/) using the `midnight-mip-planning` skill.

## Copyright Waiver

All contributions (code and text) submitted in this MIP must be licensed under the Apache License, Version 2.0.
Submission requires agreement to the Midnight Foundation Contributor License Agreement (https://github.com/midnightntwrk/midnight-improvement-proposals/blob/main/CONTRIBUTING.md), which includes the assignment of copyright for your contributions to the Foundation.
