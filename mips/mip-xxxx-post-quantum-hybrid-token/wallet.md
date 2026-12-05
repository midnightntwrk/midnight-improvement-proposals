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
3. Write that secret to the OS keychain, or to a file of mode `0600` when the machine has no keychain. Seal an AES-256-GCM backup of that secret and of the ML-DSA-65 exit key. Read both back. Sync the directory. If any step fails, Send stays disabled and no proof starts.
4. Build the intent, prove it on a machine that can hold the prover key, and submit only after step 3 succeeded.
5. Say, once, at setup: a crash before the chain accepts the transaction does not freeze the account. Loss of the next secret after the chain has rotated does. There is no issuer recovery.

Hold reads. It does not prove. A click that does not produce a proof is not a send. The 5 December Mode 1 spend key was 553,678,623 bytes. A phone does not hold that key, and this wallet does not send the witness to a remote prover.

## What the wallet refuses before broadcast

Recompute `keyOf` with [check-keyof.py](./check-keyof.py). Refuse these locally:

- an empty next key
- a next key equal to the current commitment
- a commitment from another contract
- a commitment from another account
- a Grade 2 domain string used as a Mode 1 key

The chain refuses them too. The wallet refuses them so the user does not pay for a proof that cannot land.

## Custody

The next secret is stored before the spend is broadcast. A crash before the chain accepts that broadcast does not freeze the account. `b458df18…` skipped the store. It is frozen. Run [47535183818](https://github.com/BikramBiswas786/qvitrn-prove-run/actions/runs/47535183818) did not skip it: the runner wrote mode `0600` and sealed the backup before the prover was asked. The rule is in [custody-note.md](./custody-note.md).
