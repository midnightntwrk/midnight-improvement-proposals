# Grade 2 on Compact 0.37.0

5 December 2026. Job [47509190751](https://github.com/BikramBiswas786/qvitrn-prove-run/actions/runs/47509190751) printed `DONE`. The Preview indexer shows the address. This is not `17e5377d…` and not `2cfa360b…`. Mode 1 state does not migrate.

Compiler: Compact toolchain 0.37.0, language 0.29.0, compact-runtime 0.22.0, Midnight.js 6.0.0. Proof server 9.0.2. The proof system did not change.

Address `8d15ef411a2824bb37010c69198bb32af60508b92dfc635edd182ef80faf8a0a`.

| Step | Transaction |
|---|---|
| Deploy | `0099d25d516d07e1222dc8235296470075c759173f5a2df91c1c537ee3f26a3f9c` |
| Maintenance lock | indexer hash `901f143280ace79c57c9b60f05e70f533421f1b33d9813dc3c2e4f05cf493c50`, block 407855. A `ContractUpdate` on this address. |
| Register officer A | `0011bb51d47f52b0ac818c80802fb479f239311eed9cb6d35b938a470876b4e4b9` |
| Register officer B | `001a9b633da7b4a318d1b1a6fe43155094e7c98b78a08729d8e47f10d6028c48b9` |
| Register compliance | `00d77224bbbb4e80c3e781063683594f45a5fcf5835d1ab7e51cfe3fd3710aa1b4` |
| Register account-user | `001b3210f9c2836bdc4fda7f374d53ca196144fb75646368033396662640e614bd` |
| Allow account-user | `00c037dee175d0c6c87cc991d6c700e32334d4b432d737851d8d3b97d497c7ce0a` |
| Two-officer mint of 1 | `00921edf0f81709ee6620aa88c446f46508760840641f131ed053618f1855a8e90` |
| Holder transfer of 1 | `00525e4572d62979f9b17710063d8f64a272d2aad7b264cc6edfb07e108b897cc9` |

The indexer maintenance authority is `{ "threshold": 1, "counter": 1, "committee": [] }`. Decoded state names are `account-a`, `account-b`, `compliance`, and `account-user`.

An empty committee cannot sign a verifier-key replacement. A later Compact compiler that changes the key cannot update this address. That is the point of the lock. A new compiler means a new deploy.

The Compact proof is still an elliptic-curve zk-SNARK. This address is the institutional grade. The wallet implements ML-DSA-65 as the exit key. Compact does not check that signature.
