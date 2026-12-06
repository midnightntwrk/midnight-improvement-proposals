import assert from "node:assert/strict";
import { test } from "node:test";
import { keccak_256 } from "@noble/hashes/sha3.js";

const U64 = (1n << 64n) - 1n;

function pad(text) {
  const raw = Buffer.from(text, "utf8");
  if (raw.length > 32) throw new Error("pad overflow");
  const out = Buffer.alloc(32);
  raw.copy(out);
  return out;
}

function join(parts) {
  return Buffer.concat(parts);
}

function hex(bytes) {
  return Buffer.from(bytes).toString("hex");
}

function keccak(parts) {
  return Buffer.from(keccak_256(join(parts)));
}

export function keyOf(contract, account, secret) {
  return keccak([pad("qvitrn-hybrid-key4"), contract, account, secret]);
}

export function minterLock(secret) {
  return keccak([pad("qvitrn-hybrid-minter4"), secret]);
}

export function accountOf(contract, pkEncoded) {
  return keccak([pad("qvitrn-account4"), contract, pkEncoded]);
}

export function secretN(seed, contract, account, n) {
  const word = Buffer.alloc(32);
  word.writeBigUInt64LE(BigInt(n), 0);
  return keccak([pad("qvitrn-secret-n"), seed, contract, account, word]);
}

export function authorityConforms(state) {
  return Array.isArray(state.committee)
    && state.committee.length === 0
    && Number.isInteger(state.threshold)
    && state.threshold >= 1;
}

function requireAuthority(state) {
  if (!authorityConforms(state)) {
    throw new Error("maintenance authority is not an empty committee");
  }
}

export function register(state, input) {
  requireAuthority(state);
  const account = accountOf(input.contract, input.pkEncoded);
  if (!input.account.equals(account)) throw new Error("account id");
  if (state.accounts.has(hex(account))) throw new Error("already registered");
  const opened = keyOf(input.contract, account, input.secret);
  if (!opened.equals(input.keyHash)) throw new Error("pq rejected");
  if (input.pkEncoded.equals(state.minterPkEncoded)) {
    if (!input.pk.equals(state.minterPk)) throw new Error("minter key");
    if (!minterLock(input.secret).equals(state.minterSeed)) throw new Error("minter seed");
  }
  state.accounts.set(hex(account), {
    keyHash: hex(opened),
    pk: hex(input.pk),
    pkEncoded: hex(input.pkEncoded),
    cursor: hex(pad("cursor-0")),
    balance: 0n,
  });
  return account;
}

export function transfer(state, input) {
  requireAuthority(state);
  const row = state.accounts.get(hex(input.account));
  if (!row) throw new Error("not registered");
  if (!pad("fungible").equals(input.asset)) throw new Error("asset");
  if (!pad("").equals(input.tokenId)) throw new Error("token");
  const opened = keyOf(input.contract, input.account, input.secret);
  if (hex(opened) !== row.keyHash) throw new Error("pq rejected");
  const next = keyOf(input.contract, input.account, input.nextSecret);
  if (hex(next) === row.keyHash) throw new Error("reused key");
  if (next.equals(Buffer.alloc(32))) throw new Error("next key");
  const dest = state.accounts.get(hex(input.recipient));
  if (!dest) throw new Error("recipient key");
  if (input.amount <= 0n || input.amount > row.balance) throw new Error("balance");
  if (row.balance > U64 - input.amount) throw new Error("overflow");
  if (dest.balance > U64 - input.amount) throw new Error("overflow");
  row.balance -= input.amount;
  dest.balance += input.amount;
  row.keyHash = hex(next);
  row.cursor = hex(next);
  return next;
}

export function recoverCounter(seed, contract, account, stored, limit = 64) {
  const target = hex(stored);
  for (let n = 0; n < limit; n += 1) {
    if (hex(keyOf(contract, account, secretN(seed, contract, account, n))) === target) return n;
  }
  throw new Error("counter not found");
}

function fresh() {
  const contract = Buffer.alloc(32, 0x44);
  const minterPkEncoded = Buffer.alloc(32, 0x0a);
  const holderPkEncoded = Buffer.alloc(32, 0x0b);
  const secret0 = Buffer.alloc(32, 0x01);
  return {
    contract,
    minterPkEncoded,
    holderPkEncoded,
    secret0,
    state: {
      committee: [],
      threshold: 1,
      minterPk: Buffer.alloc(32, 0xa1),
      minterPkEncoded,
      minterSeed: minterLock(secret0),
      accounts: new Map(),
    },
  };
}

test("minter registers only with secret0", () => {
  const { contract, minterPkEncoded, secret0, state } = fresh();
  const account = accountOf(contract, minterPkEncoded);
  register(state, {
    contract,
    account,
    pkEncoded: minterPkEncoded,
    pk: state.minterPk,
    secret: secret0,
    keyHash: keyOf(contract, account, secret0),
  });
  assert.equal(state.accounts.size, 1);
  const other = fresh();
  assert.throws(() => register(other.state, {
    contract: other.contract,
    account: accountOf(other.contract, other.minterPkEncoded),
    pkEncoded: other.minterPkEncoded,
    pk: other.state.minterPk,
    secret: Buffer.alloc(32, 0x02),
    keyHash: keyOf(other.contract, accountOf(other.contract, other.minterPkEncoded), Buffer.alloc(32, 0x02)),
  }), /minter seed/);
});

test("a different key cannot take the derived account", () => {
  const { contract, holderPkEncoded } = fresh();
  const claimed = accountOf(contract, holderPkEncoded);
  const attacker = Buffer.alloc(32, 0x0c);
  assert.equal(accountOf(contract, attacker).equals(claimed), false);
  const { state } = fresh();
  assert.throws(() => register(state, {
    contract,
    account: claimed,
    pkEncoded: attacker,
    pk: Buffer.alloc(32, 0xc1),
    secret: Buffer.alloc(32, 0x03),
    keyHash: keyOf(contract, claimed, Buffer.alloc(32, 0x03)),
  }), /account id/);
});

test("transfer refuses the wrong asset, a token id, reuse, and overflow", () => {
  const env = fresh();
  const { contract, state } = env;
  const minter = register(state, {
    contract,
    account: accountOf(contract, env.minterPkEncoded),
    pkEncoded: env.minterPkEncoded,
    pk: state.minterPk,
    secret: env.secret0,
    keyHash: keyOf(contract, accountOf(contract, env.minterPkEncoded), env.secret0),
  });
  const holderSecret = Buffer.alloc(32, 0x21);
  const holder = register(state, {
    contract,
    account: accountOf(contract, env.holderPkEncoded),
    pkEncoded: env.holderPkEncoded,
    pk: Buffer.alloc(32, 0xb1),
    secret: holderSecret,
    keyHash: keyOf(contract, accountOf(contract, env.holderPkEncoded), holderSecret),
  });
  state.accounts.get(hex(minter)).balance = 5n;
  const next = Buffer.alloc(32, 0x22);
  assert.throws(() => transfer(state, {
    contract, account: minter, secret: env.secret0, nextSecret: next,
    recipient: holder, asset: pad("other"), tokenId: pad(""), amount: 1n,
  }), /asset/);
  assert.throws(() => transfer(state, {
    contract, account: minter, secret: env.secret0, nextSecret: next,
    recipient: holder, asset: pad("fungible"), tokenId: pad("x"), amount: 1n,
  }), /token/);
  transfer(state, {
    contract, account: minter, secret: env.secret0, nextSecret: next,
    recipient: holder, asset: pad("fungible"), tokenId: pad(""), amount: 1n,
  });
  assert.equal(state.accounts.get(hex(holder)).balance, 1n);
  assert.throws(() => transfer(state, {
    contract, account: minter, secret: next, nextSecret: next,
    recipient: holder, asset: pad("fungible"), tokenId: pad(""), amount: 1n,
  }), /reused key/);
  state.accounts.get(hex(minter)).balance = U64;
  const next2 = Buffer.alloc(32, 0x23);
  assert.throws(() => transfer(state, {
    contract, account: minter, secret: next, nextSecret: next2,
    recipient: holder, asset: pad("fungible"), tokenId: pad(""), amount: 1n,
  }), /overflow/);
});

test("one key is not a conforming maintenance authority", () => {
  const { state } = fresh();
  assert.equal(authorityConforms(state), true);
  assert.throws(() => requireAuthority({ ...state, committee: ["aa".repeat(32)] }), /maintenance authority/);
});

test("recovery finds the counter from the seed alone", () => {
  const seed = Buffer.alloc(32, 0x5e);
  const contract = Buffer.alloc(32, 0x44);
  const account = Buffer.alloc(32, 0x77);
  const n = 3;
  const stored = keyOf(contract, account, secretN(seed, contract, account, n));
  assert.equal(recoverCounter(seed, contract, account, stored), 3);
  assert.throws(() => recoverCounter(Buffer.alloc(32, 0x00), contract, account, stored, 8), /counter not found/);
});

test("the journal reuses n unless the ledger has rotated", () => {
  const journal = [];
  let n = 0;
  function begin() {
    journal.push({ n, status: "preparing" });
    if (journal.at(-1).status !== "preparing") throw new Error("journal");
  }
  function reconcile(chainAt) {
    const last = journal.at(-1);
    if (!last) return n;
    if (chainAt === n) return n;
    if (chainAt === n + 1 && last.status !== "preparing") {
      n = chainAt;
      last.status = "confirmed";
    }
    return n;
  }
  assert.equal(reconcile(0), 0);
  begin();
  assert.equal(reconcile(0), 0);
  journal.at(-1).status = "submitted";
  assert.equal(reconcile(1), 1);
  assert.equal(n, 1);
});
