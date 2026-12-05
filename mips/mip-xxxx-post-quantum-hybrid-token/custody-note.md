# Custody

The next secret is stored before the spend is broadcast. Loss of that secret freezes the account. There is no issuer recovery.

## The rule

A spend opens the current Keccak-256 preimage and writes a new commitment in the same transition. The secret that opened the account is then dead. The new secret is the only one that can move the rest.

The chain does not keep a copy. The minter cannot open it. A stolen Ed25519 key cannot open it. An officer cannot open it.

## The example

`b458df18…` is Mode 1. It deployed, the maintenance authority was replaced, the minter registered, and one issue of 25 landed. The next secret was not kept. That account is frozen. Job [47315331125](https://github.com/BikramBiswas786/qvitrn-prove-run/actions/runs/47315331125).

That freeze is the custody failure. It is not a recovery feature.

## What a wallet does

1. Generate the next secret before the proof starts.
2. Write it to the OS keychain. If that write fails, the Send button stays disabled.
3. Only then build the intent, prove it, and submit.
4. Offer one encrypted backup of the secret chain at setup. Loss of the machine without that backup freezes the account. Say that in one sentence. Do not offer support recovery.

A business that wants two people to hold the next secret splits it before the broadcast, across two officers or two devices. The chain does not know the split. The chain only sees the commitment.

## What this is not

- Not a social recovery.
- Not an issuer override.
- Not a pause.
- Not a way to move `b458df18…`.
