# REV status

REV is not a mode in this pull request.

What #461 built: a 32-byte root secret opened under `persistentHash` (SHA-256), with Ed25519 over the intent. The same secret can open again. There is no mandatory rotation. There is no contract or account binding. The Preview contract in #461 checked only Ed25519. No hash-opening spend was indexed. `registerRev` was measured at 11 MB. The spend was 289 MB because of the Ed25519 builtin.

What a REV mode would need before it is optional in this standard:
- A circuit that adds the rotation and the contract+account binding that #461 omitted.
- Its own vectors.
- Its own Preview deploy, register, and spend, with the hashes recorded.
- A measured proving envelope on a 4 GB machine.

Until those exist, a wallet that implements only `qvitrn-hybrid-3` is conforming. REV is a reserved name, not a second spend rule.
