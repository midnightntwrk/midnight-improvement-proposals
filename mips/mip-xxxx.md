---
MIP: X
Title: Adding and Switching Midnight Wallet Networks
Authors:
  - Philip DiSarro (colll78)
Status: Draft
Category: Standards
Created: 2026-12-08
Requires: none
Replaces: none
MPS: none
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

A Midnight dApp can ask a wallet to add an L2 by calling `addNetwork(definition)` on the wallet's initial connector object. The user reviews the network's indexer, transaction endpoint, DUST setting and first-block hash. Approval saves the definition. The dApp can then call `connect(networkId, { endpoint })` to select that network and obtain a connection bound to it. Either operation can be used independently.

Fenrir motivated these operations in MDWA. This proposal standardizes the same calls for any Midnight-compatible network that exposes the services described below. A wallet or dApp can implement them without a list of L2 operators.

## Motivation

A dApp may know exactly where to submit a transaction while the user's wallet has never heard of that L2. Asking the user to copy an indexer HTTP URL, a WebSocket URL and a submission URL by hand is error-prone. Asking for a network by name alone also leaves a real ambiguity. Two independent chains can both issue addresses tagged `undeployed`.

Ethereum wallets address the onboarding problem with EIP-3085 and the selection problem with EIP-3326. Midnight wallets face the same two user decisions. They also need separate indexer and submission services, and some L2s accept finalized transactions over HTTP and operate without DUST. Those differences determine what a Midnight dApp needs to supply. [EIP-3085](https://eips.ethereum.org/EIPS/eip-3085) · [EIP-3326](https://eips.ethereum.org/EIPS/eip-3326)

## Specification

The capitalized terms MUST, MUST NOT, SHOULD and MAY carry their BCP 14 meanings. This specification extends the Midnight DApp Connector API 4.1.0. It applies to wallets with a selected network. Incompatible changes to these signatures or their observable behavior require a superseding MIP.

### Connector surface

The following methods belong to the wallet the user selected from `window.midnight`. All three are available before connection. A conforming implementation MUST expose all three. `ConnectedAPI` is the existing connector type.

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

interface NetworkManagement {
  addNetwork(definition: NetworkDefinition): Promise<{ status: 'added' | 'exists' }>
  connect(networkId?: string | null, options?: { endpoint?: string }): Promise<ConnectedAPI>
  onNetworkChange(listener: () => void): () => void
}
```

### Adding a network

1. **Validate the definition.** The wallet MUST reject unknown fields, missing required fields, incorrect types and definitions with both or neither submission fields. After trimming surrounding whitespace, the display name MUST contain 1–32 UTF-16 code units. The `networkId` MUST be `mainnet` or a network segment accepted by the Midnight Bech32m address codec. Compare IDs case-sensitively. The wallet MUST accept custom IDs valid under that rule subject to its supported network capabilities. The optional `dust` field defaults to `true`.
2. **Validate the endpoints.** Each URL MUST be absolute. `indexerHttp` identifies a Midnight GraphQL query service. `indexerWs` identifies its GraphQL subscription service. `node` identifies a Midnight node WebSocket RPC service. `submitUrl` identifies an HTTP service accepting finalized Midnight transaction bytes by POST with media type `application/octet-stream`. HTTP services MUST use HTTPS and WebSocket services MUST use WSS. Wallets MAY allow HTTP and WS for explicitly enabled local development on loopback hosts. Wallets MUST reject embedded URL credentials and fragments and apply destination policy before making a request, including on redirects.
3. **Check for an existing profile.** A *profile* is one saved configuration and its wallet-local state. Its lookup key consists of the address network ID, both indexer endpoints, the submission transport and its endpoint. Compare parsed URLs by scheme, hostname, effective port and case-sensitive path, disregarding a trailing slash and the query. For a match the wallet MUST resolve with `{ status: 'exists' }` without prompting, editing the profile or applying supplied query parameters. The stored name and DUST setting prevail. Applications MUST use distinct hosts or paths when URLs route to different chains.
4. **Read the first block.** For a new profile the wallet MUST obtain the height-zero block hash from the proposed indexer HTTP endpoint. The Midnight GraphQL query is `{ block(offset: { height: 0 }) { hash } }`. Require 64 hexadecimal digits and compare hashes case-insensitively. An unavailable indexer, missing block or malformed hash MUST produce `InvalidRequest`. A wallet with an independently trusted hash for this chain instance MUST reject a mismatch.
5. **Ask the user.** The wallet MUST display the requesting origin, proposed name, address network ID, indexer URLs, submission transport and destination, effective DUST setting, and observed first-block hash in wallet-controlled UI. If the name is already in use the wallet MAY suggest a distinct display label. Approval MUST bind to the reviewed values and hash. If those values change before the write, the wallet MUST discard the approval. Declining or closing the prompt MUST reject with `Rejected`.
6. **Save atomically.** On approval, persist the profile and hash together, then resolve with `{ status: 'added' }`. Concurrent identical adds MUST create at most one profile. Adding or finding a profile MUST leave the selected network, live connections and site permissions unchanged. Failure MUST leave no partial profile.

On subsequent session starts and endpoint edits the wallet MUST recheck the saved first-block hash before using the profile. A changed hash MUST block use of the profile and its existing state. A wallet MAY offer to onboard the new chain instance separately.

### Selecting a network with `connect`

A successful call returns a `ConnectedAPI` bound to one profile. An absent, `undefined` or `null` ID requests the currently selected profile and MUST NOT trigger a switch. If supplied, `options` MUST be an object. Ignore `endpoint` when the ID is absent.

For a named target, the wallet MUST take the following steps in order.

1. Filter saved profiles by exact `networkId`. If an `endpoint` is supplied it MUST be an absolute submission endpoint URL. Filter by the comparison rule above against the stored `node` or `submitUrl`. Zero candidates MUST produce `InvalidRequest` without adding a network.
2. Prefer the selected profile if it matches. Otherwise choose the sole candidate, or the sole candidate with a prior connection grant for this origin. If the preceding rules yield no unique choice, the wallet MUST ask the user to choose, showing names and submission endpoints. Where those coincide, it MUST also distinguish the profiles by their indexers or saved hashes.
3. Verify that the target can serve the connection. A switch MUST be serialized with other switches. While there is a pending transaction, signing approval, unlock prompt or other network-bound operation that makes switching unsafe, the wallet MUST refuse the switch with `InternalError`. A target without a usable wallet MUST also produce `InternalError`. Neither failure changes the selected profile.
4. Obtain connection approval for the requesting origin on that specific profile. For a new grant, the wallet MUST identify the origin and target and disclose any switch from the current profile. A previously approved origin MAY reconnect and switch without a new prompt. A user rejection MUST leave the previous selection and connection intact.
5. Commit the selection and connection together. On an actual change, invalidate every document's connections to the departed profile before any further network-bound calls can run through them. Their `getConnectionStatus()` MUST report disconnected and other calls MUST fail with `Disconnected`, even if the user later returns to that profile. A call that selects the current profile emits no change event.

On the new connection, `getConnectionStatus()` reports connected with the address network ID. `getConfiguration()` MUST report the profile's `networkId`, the public indexer endpoints as `indexerUri` and `indexerWsUri`, and the node or HTTP submit endpoint as `substrateNodeUri`. Implementations MUST keep wallet-managed credentials private. On a `dust: false` profile, fee-paying operations MUST omit DUST fees and `getDustBalance()` MUST report zero balance and cap. The connector MUST still return the wallet-derived DUST address from `getDustAddress()`. Submission transport and DUST support are independent.

### Observing a change

`onNetworkChange(listener)` registers a callback on the initial wallet object and returns an unsubscribe function. A non-function MUST raise `InvalidRequest`. After an actual selection change, whether initiated by a site or in the wallet UI, the wallet MUST notify each registered listener once in each live document that held a connection to the departed profile and whose origin was still authorized there. Determine eligibility immediately before invalidating the connections. Pass no arguments. After unsubscription the listener MUST receive no further notifications. Other documents MUST receive none. A dApp may call `connect()` again to follow the user's selection under the target profile's permissions.

### Errors and dApp example

Method failures use the connector's `DAppConnectorAPIError` with a `code` and human-readable `reason`. The codes above distinguish declined consent, invalid input or an unknown target, a stale connection and a wallet that cannot switch safely. A caller MUST NOT rely on vendor-specific error text. In particular, `InvalidRequest` alone does not establish that a network is missing.

This example runs when the user chooses **Add and connect**. The reserved example domains stand in for an L2 operator's published endpoints. The address network ID comes from the L2's address codec. Both `added` and `exists` permit the same next step.

```ts
async function addAndConnect(wallet: NetworkManagement) {
  const network = {
    name: 'Example Midnight L2',
    networkId: 'undeployed',
    indexerHttp: 'https://indexer.l2.example/graphql',
    indexerWs: 'wss://indexer.l2.example/graphql/ws',
    submitUrl: 'https://sequencer.l2.example/transactions',
    dust: false,
  }
  await wallet.addNetwork(network)
  return wallet.connect(network.networkId, { endpoint: network.submitUrl })
}
```

## Rationale

Keeping registration separate from selection lets a user save Fenrir and finish a transaction on the current network. Reusing Midnight's existing `connect` method combines selection and site authorization in one decision and gives the dApp a usable connection on success. The endpoint hint resolves a common case where a wallet has two profiles with the same address prefix. The first-block pin detects a subsequent chain reset even if all the URLs stay the same.

The draft CAIP-2 proposal addresses identifiers exchanged between ecosystems. Here, `networkId` retains the bare value already used by the connector and address codec. A wallet may map an externally registered identifier to the corresponding profile. Adding an L2 requires neither a CAIP registry entry nor an assigned numeric chain ID. [MIP-0008](./mip-0008-caip-2-network-identifiers.md)

## Path to Active

### Acceptance Criteria

Publish the connector types and pass the cases below in MDWA and one independently implemented wallet. Demonstrate that one dApp can add and select the same Midnight-compatible L2 through both wallets, submit a transaction on the selected profile, and recover from a user-initiated switch. Publish the connector and wallet versions with the results.

### Implementation Plan

1. Add the interfaces and behavior to the connector specification and publish compatible type declarations.
2. Exercise MDWA against the conformance cases. Implement the same surface in a second wallet and resolve differences against this specification.
3. Run the dApp flow on Fenrir and a separately configured Midnight-compatible network. Record the public endpoints or local fixture configuration needed to reproduce each run.

## Backwards Compatibility Assessment

Existing dApps can continue to call `connect(networkId)`. A wallet implementing this extension may now offer to switch when the requested network differs from the current one. A dApp can detect registration and change notifications with `typeof wallet.addNetwork === 'function'` and `typeof wallet.onNetworkChange === 'function'`. The existing `connect` method alone does not advertise the extension. With older wallets the dApp can present the settings for manual addition and selection, call `connect(networkId)`, and check the returned configuration before use. For shared IDs, callers SHOULD verify the expected submission endpoint even after a successful connection to a legacy wallet that might ignore the option.

This proposal changes wallet and connector behavior only. Deployment requires no consensus upgrade. MDWA's documented method names, fields, return values and error codes provide the compatibility baseline. The validation, approval binding and state isolation requirements above are conformance criteria for each implementation.

## Security Considerations

- **Origin and consent.** Derive the origin from the browser or connector transport. Display endpoint hosts and paths in trusted UI. Treat the dApp's display name as untrusted text. A grant belongs to the pair of origin and profile. Two profiles sharing an ID MUST have separate approvals and synchronization state.
- **Limits of a hash pin.** A malicious indexer can report a real chain's first-block hash. Pinning detects a later change to the reported hash. It cannot authenticate the first response, a separate submit service, an L2 operator or settlement on a parent chain. Wallets SHOULD cross-check services against independent chain information when available and identify an unverified profile as such in the approval UI.
- **Privacy during discovery.** Even a failed add can disclose the user's IP address to an indexer. Wallets SHOULD require a user gesture or permission before probing a new destination, restrict local-network access and rate-limit proposals. Lookup and probe requests MUST omit wallet addresses, viewing keys, cookies and other site credentials. Query strings may contain credentials and SHOULD be redacted from logs. The `exists` result can disclose that a particular profile was configured. Wallets MAY gate access to the method before performing lookup.
- **Transactions in flight.** Bind approvals, queued work and transaction submission to the reviewed profile. Never replay a pending operation on a newly selected network. An HTTP submission timeout leaves inclusion uncertain. The wallet SHOULD reconcile against the originating profile's indexer before releasing reserved inputs or retrying.

## Implementation

MDWA implements the motivating flow. Its injected wallet exposes the methods, the background process handles origin-scoped approval and switch serialization, and the wallet engine checks and stores the network definition. A second implementer can use its own storage keys and UI. The externally observable contract is specified above. [MDWA connector](https://github.com/Midgard-Labs-Inc/mdwa/blob/df4fa34f1a766e978c739d159afd53ffb29edbf8/docs/dapp-connector.md#beyond-the-standard-api) · [MDWA network configuration and HTTP submission](https://github.com/Midgard-Labs-Inc/mdwa/blob/df4fa34f1a766e978c739d159afd53ffb29edbf8/docs/technical.md#your-own-networks)

## Testing

Use two fixtures, A and B, with the same address network ID, different first-block hashes and distinct submission endpoints. Give two browser origins independent permissions. The following are expected conformance results.

| Action | Expected result |
| --- | --- |
| Add B while connected to A, then repeat with a different label | First call returns `added`, second returns `exists`. A stays connected and B keeps its approved label. |
| Supply both submission fields, an unknown field, an invalid URL or an unreadable first block | The call fails with `InvalidRequest` and saves no profile. |
| Decline a new profile, then issue two concurrent identical approved adds | The declined request saves nothing. Concurrent requests create one record. |
| Connect by the shared ID while A is selected, then with B's submission endpoint | The first call selects A. Approving the second selects B and invalidates the A connection. |
| With a third profile selected and neither A nor B approved, connect by their shared ID | The user chooses the target. Declining preserves the original selection. An unmatched endpoint yields `InvalidRequest`. |
| Start a switch while a signature approval is pending | The switch fails with `InternalError`. The approval and any signature remain bound to the original profile. |
| Switch via the wallet UI with an authorized connected page and a never-connected page open | Only the connected page's listener fires, with no payload. The old handle reports disconnected. Unsubscribing suppresses later notifications. |
| Call `connect()` after a change, with no prior grant on the new profile | The wallet requests consent on the selected profile. No switch occurs. |
| Reopen a profile after its indexer starts returning a different height-zero hash | The wallet blocks use of the saved state. |
| Exercise both transports with DUST on and off | All four configurations report the correct submission endpoint. No DUST is spent on either DUST-free fixture. |

## References

- [Midnight DApp Connector API](https://github.com/midnightntwrk/midnight-dapp-connector-api)
- [EIP-3085, adding an Ethereum chain](https://eips.ethereum.org/EIPS/eip-3085)
- [EIP-3326, switching the active Ethereum chain](https://eips.ethereum.org/EIPS/eip-3326)
- [RFC 2119](https://www.rfc-editor.org/rfc/rfc2119) and [RFC 8174](https://www.rfc-editor.org/rfc/rfc8174) define BCP 14 terminology.

## Acknowledgements

The MDWA and Fenrir contributors provided the motivating implementation and use case. The authors of EIP-3085 and EIP-3326 established the add and switch interactions adapted here for Midnight.

## Copyright Waiver

This proposal is licensed under the Apache License, Version 2.0. Submission to the upstream MIP repository is subject to the Midnight Foundation Contributor License Agreement.
