# Institutional controls

Draft. 6 December 2026. Not production-ready. Not legal advice.

hybrid-3 and hybrid-4 do not implement these controls. An institution that needs them uses a separate profile. The base standard has no admin key and no issuer restore.

## Roles

Three roles, held by different people:

- Issuer. Pins the minter key and the minter preimage lock. Does not hold a holder's seed.
- Operator. Builds the transaction and runs the institution's own prover. Does not hold the approver's key.
- Approver. Signs on a separate machine. Does not see the prover witness of another approver.

Grade 2 puts both officers' secrets in one mint proof. The party who builds that proof holds both. That is not this control. A multi-approval profile is specified in desk-1.md and is not in hybrid-3 or hybrid-4.

## Limits

- A per-transaction amount cap, stored in the contract, checked before the balance moves.
- A time lock: a spend intent names a not-before block. The circuit refuses it earlier.
- An allowlist that only a named compliance account can change. Compliance is not an approver.

None of these are in the indexed hybrid-3 contract.

## Keys and backups

- Ed25519 keys are held in a hardware module that the institution confirms supports Ed25519. This draft does not name a module.
- The seed is split with a Shamir-style scheme across custodians. No single custodian can reconstruct it.
- Dual control on seed reconstruction. Two custodians present shares. A written key ceremony records who held which share.
- Quarterly recovery drill: delete the working copy, restore from shares, complete one testnet spend. The drill is a success criterion of the pilot, not a claim that it has been run.

## Prover

The institution runs its own prover. The witness does not leave that environment. A remote prover is labelled as such, because the operator can see the secret.

## Audit trail

The trail is the indexer. Each spend has a transaction id, a block, the account, the operation word, and the new commitment. An export is a list of those rows. It does not include the secret.
