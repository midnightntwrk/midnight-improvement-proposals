# Audit scope

Draft. 6 December 2026. No audit has been commissioned. No report exists.

## In scope

- qvitrn-hybrid-3.compact as indexed at f125cd8d…: the minter window, the first-come register, the spend rotation, and the fact that the source cannot constrain the maintenance authority.
- qvitrn-hybrid-4.compact: the minter preimage lock, the derived account id, the overflow asserts, and the missing point-to-bytes cast.
- The client's rotation and recovery: seed derivation, the journal, and the rule that a failed store does not broadcast.
- The asset operations: issue, transfer, nft-mint, nft-move, sft-mint, sft-move, data-set, data-move.

## Out of scope until they exist

- A compiled hybrid-4.
- A Preview deployment of hybrid-4.
- Nightstream, or any prover other than the one Midnight runs today.
- Grade 2 as dual control. It is one proof.

## Disclosure

Report to the address the owner publishes in SECURITY.md. Until that file names an address, open a private security advisory on the repository. Do not post a secret, a seed, or a preimage.

## Bug bounty

Draft only. A testnet phase, after hybrid-4 is compiled and deployed to Preview, covering the contract, the circuit, and the client's rotation. No amount is set. No programme is open.
