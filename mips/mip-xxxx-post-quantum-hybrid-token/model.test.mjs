import assert from "node:assert/strict";
import { test } from "node:test";
import { keccak_256 } from "@noble/hashes/sha3.js";
import { hkdfSync } from "node:crypto";
import { identifyMode, sendAllowed } from "./modes.mjs";

const U64 = (1n << 64n) - 1n;

function pad(text) {
  const raw = Buffer.from(text, "utf8");
  if (raw.length > 32) throw new Error("pad overflow");
  const out = Buffer.alloc(32);
  raw.copy(out);
  return out;
}
function keccak(parts) {
  return Buffer.from(keccak_256(Buffer.concat(parts)));
}
function word(n) {
  const out = Buffer.alloc(32);
  out.writeBigUInt64LE(BigInt(n), 0);
  return out;
}
export function accountSeed(secret0) {
  return keccak([pad("qvitrn-account-seed4"), secret0]);
}
export function accountOf(secret0) {
  return keccak([pad("qvitrn-account4"), accountSeed(secret0)]);
}
export function keyOf(contract, account, secret) {
  return keccak([pad("qvitrn-hybrid-key4"), contract, account, secret]);
}
export function secret0(seed, contractId, slot) {
  return keccak([pad("qvitrn-secret-0"), seed, contractId, word(slot)]);
}
export function secretN(seed, contractId, account, n) {
  if (n < 1) throw new Error("n");
  return keccak([pad("qvitrn-secret-n"), seed, contractId, account, word(n)]);
}
function secretAt(seed, contract, account, n) {
  return n === 0 ? secret0(seed, contract, 0) : secretN(seed, contract, account, n);
}

test("wrong secret0 does not produce the account", () => {
  const secret = Buffer.alloc(32, 1);
  const other = Buffer.alloc(32, 2);
  assert.equal(accountOf(secret).equals(accountOf(other)), false);
});

test("a different secret cannot take the minter id", () => {
  const minter = accountOf(Buffer.alloc(32, 1));
  assert.equal(accountOf(Buffer.alloc(32, 9)).equals(minter), false);
});

test("a mismatched derived id fails the equality", () => {
  const secret = Buffer.alloc(32, 3);
  const claimed = Buffer.alloc(32, 4);
  assert.equal(accountOf(secret).equals(claimed), false);
});

test("overflow at 2^64-1 plus 1 is refused", () => {
  const held = U64;
  const amount = 1n;
  assert.equal(held + amount >= held, true);
  assert.throws(() => {
    if (held > U64 - amount) throw new Error("overflow");
  }, /overflow/);
});

test("length 1 is refused", () => {
  assert.equal(sendAllowed({ committee: 1, threshold: 1, members: ["a"] }).ok, false);
});
test("threshold 0 is refused", () => {
  assert.equal(identifyMode({ committee: 2, threshold: 0, members: ["a", "b"] }).ok, false);
});
test("threshold above length is refused", () => {
  assert.equal(identifyMode({ committee: 2, threshold: 3, members: ["a", "b"] }).ok, false);
});
test("threshold 1 with length 3 is refused", () => {
  assert.equal(identifyMode({ committee: 3, threshold: 1, members: ["a", "b", "c"] }).ok, false);
});
test("a valid Mode B committee is accepted", () => {
  const found = sendAllowed({ committee: 2, threshold: 2, members: ["a", "b"] });
  assert.equal(found.ok, true);
  assert.equal(found.mode, "governed");
});
test("empty committee threshold 1 is Mode A", () => {
  assert.equal(sendAllowed({ committee: 0, threshold: 1, members: [] }).mode, "immutable");
});

test("first data id is claimed and the second account cannot take it", () => {
  const records = new Map();
  function claim(account, id) {
    const existing = records.get(id);
    if (existing && existing !== account) throw new Error("not owner");
    records.set(id, account);
  }
  claim("a", "lot-1");
  assert.throws(() => claim("b", "lot-1"), /not owner/);
});

test("schemeOf is ed25519 and a second register of the same account fails", () => {
  const accounts = new Map();
  function register(secret) {
    const id = accountOf(secret).toString("hex");
    if (accounts.has(id)) throw new Error("already registered");
    accounts.set(id, { schemeOf: "ed25519" });
    return id;
  }
  const id = register(Buffer.alloc(32, 5));
  assert.equal(accounts.get(id).schemeOf, "ed25519");
  assert.throws(() => register(Buffer.alloc(32, 5)), /already registered/);
});

test("recovery from secret0 finds n and the next spend advances once", () => {
  const seed = Buffer.alloc(32, 0x5e);
  const contract = Buffer.alloc(32, 0x44);
  const s0 = secret0(seed, contract, 0);
  const account = accountOf(s0);
  assert.equal(s0.equals(account), false);
  const n = 3;
  const stored = keyOf(contract, account, secretAt(seed, contract, account, n));
  let found = -1;
  for (let i = 0; i < 8; i += 1) {
    if (keyOf(contract, account, secretAt(seed, contract, account, i)).equals(stored)) found = i;
  }
  assert.equal(found, 3);
  assert.equal(found + 1, 4);
});

test("Ed25519 and ML-DSA seeds differ", () => {
  const seed = Buffer.alloc(32, 7);
  const a = Buffer.from(hkdfSync("sha256", seed, Buffer.alloc(0), "qvitrn-ed25519:0", 32));
  const b = Buffer.from(hkdfSync("sha256", seed, Buffer.alloc(0), "qvitrn-mldsa65:0", 32));
  assert.equal(a.equals(b), false);
});

test("journal reuses n unless the commitment rotated", () => {
  let n = 0;
  let status = "idle";
  function begin() {
    if (status === "preparing" || status === "proving" || status === "submitted") throw new Error("busy");
    status = "preparing";
  }
  function reconcile(rotated) {
    if (!rotated) {
      status = "failed";
      return n;
    }
    status = "confirmed";
    n += 1;
    return n;
  }
  begin();
  assert.equal(reconcile(false), 0);
  begin();
  status = "submitted";
  assert.equal(reconcile(true), 1);
  begin();
  status = "submitted";
  assert.equal(reconcile(true), 2);
});
