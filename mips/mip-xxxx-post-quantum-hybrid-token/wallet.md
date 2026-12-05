# Wallet

A user does not see Keccak, Ed25519, or Compact. A wallet shows a name, a balance, and Send. This page is the rule that wallet implements. It is not a phone app.

## Which profile

A wallet that implements Mode 1 is conforming. Mode 2 is optional and is not lighter. Grade 2 is a different contract. Do not send a Mode 1 proof to `8d15ef41…`.

| Profile | Address | What the wallet proves |
|---|---|---|
| Mode 1 | `f125cd8d14d0d13f43e779508ad74a026401c123f09e7493de87a94122a8561c` | Keccak-256 preimage and Ed25519, same intent, next commitment |
| Mode 2 | `7e676d25a54e02e9a2861e6ac010c50296412ee557c4ddf1142714527e6133d2` | SHA-256 preimage and Ed25519. Optional. |
| Grade 2 | `8d15ef411a2824bb37010c69198bb32af60508b92dfc635edd182ef80faf8a0a` | Same hash lock, plus two officers on mint, a cap, and the allowlist |

## What the wallet does

1. Read the four registers from the indexer. Do not trust a local cache for a balance the user is about to spend.
2. Generate the next secret before the proof starts.
3. Write that secret to the OS keychain. If the write fails, Send stays disabled.
4. Build the intent, prove it on a machine that can hold the prover key, and submit.
5. Say, once, at setup: loss of this machine without the backup freezes the account. There is no issuer recovery.

Hold reads. It does not prove. A click that does not produce a proof is not a send. The Mode 1 spend key is about 529 MB and was proved on an 8 GB runner. A 4 GB browser tab is not that desk.

## What the wallet refuses before broadcast

Recompute `keyOf` with [check-keyof.py](./check-keyof.py). Refuse these locally:

- an empty next key
- a next key equal to the current commitment
- a commitment from another contract
- a commitment from another account
- a Grade 2 domain string used as a Mode 1 key

The chain refuses them too. The wallet refuses them so the user does not pay for a proof that cannot land.

## Custody

The next secret is stored before the spend is broadcast. `b458df18…` is the account that skipped that step. It is frozen. The rule is in [custody-note.md](./custody-note.md).
