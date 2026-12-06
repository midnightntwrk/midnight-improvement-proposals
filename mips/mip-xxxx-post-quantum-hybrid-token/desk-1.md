# qvitrn-desk-1

Draft. 6 December 2026. A separate profile. hybrid-3 and hybrid-4 are not changed by this file.

## What the existing vectors show

Grade 2 (8d15ef41…) has two officers who open a hash in the same issue, a supply cap, and an allowlist that only the compliance account can change. Both openings are witnesses of one proof. The circuit does not check that the two officers are different parties. Whoever builds the proof holds both current secrets and both next secrets.

That is not multi-approval.

## What desk-1 requires

Each approver signs on their own machine. The circuit accepts the mint only when M of N distinct approvals are present, each approval opening that approver's own commitment and carrying that approver's Ed25519 signature over the same intent. No single proof witness contains two approvers' secrets.

Roles are separate. The issuer is not an approver. Compliance is not an approver.

## Status

Not compiled. Not deployed. No Preview transaction. The indexed Grade 2 contract remains the one-proof two-officer mint.
