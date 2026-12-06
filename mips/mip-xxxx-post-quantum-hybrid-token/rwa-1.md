# qvitrn-rwa-1

Draft. 6 December 2026. This is not legal advice. Each jurisdiction needs its own counsel for securities, KYC and AML rules. This file is an opt-in profile. It is not part of hybrid-3 or hybrid-4.

## Administrative actions

Transfer restrictions, a forced transfer, and a freeze are explicit operations. Each one is checked by the same hybrid rule as a holder spend: the acting account opens its own Keccak-256 commitment and signs the intent. An administrative key is not a purely classical weak point.

Each action writes who acted, which account was affected, and the new commitment. The indexer is the audit trail.

## What this does not do

It does not decide whether an asset is a security. It does not collect identity documents. It does not move an asset without the acting account opening its own commitment. It does not add an upgrade key.

## Status

Specified only. Not compiled. Not deployed.
