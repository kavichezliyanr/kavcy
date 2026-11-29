# Kavcy Open Vault Format Specification (RFC-001)

**Status:** Stable (v3.0) · **License:** MIT / Public Domain

This specification ensures any user can decrypt their `.kavcy.json` archive decades from now using any independent implementation—even if the Kavcy application no longer exists.

## 1. Envelope Schema
```json
{
  "version": 2,
  "vaultId": "<string 3..64 chars>",
  "algorithm": "ML-KEM-768+AES-256-GCM",
  "kdf": "PBKDF2-SHA512",
  "iterations": 310000,
  "salt": "<base64 16-byte salt>",
  "kemPublicKey": "<base64 1184-byte NIST FIPS 203 ML-KEM-768 public key>",
  "wrappedKemSecretKey": { "iv": "<base64 12-byte IV>", "ciphertext": "<base64 AES-256-GCM wrapped 2400-byte ML-KEM-768 secret key>" },
  "kemCiphertext": "<base64 1088-byte ML-KEM-768 ciphertext>",
  "encryptedData": { "iv": "<base64 12-byte IV>", "ciphertext": "<base64 AES-256-GCM encrypted UTF-8 JSON payload>" }
}
```

## 2. Decryption Algorithm
1. Derive 256-bit `masterKey = PBKDF2-HMAC-SHA512(UTF8(passphrase), base64decode(salt), iterations, 32)`.
2. Decrypt `kemSecretKey = AES-256-GCM-Decrypt(masterKey, wrappedKemSecretKey.iv, wrappedKemSecretKey.ciphertext)`.
3. Decapsulate 32-byte `sharedSecret = ML-KEM-768.Decapsulate(base64decode(kemCiphertext), kemSecretKey)`.
4. Decrypt `plaintext = AES-256-GCM-Decrypt(sharedSecret, encryptedData.iv, encryptedData.ciphertext)`.
5. Parse `UTF8(plaintext)` as JSON.

## 3. Shamir Recovery Shard Encoding (`kavcy-shard-v1`)
Format: `kavcy-shard-v1:<threshold>:<x-index>:<hex-y-bytes>`
Field: $GF(2^8)$ with irreducible polynomial $x^8 + x^4 + x^3 + x + 1$ (`0x11b`) and generator `3`.

## 4. Zero-Egress Compliance Receipt (`kavcy-zero-egress-receipt-v1`)
Signed with **NIST FIPS 204 ML-DSA-65** over canonical JSON of the unsigned receipt object.
