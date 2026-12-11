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

No other file in this proposal is modified by this note.
