# Q-VITRN proposal files

## Read this first

- [User onboarding](user-onboarding.md)
- [Developer testing guide](developer-testing-guide.md)
- [Operator evidence guide](operator-evidence-guide.md)
- [Protocol specification](../mip-xxxx-post-quantum-hybrid-token.md)
- [Vectors](vectors.json)
- [Asset-family map](asset-family.json)

> Status: open proposal. Not accepted by Midnight.
>
> Current evidence includes local conformance work, separate Midnight Preview evidence, and the indexed Midnight Preprod suite (`evidence/preprod-suite.json`, run `49734027026`: `token-1` `b1a55cdb…`, `nft-1` `eafe1b44…`, `sft-et-1` `2956a31a…`, `fungible-1` `acd5bc20…`, `nft-auth-1` `74c7bd3e…`, `governance-1` `2b463b81…`, plus Preprod Hybrid-7 `4118b4ae…` in run `49395278106`).
> Preview is not Preprod. No mainnet deployment is claimed.

One profile owns one contract, one evidence set, and one claim. A result on one profile does not make another profile ready.

Worked vectors already in this directory: [vectors-hybrid3.json](vectors-hybrid3.json) and [vectors-grade2.json](vectors-grade2.json). `vectors.json` only names those files. It does not add a vector and it holds no secret.

The older approval-registry note is [experimental-approval-registry.md](experimental-approval-registry.md). That table is not the Hybrid-7 Step 1 registry.
