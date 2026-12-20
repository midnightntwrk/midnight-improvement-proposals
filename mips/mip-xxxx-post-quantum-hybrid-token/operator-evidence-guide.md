# Operator evidence guide

An evidence package is a record of one profile on one network. It does not promote another profile. It does not accept this proposal.

This documentation update is not an evidence package for a deployment. No transaction was sent while these pages were written.

## Package

```text
manifest.json
source-commit.txt
profile.json
network.json
transactions.json
receipts.json
state-readback.json
independent-check.json
test-results.txt
limitations.md
```

## Manifest

```json
{
  "profile": "qvitrn-token-1",
  "profile_version": 1,
  "network": "local",
  "source_commit": "ae5ac96f0b8823a88b3003dcc129685f850e3768",
  "contract_address": null,
  "transactions_sent": [],
  "deployment": "none",
  "independent_readback": false,
  "secrets_in_artifact": false
}
```

`network` is one of `local`, `preview`, `preprod`, or `mainnet`. Do not write `preview` for a local run. Do not write `preprod` for a Preview run. `transactions_sent` is an empty list when nothing was submitted. `secrets_in_artifact` must be false. Do not put a seed, preimage, or private key in any file in the package.

## What to record

- Source commit.
- Compact version. Current sources name 0.37.0, language 0.29.0.
- SDK version, when a submission exists. This update has no submission.
- Network.
- Contract address, or null.
- Transaction id and block number, or none.
- Action name.
- Receipt hash.
- State before and state after.
- Independent readback result.
- Failed-action error code.
- Test-account category, never the secret.
- Timestamp.
- Limitations.

## Boundaries

| Evidence type | What it proves | What it does not prove |
|---|---|---|
| Local tests | Behavior in the local package | Network acceptance or production readiness |
| Preview evidence | Behavior the Preview network accepted for that profile | Preprod, mainnet, or institutional acceptance |
| Preprod evidence | Behavior on Preprod | Mainnet acceptance |
| External audit | Findings inside the audit scope | Protocol acceptance by Midnight |
| MIP acceptance | Acceptance of a proposal, if maintainers later set that status | Commercial adoption, or security against every future threat |

Hybrid-7 Preview evidence is only the closed Step 1 record: run [48933665960](https://github.com/biswasbikram016/qvitrn-prove-run/actions/runs/48933665960), attempt 2, contract `0e08840588ea01fd61bbefbdcf12ecbf36d99f2a793808f588cde05f93af2659`. The public manifest is `evidence/step1-release-manifest.json` in `biswasbikram016/qvitrn-prove-run`. `enforcesVerifierKey` is false.

> A receipt proves that a particular transaction or state transition was observed and bound to the recorded fields. It does not prove legal ownership, authorship, institutional approval, or full post-quantum security.

Preview and Preprod testnet deployments and transactions are recorded separately in `docs/STATUS.md`, `evidence/preprod-suite.json` (run `49734027026`), and `evidence/three-gaps-preview.json` at `ae5ac96f0b8823a88b3003dcc129685f850e3768`. No mainnet deployment exists. No mainnet transaction was authorized. No independent cryptographic or Compact-contract audit is complete. No institutional pilot is complete.
