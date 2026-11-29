#!/usr/bin/env node
/**
 * Kavcy CLI — Post-Quantum Cryptography, Shamir M-of-N Shards & Local RAG
 * Usage:
 *   node cli/kavcy-cli.mjs keygen
 *   node cli/kavcy-cli.mjs shamir-split "my-secret" 5 3
 *   node cli/kavcy-cli.mjs shamir-combine shard1 shard2 shard3
 *   node cli/kavcy-cli.mjs sign "message"
 */
import { ml_kem768 } from '@noble/post-quantum/ml-kem';
import { ml_dsa65 } from '@noble/post-quantum/ml-dsa';
import { splitSecret, combineShares } from '../sdk/node/index.mjs';

const [, , cmd, ...args] = process.argv;

if (cmd === 'keygen') {
  const kem = ml_kem768.keygen();
  const dsa = ml_dsa65.keygen();
  console.log(
    JSON.stringify(
      {
        mlKem768PublicKey: Buffer.from(kem.publicKey).toString('base64'),
        mlDsa65PublicKey: Buffer.from(dsa.publicKey).toString('base64'),
      },
      null,
      2
    )
  );
} else if (cmd === 'shamir-split') {
  const [secret, total = '5', threshold = '3'] = args;
  if (!secret) {
    console.error('Usage: kavcy shamir-split <secret> [total=5] [threshold=3]');
    process.exit(1);
  }
  const shards = splitSecret(secret, Number(total), Number(threshold));
  console.log(shards.join('\n'));
} else if (cmd === 'shamir-combine') {
  if (args.length < 2) {
    console.error('Usage: kavcy shamir-combine <shard1> <shard2> ...');
    process.exit(1);
  }
  console.log(combineShares(args));
} else if (cmd === 'sign') {
  const msg = args.join(' ');
  const { publicKey, secretKey } = ml_dsa65.keygen();
  const sig = ml_dsa65.sign(secretKey, new TextEncoder().encode(msg));
  const verified = ml_dsa65.verify(publicKey, new TextEncoder().encode(msg), sig);
  console.log(
    JSON.stringify(
      {
        algorithm: 'ML-DSA-65 (NIST FIPS 204)',
        message: msg,
        verified,
        signaturePreview: Buffer.from(sig).toString('base64').slice(0, 48) + '...',
      },
      null,
      2
    )
  );
} else {
  console.log('Kavcy CLI v3.0 — Commands: keygen | shamir-split | shamir-combine | sign');
}
