# Settlement

Draft. 6 December 2026.

A spend has four states, matching the client journal:

1. Preparing. The intent is written and flushed. If the write fails, Send stays off.
2. Proving. The proof is requested. A remote prover is labelled, because the operator can see the secret.
3. Submitted. The transaction is broadcast. The secret for this counter is not reused.
4. Confirmed, or failed. The client reads the ledger. If the commitment equals keyOf(secret_n+1), it advances n. If the commitment is still keyOf(secret_n), the spend did not land and the same n is reused.

No batching result is recorded here. Several actions in one proof were not measured. A figure will be added only after a run that names the circuit, the machine and the date.
