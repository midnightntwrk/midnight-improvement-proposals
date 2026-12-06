# Pilot plan

Draft. 6 December 2026. Not started.

One design partner, on Midnight Preview. No real value.

## Success criteria

- A stated number of end-to-end spends on the partner's own prover, each with an indexer transaction id.
- One recovery drill: delete the working copy, restore from the seed (or from shares), complete the next spend.
- One crash drill: kill the process after the journal write and before confirmation, then reconcile and spend.
- An audit-trail export from the indexer for those spends.
- A written review of the controls in institutional-controls.md.

## Not a success criterion

- A mainnet deployment.
- An audit report. That is a separate engagement.
- A Nightstream proof. Nightstream is research software and no timeline has been announced.
