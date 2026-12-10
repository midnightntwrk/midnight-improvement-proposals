# Certificate beacon reference

A runnable reference for the randomness construction in MIP-0034. A committee attests to a finalised block with ML-DSA-65, the certificate binds those attestation signatures, the beacon advances on the hash of the certificate, and the epoch randomness is read from the beacon state. The beacon holds no key of its own and its output is a fixed thirty two bytes whatever the committee size.

## Run

```
npm install
npm test
```

The test builds real ML-DSA-65 committees and checks the properties the specification claims.

## What it checks

- The output is a deterministic function of the certificate.
- The output is thirty two bytes at committee size four and at committee size one hundred.
- A party without the committee secret keys cannot produce a valid certificate.
- Distinct certificates yield distinct outputs.
- Forged signatures never produce an accepted certificate that matches the real digest.

## Files

`beacon.mjs` holds the construction. `properties.test.mjs` holds the checks. The cost of the signature scheme and the throughput and finality of a running implementation are measured in the benchmarks linked from the MIP.
