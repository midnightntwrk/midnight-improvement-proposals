# Custody

The next secret is stored before the proof starts. A crash before the chain accepts the transaction does not freeze the account. Loss of the next secret after the chain has rotated does. There is no issuer recovery.

## The rule

A spend opens the current Keccak-256 preimage and writes a new commitment in the same transition. The secret that opened the account is then dead. The new secret is the only one that can move the rest.

The chain does not rotate when the wallet generates a secret. It rotates when it accepts the transaction. Until that acceptance, the current secret still spends.

The chain does not keep a copy. The minter cannot open it. A stolen Ed25519 key cannot open it. An officer cannot open it. An issuer who could restore a lost secret would be an admin key. This standard does not add one.

## The order

1. Read the live preimage.
2. Generate the next 32-byte secret.
3. Write it to the OS keychain, or to a file of mode `0600` when the machine has no keychain.
4. Cut an ML-DSA-65 key and seal it in the same AES-256-GCM backup as the next secret. Read the backup back. Sync the directory.
5. If step 3 or 4 fails, do not prove and do not broadcast.
6. Prove on a desktop that can hold the key.
7. Broadcast only after the store verified.

Restoring the backup keeps the same lattice key. It does not mint a new identity. Compact 0.37.0 cannot check that signature. When a lattice contract can, the holder opens the hash lock and spends to that key. The contract address changes once. The key does not. The balances do not move by themselves.

## The examples

`b458df18…` is Mode 1. It deployed, the maintenance authority was replaced, the minter registered, and one issue of 25 landed. The next secret was not kept. That account is frozen. Job [47315331125](https://github.com/BikramBiswas786/qvitrn-prove-run/actions/runs/47315331125).

That freeze is the custody failure. It is not a recovery feature.

Run [47535183818](https://github.com/BikramBiswas786/qvitrn-prove-run/actions/runs/47535183818) is the case that followed the order. Before the prover was asked, the runner checked the live preimage, wrote the next secret to mode `0600`, and sealed one AES-256-GCM backup. The GitHub runner has no OS keychain. The spend then landed in block 410759: 1 fungible from `account-user` to `account-a`, new commitment `edf2278d17ba6f7f2ce91e3f218f02afb574f08b490437eb1b909e980c92a9b6`. The next preimage is in the private artifact of that run. If that artifact is deleted, `account-user` freezes. A laptop uses the keychain for the same gate.

The desktop gate is on `BikramBiswas786/qvitrn` main: store-before-proof [#43](https://github.com/BikramBiswas786/qvitrn/pull/43), crash-before-accept [#44](https://github.com/BikramBiswas786/qvitrn/pull/44), lattice exit key [#45](https://github.com/BikramBiswas786/qvitrn/pull/45).

## What a wallet does

1. Generate the next secret before the proof starts.
2. Write it to the OS keychain, or to mode `0600` if the keychain is absent. If that write fails, the Send button stays disabled.
3. Seal the backup, including the ML-DSA-65 exit key, and read it back. Only then build the intent, prove it, and submit.
4. Say, once, that a crash before acceptance does not freeze the account, and that loss of the next secret after a rotation does. Do not offer support recovery.

A business that wants two people to hold the next secret splits it before the broadcast, across two officers or two devices. The chain does not know the split. The chain only sees the commitment.

## What this is not

- Not a social recovery.
- Not an issuer override.
- Not a pause.
- Not a way to move `b458df18…`.
- Not a phone prover. The 5 December spend key was 553,678,623 bytes.
- Not an automatic migration onto a lattice contract.
- Not a claim that Compact checks ML-DSA-65.
