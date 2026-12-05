// Property tests for the certificate derived randomness beacon, over real
// ML-DSA-65 committees. Each test states a property the specification claims and
// checks it. Run with `npm test`.
import { randomBytes } from 'node:crypto';
import {
  newCommittee,
  buildCertificate,
  verifyCertificate,
  certificateDigest,
  advance,
  epochRandomness,
  genesisState,
  eq,
} from './beacon.mjs';

let pass = 0;
let fail = 0;
const check = (name, cond) => {
  if (cond) { pass += 1; console.log(`  ok   ${name}`); }
  else { fail += 1; console.log(`  FAIL ${name}`); }
};

const block = () => Uint8Array.from(randomBytes(32));

// Property one. The beacon output is a deterministic function of the
// certificate. Recomputing from the same certificate gives the same value.
{
  const committee = newCommittee(8);
  const cert = buildCertificate(committee, block());
  const state = genesisState();
  const a = epochRandomness(advance(state, cert));
  const b = epochRandomness(advance(state, cert));
  check('deterministic from the certificate', eq(a, b) && eq(certificateDigest(cert), certificateDigest(cert)));
}

// Property two. The output size is independent of the committee size.
{
  const small = buildCertificate(newCommittee(4), block());
  const large = buildCertificate(newCommittee(100), block());
  const rSmall = epochRandomness(advance(genesisState(), small));
  const rLarge = epochRandomness(advance(genesisState(), large));
  check('output is thirty two bytes at committee size four', rSmall.length === 32 && certificateDigest(small).length === 32);
  check('output is thirty two bytes at committee size one hundred', rLarge.length === 32 && certificateDigest(large).length === 32);
}

// Property three. A party without the committee secret keys cannot produce a
// valid certificate, so cannot advance the beacon with one. A real certificate
// verifies, a forged one is rejected.
{
  const committee = newCommittee(8);
  const b = block();
  const real = buildCertificate(committee, b);
  check('a real certificate verifies', verifyCertificate(real));

  const forged = { blockHash: b, members: real.members.map((m) => ({ index: m.index, publicKey: m.publicKey, signature: Uint8Array.from(randomBytes(m.signature.length)) })) };
  check('a forged certificate is rejected', verifyCertificate(forged) === false);

  const tampered = { blockHash: b, members: real.members.map((m, i) => (i === 0 ? { ...m, signature: Uint8Array.from(randomBytes(m.signature.length)) } : m)) };
  check('a single forged signature invalidates the certificate', verifyCertificate(tampered) === false);
}

// Property four. Distinct certificates yield distinct outputs. A different block
// gives a different beacon value.
{
  const committee = newCommittee(8);
  const r1 = epochRandomness(advance(genesisState(), buildCertificate(committee, block())));
  const r2 = epochRandomness(advance(genesisState(), buildCertificate(committee, block())));
  check('distinct blocks give distinct outputs', !eq(r1, r2));
}

// Property five. The proposer cannot steer the beacon without the committee
// signatures. Replacing the certificate signatures with forgeries both fails
// verification and changes the digest, so a grind over forged signatures
// produces nothing a verifier will accept.
{
  const committee = newCommittee(8);
  const b = block();
  const real = buildCertificate(committee, b);
  const realDigest = certificateDigest(real);
  let steered = false;
  for (let i = 0; i < 64; i += 1) {
    const guess = { blockHash: b, members: real.members.map((m) => ({ index: m.index, publicKey: m.publicKey, signature: Uint8Array.from(randomBytes(m.signature.length)) })) };
    if (verifyCertificate(guess) && eq(certificateDigest(guess), realDigest)) { steered = true; break; }
  }
  check('forged signatures never yield an accepted certificate matching the real digest', steered === false);
}

console.log(`\ncertificate beacon properties: ${pass}/${pass + fail} passed`);
if (fail > 0) process.exit(1);
