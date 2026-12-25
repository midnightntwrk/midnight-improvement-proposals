# Approval registry (side note)

This file does not change any normative claim, contract, or evidence already in this proposal.

The review repo records a Preview side module, `contracts/qvitrn-approval-7.compact`.

| | |
|---|---|
| Address | `a4d144be06ed8d243b29cff83d5fc59bcf3c984d6b7f2e7cfb92653020a161be` |
| Deploy | `00b83173d044612d1f1debf99aafbc86a0b2743ee0f7ee1293d125fdb1d444d243` block 496044 |
| Approve | `0034b58aa74fbb3ffdcf212f3ac0617fce03689cfb50f7f059e487e71a1d72a54b` block 496052 |

It records that two of three constructor-bound seats approved a hash by Keccak-256 preimage. It is not Midnight's maintenance committee. It cannot insert a verifier key. The proof system is unchanged. It is not post-quantum governance.

The client that follows a later network selects artifacts by verifier-key hash (`followVerifier` on preview, preprod, or mainnet). This registry does not do that.

The table above is unchanged. It is an earlier side module, not the Hybrid-7 Step 1 contract. Step 1 is Preview run [48933665960](https://github.com/biswasbikram016/qvitrn-prove-run/actions/runs/48933665960), attempt 2, contract `0e08840588ea01fd61bbefbdcf12ecbf36d99f2a793808f588cde05f93af2659`, approval registry `cb7e2176478b40ac70ef7ac32e43298b2544dbb3c84b9acbf5f82c17e5ff13ee`. That registry's deploy transaction `00069194c7564436cdcbd6f8dbbc9a8694a0f39a7fef57c924d27206336d112d37` is block 507499. The approval record is block 507504. The registry records a hash. `enforcesVerifierKey` is false. It does not insert a verifier key. It is not token-1 evidence and not Preprod. Midnight has not accepted this proposal.
