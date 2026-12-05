#!/usr/bin/env python3
"""Independent keyOf checker for qvitrn-hybrid-3.

Grade 2 at 8d15ef411a2824bb37010c69198bb32af60508b92dfc635edd182ef80faf8a0a uses domain qvitrn-g2-key. That digest must not equal the Mode 1 digest.

Does not use the prove runner, Compact, or a Midnight client.
Encoding matches vectors-hybrid3.json:
  Bytes<32> is 32 raw bytes
  pad(32, s) is UTF-8, left-aligned, zero-filled
  Uint<64> is 8 bytes little-endian
  Vector is concatenation with no length prefix
  keccak256 is Keccak-256, not NIST SHA3
"""

from __future__ import annotations

import sys

try:
    from Crypto.Hash import keccak
except ImportError:
    sys.stderr.write("need pycryptodome: pip install pycryptodome\n")
    raise SystemExit(2)


WORKED = "c734ab741ad984e219cdc421591e4ac82c10d9f1133167a6c0ff99c56ca139f1"
WORD_25 = "545bd83f11ea144bbad616cbd6b3b7bdc1bce29111f4d03e2c9b894750ed57ea"
DOMAIN = "qvitrn-hybrid-key3"


def keccak256(data: bytes) -> bytes:
    digest = keccak.new(digest_bits=256)
    digest.update(data)
    return digest.digest()


def pad(text: str) -> bytes:
    raw = text.encode()
    if len(raw) > 32:
        raise ValueError("pad overflow")
    return raw + bytes(32 - len(raw))


def key_of(contract: bytes, account: bytes, secret: bytes, domain: str = DOMAIN) -> bytes:
    if not (len(contract) == len(account) == len(secret) == 32):
        raise ValueError("each field is 32 bytes")
    return keccak256(pad(domain) + contract + account + secret)


def check() -> list[str]:
    failures: list[str] = []
    contract = bytes.fromhex("11" * 32)
    account = pad("account-a")
    secret = bytes.fromhex("07" * 32)
    got = key_of(contract, account, secret).hex()
    if got != WORKED:
        failures.append(f"worked keyOf {got} != {WORKED}")

    word = keccak256((25).to_bytes(8, "little")).hex()
    if word != WORD_25:
        failures.append(f"wordOf(25) {word} != {WORD_25}")

    current = key_of(contract, account, secret)
    fresh = bytes.fromhex("22" * 32)

    def next_key_allowed(nxt: bytes) -> bool:
        return nxt != bytes(32) and nxt != current

    if next_key_allowed(bytes(32)):
        failures.append("empty next key was not refused")
    if next_key_allowed(current):
        failures.append("reused commitment was not refused")
    if not next_key_allowed(fresh):
        failures.append("a fresh next key was refused")

    word = keccak256((25).to_bytes(8, "little"))
    intent = b"".join(
        [
            pad("qvitrn-hybrid-3"),
            pad("midnight-preview"),
            contract,
            account,
            pad("qvitrn"),
            pad("fungible"),
            pad("state-0"),
            bytes(32),
            bytes(32),
            pad("issue"),
            word,
            pad("nonce-0"),
            fresh,
        ]
    )
    got_intent = keccak256(intent).hex()
    if got_intent != "9f89be7b2ded2fa22c6a7d2891141a77315828f4b1d10e30c72fe40df445b72a":
        failures.append(f"worked intent {got_intent}")

    other_contract = bytes.fromhex("22" * 32)
    cross = key_of(other_contract, account, secret)
    if cross == current:
        failures.append("cross-contract commitment was accepted")

    grade2 = key_of(contract, account, secret, domain="qvitrn-g2-key")
    if grade2 == current:
        failures.append("Grade 2 domain opened a Mode 1 commitment")

    other_account = pad("account-user")
    if key_of(contract, other_account, secret) == current:
        failures.append("another account opened this commitment")

    return failures


def main() -> int:
    failures = check()
    if failures:
        for line in failures:
            print("FAIL", line)
        return 1
    print("ok", WORKED)
    print("refused empty next key")
    print("refused reused commitment")
    print("refused cross-contract commitment")
    print("refused Grade 2 domain")
    print("refused other account")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
