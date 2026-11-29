import test from 'node:test';
import assert from 'node:assert/strict';
import { ml_kem768 } from '@noble/post-quantum/ml-kem';
import { ml_dsa65 } from '@noble/post-quantum/ml-dsa';

test('ML-DSA-65 (NIST FIPS 204) post-quantum compliance receipt signature & tamper rejection', () => {
  const { publicKey, secretKey } = ml_dsa65.keygen();
  const msg = new TextEncoder().encode(JSON.stringify({ externalBytes: 0, vaultId: 'kavcy-test' }));
  const sig = ml_dsa65.sign(secretKey, msg);
  assert.equal(ml_dsa65.verify(publicKey, msg, sig), true, 'Valid ML-DSA-65 signature must verify');

  const forged = new TextEncoder().encode(JSON.stringify({ externalBytes: 999, vaultId: 'kavcy-test' }));
  assert.equal(ml_dsa65.verify(publicKey, forged, sig), false, 'Tampered payload must fail ML-DSA-65 verification');
});

test('ML-KEM-768 + AES-256-GCM post-quantum vault roundtrip & tamper detection', async () => {
  const { publicKey, secretKey } = ml_kem768.keygen();
  const { cipherText, sharedSecret } = ml_kem768.encapsulate(publicKey);
  const decapsulated = ml_kem768.decapsulate(cipherText, secretKey);

  assert.deepEqual(sharedSecret, decapsulated, 'ML-KEM-768 shared secrets must match');
  assert.equal(sharedSecret.length, 32, 'Shared secret must be 256 bits');

  const aesKey = await crypto.subtle.importKey('raw', sharedSecret, { name: 'AES-GCM', length: 256 }, false, [
    'encrypt',
    'decrypt',
  ]);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const payload = JSON.stringify({ secret: 'My private tax & health notes' });
  const encrypted = new Uint8Array(
    await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, aesKey, new TextEncoder().encode(payload))
  );

  const decrypted = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, aesKey, encrypted);
  assert.equal(new TextDecoder().decode(decrypted), payload);

  const tampered = new Uint8Array(encrypted);
  tampered[0] ^= 0x01;
  await assert.rejects(
    () => crypto.subtle.decrypt({ name: 'AES-GCM', iv }, aesKey, tampered),
    'Tampered ciphertext must be rejected'
  );
});
