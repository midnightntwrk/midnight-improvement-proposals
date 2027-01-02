# Developer testing guide

These commands clone the review repository and run local checks. None of them deploys a contract. None of them sends a transaction. A local pass is not Preview evidence.

## Cold start

```bash
git clone https://github.com/BikramBiswas786/qvitrn-mode1.git
cd qvitrn-mode1
npm install
npm test
npm run compile:token1
npm run test:circuits
npm run keyof
npm run read-preview
npm run check-evidence
```

Node.js 22.6 or newer. `npm run test:circuits` and `npm run compile:token1` need Compact 0.37.0 on `PATH`. `npm run read-preview` reads the Preview indexer. It does not submit.

| Command | Meaning |
|---|---|
| `npm test` | Local regression suite. Both halves must finish with no failures. |
| `npm run compile:token1` | Compiles token-1. No proving keys. No transaction. |
| `npm run test:circuits` | Local circuit and model tests. Not part of `npm test`. |
| `npm run read-preview` | Reads existing Preview rows. It does not deploy token-1. |
| `npm run check-evidence` | Checks the evidence index. Read the last line. An older found-count is not a new run. |
| Preview transaction workflow | An actual submission. These commands are not that workflow. |

`npm run keyof` must print `ok c734ab741ad984e219cdc421591e4ac82c10d9f1133167a6c0ff99c56ca139f1`.

Recorded local results, not Preview evidence:

| Record | Commit | Results |
|---|---|---|
| Envelope landing, [mode1 PR #51](https://github.com/BikramBiswas786/qvitrn-mode1/pull/51) | implementation `efb642317c1de6f585b4a9e3b6ec9c7c95768812`, merge `0f9b043842a3dabc846f1d347dc1b06e403b6689` | `45/45`, `52/52`, `66/66` |
| Receipt client, `docs/step6-receipt-manifest.json` | result commit `e0f9e4ffff074f2119b1fb11aefa8e6bb93ce6a3` on main `935a18dd451a85651f7692f79c12d4f76d764b95` | `53/53`, `52/52`, `66/66` |
| Current reference `main` | `c35b37153fb1dea1f1d626f1cbdec31716845cb5` (`docs/STATUS.md`, `evidence/preprod-suite.json`, `evidence/three-gaps-preview.json`) | Preview + Preprod indexed |

`deployment` in both records is `none`. `transactions_sent` is `none`.

## Receipt

The independent client is `scripts/refclient/receipt.mjs`. It does not call a circuit. The hash is Keccak-256 of 16 raw 32-byte blocks and has no length prefix.

Block 0 is the label `qvitrn-receipt-v1`. The next fifteen, in order, are protocol, profile, version, chain, contract, issuer, family, asset, collection, object, schema, holder, state, nonce, and verifier. `contract` is encoded as raw 32-byte address bytes (or `pad(32, s)` for UTF-8 fixture labels such as `contract-token`). Version, schema, and nonce are `wordOf(n)`: Keccak-256 of the integer as 8 little-endian bytes. `wordOf(25)` is `545bd83f11ea144bbad616cbd6b3b7bdc1bce29111f4d03e2c9b894750ed57ea`. Collection is empty for fungible and for ET.

Compare the client with `receiptOf` in token-1, nft-1, and sft-et-1. Fixtures:

| Family | Hash |
|---|---|
| fungible | `ef5ecadc8ade1237442d35c66ac22151418b1b863d94cb6f99632747f0b1cc3c` |
| nft | `c8141920060a17bda8bb15f12586bf692aecfcb57cc1ef60c84443b968aa397b` |
| sft | `5eb90ecede1e09b48c144c3ac54b1d39b1024686fdd4ff1b4352955228370df7` |
| et | `359a9a083929c77f5c7372db0b4e886eab1fd6ad171492caf591f646f453d754` |

Change one field at a time.

| Mutation | Expected result |
|---|---|
| Change profile | The receipt changes. Authorization fails. |
| Change version | The receipt changes. A downgrade fails. |
| Change chain | The receipt changes. The wrong network word fails. |
| Change contract | The receipt changes. Authorization fails. |
| Change issuer | The receipt changes. Authorization fails. |
| Change family | The receipt changes. Cross-family replay fails. |
| Change object | The receipt changes. The wrong asset fails. |
| Reuse nonce | Replay is refused. |
| Use an old state | Stale state is refused. |

An NFT receipt does not authorize an ET record. An ET receipt does not authorize an SFT lot. A fungible receipt does not authorize an NFT operation. A receipt from one profile does not authorize another profile.

The chain word checked by token-1 is the constructor network name (`preview` on Preview `af84a5e8…`, `preprod` on Preprod `b1a55cdb…`). That is not a consensus chain id. The verifier word is `ed25519`.

Do not put a secret in a command-line argument, a CI log, or a screenshot.
