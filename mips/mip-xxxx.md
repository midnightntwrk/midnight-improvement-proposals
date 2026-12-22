---
MIP: "0042"
Title: Adding and Switching Midnight Wallet Networks
Authors:
  - Philip DiSarro (colll78)
Status: Proposed
Category: Standards
Created: 2026-12-08
Requires: none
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

A dApp that uses a Midnight layer 2 (L2) network can offer the user two actions. **Add** saves the network's settings in the wallet. **Connect** selects a saved network and gives the dApp a connection to it. Adding a network leaves the user's current session in place. Switching ends connections to the previous network.

Fenrir motivated this flow in the MDWA wallet. This proposal makes it available to any Midnight-compatible L2 that provides an indexer and a supported transaction endpoint. It also handles a common ambiguity. Two networks can use the same address prefix and the same transaction relay. The wallet returns a profile identifier when it adds a network, so the dApp can connect to the exact configuration the user approved.

## Motivation

Today an L2 operator can publish three URLs and still leave users to work out which one belongs in each wallet field. A dApp already knows the settings. It should be able to present them to the wallet in one request, while the user chooses whether to save them and when to switch.

EIP-3085 and EIP-3326 provide the precedent for those two decisions in Ethereum wallets. Midnight needs a different network definition. Its indexer exposes separate query and subscription endpoints, transactions may go to a node or an HTTP relay, and some L2s operate without DUST. Its address network ID can also be shared. Two independent chains can both issue addresses tagged `undeployed`. [EIP-3085](https://eips.ethereum.org/EIPS/eip-3085) · [EIP-3326](https://eips.ethereum.org/EIPS/eip-3326)

## Specification

The capitalized terms MUST, MUST NOT, SHOULD and MAY carry their BCP 14 meanings. This specification extends Midnight DApp Connector API 4.1.0 for wallets with a selected network.

### Connector surface and discovery

A *profile* is a saved network configuration and its wallet-local state. The connector accepts three ways to identify the intended network.

| Value | What it identifies | When to use it |
| --- | --- | --- |
| `networkId` | The network segment used by the Midnight address codec | Request a network by its address ID. Several profiles may match. |
| `endpoint` | A node or HTTP submission URL | Narrow an ID lookup when the dApp knows the submission service. Several profiles may still match. |
| `profileId` | One saved profile in this wallet, for this requesting origin | Select the exact profile returned by `addNetwork`. |

The extension lives on the wallet's frozen initial API under `window.midnight`. A wallet implementing this specification MUST expose the numeric property `networkManagementVersion: 1` and all three methods below. A wallet with partial support MUST omit the marker or report a different version that it implements.

```ts
type NetworkDefinition = {
  name: string
  networkId: string
  indexerHttp: string
  indexerWs: string
  dust?: boolean
} & (
  | { node: string; submitUrl?: never }
  | { submitUrl: string; node?: never }
)

type NetworkSelector =
  | { profileId: string; endpoint?: never }
  | { endpoint: string; profileId?: never }
  | { endpoint?: never; profileId?: never }

interface NetworkManagement {
  readonly networkManagementVersion: 1
  addNetwork(definition: NetworkDefinition): Promise<{
    status: 'added' | 'exists'
    profileId: string
  }>
  connect(networkId?: string | null, options?: NetworkSelector): Promise<ConnectedAPI>
  onNetworkChange(listener: () => void): () => void
}
```

During discovery, a dApp MUST first check the wallet's `apiVersion` against the base connector versions it supports. Among compatible wallets, the numeric marker `1` advertises this entire extension, including exact profile selection and zero-argument `connect()`. A dApp MUST check the marker before relying on those features. Older wallets can expose methods with the same names. The wallet continues to report its actual connector package version in `apiVersion`. Incompatible changes to this extension require a superseding MIP and a new marker value. [Connector 4.1.0 discovery rules](https://github.com/midnightntwrk/midnight-dapp-connector-api/blob/v4.1.0/SPECIFICATION.md#L63-L73)

### Adding a network

Validate the definition before saving or probing a network. Invalid input MUST reject with `InvalidRequest`. Only the fields below are permitted.

| Field | Validation and meaning |
| --- | --- |
| `name` | String of 1–32 UTF-16 code units after trimming surrounding whitespace. Used for display. |
| `networkId` | `mainnet` or a valid network segment under the Midnight Bech32m address codec. Compare case-sensitively. |
| `indexerHttp`, `indexerWs` | Absolute URLs for the Midnight indexer's GraphQL query and subscription services, respectively. |
| Exactly one of `node`, `submitUrl` | A Midnight node WebSocket RPC URL or a URL implementing the HTTP submission contract below. |
| `dust` | Optional boolean, default `true`. Set to `false` for a network whose transactions pay no DUST fee. Either submission transport can be used with either setting. |

Use HTTPS for HTTP endpoints and WSS for WebSocket endpoints. Wallets MAY allow HTTP and WS on loopback hosts for explicitly enabled local development. They MUST reject embedded URL credentials and fragments and apply their destination policy before contacting a URL or following a redirect.

1. **Look up the profile.** Match on `networkId`, both indexer URLs, the submission transport and its URL. Compare parsed URLs by scheme, hostname, effective port and case-sensitive path, ignoring one trailing slash and the query. Operators serving different chains MUST distinguish them by host or path. Once the caller may use the method, a match MUST resolve with `{ status: 'exists', profileId }` for that saved profile without another add confirmation. Keep its stored name, DUST setting and URLs, including query parameters.
2. **Check the chain.** For a new profile, query the HTTP indexer with `{ block(offset: { height: 0 }) { hash } }`. Require a hash of 64 hexadecimal digits. Reject with `InvalidRequest` if the indexer is unreachable, the hash is missing or malformed, or it differs from an independently trusted hash for this chain instance. Compare hashes case-insensitively.
3. **Ask the user.** In wallet-controlled UI, show the requesting origin, display name, network ID, both indexers, submission transport and destination, effective DUST setting and first-block hash. The wallet MAY disambiguate duplicate display names. Approval applies only to the settings and hash shown. If either changes before saving, discard the approval. Declining or closing the prompt MUST reject with `Rejected`.
4. **Save once.** Persist the approved definition and hash atomically. Only the request that creates the profile returns `added`. A concurrent, authorized request that finds the same profile already saved returns `exists`. Both results MUST include a `profileId` for that caller and profile. A failed add MUST leave no partial profile. Adding or finding a profile MUST preserve the selection, connections and site grants.

A `profileId` is a nonempty opaque string scoped to the originating wallet, requesting origin and profile. The wallet MUST issue unrelated IDs to different origins for the same profile. Issuing an ID grants no connection or signing permission. It MUST remain usable across the add and connect calls and across selection changes in that document. Wallets MAY expire it when the document closes. Removing the profile or changing its network settings MUST invalidate its issued IDs. A wallet MUST NOT reassign an invalidated ID to another profile. A dApp can obtain a fresh ID by repeating `addNetwork`.

When starting a session on a saved profile or editing its endpoints, the wallet MUST recheck the first-block hash before using the profile. If it has changed, block use of the saved state. The wallet MAY offer to onboard the new chain instance separately.

### Selecting a network

The wallet MUST resolve the target using the following rules. When supplied, options MUST be an object. Reject malformed selectors, unknown selector fields and requests specifying both selectors with `InvalidRequest`. An endpoint hint used for lookup MUST be an absolute URL.

| Call | Target |
| --- | --- |
| `connect()`, `connect(null)`, or `connect(undefined)` | The currently selected profile. An endpoint hint alone is ignored, as in MDWA. Supplying a `profileId` without a network ID is invalid. |
| `connect(id, { profileId })` | Only the saved profile identified for this origin. A stale, unknown or foreign ID, or a profile whose `networkId` differs from `id`, MUST produce `InvalidRequest`. The wallet MUST NOT fall back to an endpoint, a prior grant or the current selection. |
| `connect(id, { endpoint })` | Profiles with that address network ID and submission URL. Use the URL comparison rule for adding a network. |
| `connect(id)` or `connect(id, {})` | All profiles with that address network ID. |

For an ID or endpoint lookup, reject zero matches with `InvalidRequest`. Prefer the current profile if it matches. Otherwise choose the only match, or the only match previously approved for this origin. If several candidates remain, ask the user to choose. Show their names and submission endpoints, plus their indexers or saved hashes where needed to distinguish them.

Once a target is resolved, the wallet MUST apply the following consent and session rules to every form of `connect`.

1. Confirm that the target has a usable wallet. Serialize competing switches. Refuse an unsafe switch while a signing or unlock prompt is open or the wallet is building, proving or submitting a transaction. These failures reject with `InternalError` and preserve the current selection.
2. Obtain the requesting origin's connection grant on the target profile. A first-time approval MUST name the origin and target and disclose any switch. An existing grant for that target MAY allow a silent reconnect or switch. User rejection MUST return `Rejected` and preserve the current selection and connections.
3. Recheck that the resolved target still exists and matches the selector before committing. Switch and bind the new `ConnectedAPI` atomically. After an actual change, old handles MUST report `disconnected` from `getConnectionStatus()` and reject other calls with `Disconnected`, even if the user later switches back. Connecting on the current profile emits no change event.

The connected handle reports the profile's `networkId`, `indexerUri`, `indexerWsUri` and public submission endpoint (`substrateNodeUri`) through `getConfiguration()`. Wallet-managed credentials MUST stay private. On a DUST-free profile the wallet MUST omit DUST fees, report zero balance and cap from `getDustBalance()`, and return the wallet-derived address from `getDustAddress()`.

### HTTP transaction submission

For a `submitUrl` profile, the wallet MUST POST the finalized transaction bytes with `Content-Type: application/octet-stream`. The relay MUST use the following response contract. The outcome determines both how `submitTransaction()` settles and whether the wallet keeps inputs reserved.

| Relay response | Meaning | Wallet action |
| --- | --- | --- |
| HTTP 200 with positive integer `height` and integer `status` of `0` or `1` | Included. `0` means fully applied. `1` means the guaranteed segment applied. | Resolve. Use the profile's indexer to reconcile the effects of each segment. |
| HTTP 200 with `worker_rejected: true`, or with positive integer `height` and another integer `status` | Definitively rejected before inclusion, or included with no inputs spent and no outputs created. | Reject. Release reservations attributable solely to this submission. |
| HTTP 400, 413, 415 or 429, or HTTP 503 with JSON `error` equal to `"busy"` or `"submission_disabled"` | The relay guarantees it did not accept the transaction. | Reject and release those reservations. |
| Timeout, lost response, HTTP 502/504, or any unrecognized response | Outcome unknown. The transaction may already have reached the chain. | Reject with a reason indicating uncertainty. Keep inputs reserved until indexer reconciliation or transaction expiry. Do not retry automatically while inclusion is uncertain. |

For HTTP 200, the body MUST be a JSON object. If present, `worker_rejected` MUST be a boolean. A value of the wrong type makes the outcome unknown. A boolean `worker_rejected: true` denotes a pre-block refusal and suffices on its own. Otherwise, `status_name` of `"panicked"` or `"outcome_unknown"` takes precedence over numeric status. Treat it as unknown, as well as a missing or malformed required numeric field. A relay MUST use a status outside `0` and `1` at positive height only when it can guarantee that no effects applied. A transaction hash may help look up a transaction but cannot establish inclusion by itself. [MDWA transport reference](https://github.com/Midgard-Labs-Inc/mdwa/blob/df4fa34f1a766e978c739d159afd53ffb29edbf8/docs/technical.md#http-submission)

### Observing a change

`onNetworkChange(listener)` returns an unsubscribe function. A non-function MUST raise `InvalidRequest`. On a selection change, capture the live documents that held a connection to the departed profile and whose origins were still approved there. Invalidate their handles, then notify each registered listener in those documents once, with no arguments. Other documents receive no notification. Unsubscribing stops subsequent notifications. To follow the user's selection, the page calls `connect()` and obtains consent on the new profile when required.

### dApp example

The example uses an illustrative L2 whose endpoints are public and contain no query parameters. The sample dApp supports base version 4.1.0. It applies that same version filter before presenting wallets for selection. A dApp supporting several base versions can use a tested semver range.

```ts
type SelectedWallet = InitialAPI & Partial<NetworkManagement>

const l2 = {
  name: 'Example Midnight L2',
  networkId: 'undeployed',
  indexerHttp: 'https://indexer.l2.example/graphql',
  indexerWs: 'wss://indexer.l2.example/graphql/ws',
  submitUrl: 'https://relay.l2.example/transactions',
  dust: false,
}

async function addAndConnect(
  wallet: SelectedWallet,
  askUserToConfigure: (settings: NetworkDefinition) => Promise<void>,
): Promise<ConnectedAPI> {
  if (wallet.apiVersion !== '4.1.0') throw new Error('Unsupported connector version')

  if (wallet.networkManagementVersion === 1) {
    if (typeof wallet.addNetwork !== 'function') throw new Error('Incomplete wallet API')
    const { profileId } = await wallet.addNetwork(l2)
    if (typeof profileId !== 'string' || !profileId) throw new Error('Missing profile ID')
    return wallet.connect(l2.networkId, { profileId })
  }

  // Let the user add and select the L2 in the wallet, then continue.
  await askUserToConfigure(l2)
  const api = await wallet.connect(l2.networkId)
  const config = await api.getConfiguration()
  if (config.networkId !== l2.networkId ||
      config.indexerUri !== l2.indexerHttp || config.indexerWsUri !== l2.indexerWs ||
      config.substrateNodeUri !== l2.submitUrl) {
    throw new Error('The connected wallet settings do not match this L2')
  }
  return api
}
```

The strict URL comparisons in the manual fallback are sufficient for these example endpoints. A wallet that reports an equivalent URL with different spelling can cause the example to stop safely. It stops before any network-bound operation on a mismatch. It cannot prove which chain the operator serves. Connector failures carry `type: 'DAppConnectorAPIError'`, a `code` and a human-readable `reason`. A dApp must let users decline either operation. It should use error codes for control flow and avoid inferring a missing network from `InvalidRequest` alone.

## Rationale

Adding a profile and selecting it have different effects. A user can save Fenrir without interrupting work on another network. Reusing `connect` lets a wallet show the switch and the site's access request in one approval.

A submission URL is a useful hint when a dApp only knows a relay. It cannot distinguish profiles served by the same relay. Returning `profileId` from both add outcomes lets a dApp select the reviewed profile without repeating its endpoints or depending on which network happens to be active. Scoping the ID to the origin keeps sites from using it as a shared identifier.

The draft CAIP-2 proposal addresses identifiers exchanged between ecosystems. This extension retains the address network ID used by the existing connector. Wallets can map external identifiers to profiles without requiring every L2 to register before a user can add it. [MIP-0008](./mip-0008-caip-2-network-identifiers.md)

## Path to Active

### Acceptance Criteria

Publish the connector types. Have MDWA and one independently implemented wallet pass the conformance cases below. Demonstrate one dApp adding an L2, connecting to the intended profile, submitting a transaction there and recovering from a user-initiated switch through both wallets. Publish the wallet and connector versions and the results.

### Implementation Plan

1. Specify the extension in the connector API and publish compatible type declarations.
2. Implement the version marker and exact selection in MDWA. Exercise the same cases against a second wallet.
3. Run the dApp flow on Fenrir and a separately configured Midnight-compatible network. Publish the endpoint or local fixture configuration needed to repeat each run.

## Backwards Compatibility Assessment

Existing calls to `connect(networkId)` remain valid. With a compatible base connector and no recognized extension marker, a dApp can show the settings for manual addition and selection and verify the returned configuration as in the example. A wallet advertising only MDWA's earlier `addNetwork` and `onNetworkChange` methods falls into this category. Calling an older wallet with an extra selector can silently lose the intended target.

Some legacy dApps pass `substrateNodeUri` directly to a Substrate RPC client. On a `submitUrl` profile the field contains an HTTP transaction relay. A dApp using the wallet to submit a finalized transaction should call `ConnectedAPI.submitTransaction(tx)`. A dApp that specifically needs node RPC must obtain a supported node endpoint or tell the user that this profile cannot serve the operation. Sending RPC requests to a transaction relay will fail.

This change can ship in wallets and connector packages without a consensus upgrade.

## Security Considerations

- **Consent.** Derive the origin from the browser or connector transport. Show the destinations in wallet-controlled UI and treat site-supplied labels as untrusted text. Scope approvals and synchronized wallet state to the profile. A connection grant on one L2 gives the site no rights on another.
- **Chain identity.** Pinning the indexer's first-block hash detects a later change to the reported chain. A malicious indexer can report a known hash. Wallets SHOULD cross-check independently trusted chain information where available and label unverified profiles. The hash alone cannot authenticate a separate relay or establish settlement on a parent chain.
- **Privacy.** Probing an indexer reveals the user's IP address. Wallets SHOULD require a user gesture or permission before probing a new destination, restrict local-network access and rate-limit proposals. Omit wallet addresses, viewing keys, cookies and site credentials from probe requests. Redact credentials in URL queries from logs. Wallets MAY gate access before lookup because an `exists` result discloses the presence of a profile.
- **Pending transactions.** Keep queued work, approvals and reservations bound to the originating profile. A later refusal of a duplicate submission cannot resolve an earlier submission with an unknown outcome. Reconcile against the originating indexer or establish transaction expiry before releasing those inputs.

## Implementation

MDWA provides the starting implementation used for Fenrir. It already supports add, selection by network ID and endpoint, change notifications, both transports and DUST-free networks. Its documented add result contains only `status`. The version marker and origin-scoped `profileId` in this MIP are proposed additions. The HTTP rules also make the treatment of malformed numeric fields explicit. [MDWA connector](https://github.com/Midgard-Labs-Inc/mdwa/blob/df4fa34f1a766e978c739d159afd53ffb29edbf8/docs/dapp-connector.md#beyond-the-standard-api) · [MDWA network configuration](https://github.com/Midgard-Labs-Inc/mdwa/blob/df4fa34f1a766e978c739d159afd53ffb29edbf8/docs/technical.md#your-own-networks)

## Testing

### Profile selection

Give A and B the same `networkId` (`undeployed`) and `submitUrl` (`https://relay.example/tx`). A uses `https://a.example/graphql` and `wss://a.example/ws`. B uses host `b.example` at the same paths. Their indexers report distinct valid first-block hashes. Begin each independent case with A selected.

| Action | Expected result |
| --- | --- |
| Add B, then connect with the returned `profileId` | Add returns `added` and leaves A selected. After approval, connect selects B. Configuration reports both B indexers and the shared relay. Old A handles report disconnected. |
| With B already saved, add B again using a different display label | Add returns `exists`. Its ID still selects B. The saved label is unchanged. |
| Select by the shared ID and relay hint alone | A remains selected. With a third profile selected and no grants for A or B, the wallet asks the user to choose and shows both indexers. |
| Remove B before connecting, use its ID from another origin, or supply it with a different network ID | Each connect rejects with `InvalidRequest`. A remains selected. |
| Decline adding B, then make two concurrent approved adds of B | Declining saves nothing. The concurrent calls create one profile, return one `added` and one `exists`, and both IDs select B. |
| Supply both transports, an unknown field, a malformed URL or an unreadable first block | Add rejects with `InvalidRequest` and saves nothing. |
| Decline a switch to B, or request it during a signing approval | The first rejects with `Rejected` and the second with `InternalError`. A and its active connection survive. |
| Switch in wallet UI with a connected and a never-connected document open | Only the eligible document's listener fires, once with no arguments. Its old handle remains disconnected after switching back. Unsubscribing suppresses subsequent notifications. |
| Call `connect()` after a change with no grant on the new profile | The wallet asks for consent on the currently selected profile. No additional switch occurs. |
| Reopen B after its indexer reports a different first-block hash | The wallet blocks use of B's saved state. |
| Advertise base 4.1.0 and no marker, then return A in the manual B flow | The example uses only `connect(id)` and stops on the indexer mismatch. An unsupported base version is excluded even if marker `1` is present. |

### Transaction submission

Exercise node and HTTP submission with DUST on and off. Check the reported endpoint in all four cases. Check for zero DUST fees on both DUST-free profiles. For HTTP, use these concrete relay responses and inspect the promise and reserved-input state.

| HTTP status | Body or condition | Expected outcome |
| --- | --- | --- |
| 200 | `{"status":0,"height":42}` | Included. Resolve and reconcile with the indexer. |
| 200 | `{"status":1,"height":42}` | Guaranteed segment applied. Resolve and reconcile each segment. |
| 200 | `{"worker_rejected":true}` | Definitively rejected. Reject and release this submission's reservations. |
| 200 | `{"status":2,"height":42,"worker_rejected":false}` | Failed in block with no effects. Reject and release this submission's reservations. |
| 503 | `{"error":"busy"}` | Relay accepted nothing. Reject and release this submission's reservations. |
| 200 | `{"status":0,"height":42,"status_name":"outcome_unknown"}` | Unknown despite the numeric status. Reject and retain reservations. |
| 200 | `{"height":42}` | Missing status. Reject and retain reservations. |
| 504 | Empty body | Unknown. Reject and retain reservations, as for a lost reply. |

## References

- [Midnight DApp Connector API 4.1.0](https://github.com/midnightntwrk/midnight-dapp-connector-api/blob/v4.1.0/SPECIFICATION.md)
- [EIP-3085, adding an Ethereum chain](https://eips.ethereum.org/EIPS/eip-3085)
- [EIP-3326, switching the active Ethereum chain](https://eips.ethereum.org/EIPS/eip-3326)
- [RFC 2119](https://www.rfc-editor.org/rfc/rfc2119) and [RFC 8174](https://www.rfc-editor.org/rfc/rfc8174) define BCP 14 terminology.

## Acknowledgements

The MDWA and Fenrir contributors provided the motivating implementation and use case. The authors of EIP-3085 and EIP-3326 established the add and switch interactions adapted here for Midnight.

## Copyright Waiver

This proposal is licensed under the Apache License, Version 2.0. Upstream submission requires agreement to the Midnight Foundation Contributor License Agreement, including its copyright assignment provision.
