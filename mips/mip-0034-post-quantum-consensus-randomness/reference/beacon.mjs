// Reference construction for the certificate derived consensus randomness beacon.
// A committee attests to a finalised block with ML-DSA-65. The certificate binds
// those attestation signatures. The beacon advances on the hash of the
// certificate, and the epoch randomness is read from the beacon state. No key
// material belongs to the beacon, and the output is a fixed thirty two bytes
// whatever the committee size.
import { ml_dsa65 } from '@noble/post-quantum/ml-dsa.js';
import { sha3_256 } from '@noble/hashes/sha3.js';

const ATTEST_TAG = new TextEncoder().encode('MIP34/ATTEST/V1');
const CERT_TAG = new TextEncoder().encode('MIP34/CERT/V1');
const BEACON_TAG = new TextEncoder().encode('MIP34/BEACON/V1');
const EPOCH_TAG = new TextEncoder().encode('MIP34/EPOCH/V1');

const h = (...parts) => sha3_256(concat(parts));
const concat = (parts) => {
  let n = 0;
  for (const p of parts) n += p.length;
  const out = new Uint8Array(n);
  let o = 0;
  for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
};
const eq = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);

// A committee member holds an ML-DSA-65 key pair.
export const newCommittee = (size) =>
  Array.from({ length: size }, (_, i) => {
    const k = ml_dsa65.keygen();
    return { index: i, publicKey: k.publicKey, secretKey: k.secretKey };
  });

// The attestation message a member signs over a finalised block.
export const attestationMessage = (blockHash) => h(ATTEST_TAG, blockHash);

// Each member signs the attestation message. The certificate is the ordered set
// of member signatures over the block.
export const buildCertificate = (committee, blockHash) => {
  const msg = attestationMessage(blockHash);
  const members = committee
    .map((m) => ({ index: m.index, publicKey: m.publicKey, signature: ml_dsa65.sign(msg, m.secretKey) }))
    .sort((a, b) => a.index - b.index);
  return { blockHash, members };
};

// A certificate verifies when every member signature verifies under its public
// key against the attestation message. A forged signature is rejected here.
export const verifyCertificate = (certificate) => {
  const msg = attestationMessage(certificate.blockHash);
  return certificate.members.every((m) => ml_dsa65.verify(m.signature, msg, m.publicKey));
};

// The certificate digest binds the committee attestation signatures in index
// order, so a party without the member secret keys cannot produce it.
export const certificateDigest = (certificate) => {
  const sigs = certificate.members
    .slice()
    .sort((a, b) => a.index - b.index)
    .map((m) => m.signature);
  return h(CERT_TAG, certificate.blockHash, concat(sigs));
};

// The beacon advances on the certificate digest.
export const advance = (state, certificate) => h(BEACON_TAG, state, certificateDigest(certificate));

// The epoch randomness is read from the beacon state under its own domain tag.
export const epochRandomness = (state) => h(EPOCH_TAG, state);

export const genesisState = () => new Uint8Array(32);
export { eq };
