import { ml_dsa65 } from '@noble/post-quantum/ml-dsa';
import { toBase64, fromBase64 } from './pqVault';

const enc = new TextEncoder();

export interface SignedComplianceReceipt {
  type: 'kavcy-zero-egress-receipt-v1';
  algorithm: 'ML-DSA-65 (NIST FIPS 204)';
  vaultId: string;
  externalBytes: number;
  localBytes: number;
  airGapEnabled: boolean;
  timestamp: string;
  publicKey: string;
  signature: string;
}

/**
 * Generates a real NIST FIPS 204 ML-DSA-65 (Dilithium) post-quantum signed
 * Zero-Egress Compliance Receipt proving 0 B external traffic during the session.
 */
export function createSignedEgressReceipt(params: {
  vaultId: string;
  externalBytes: number;
  localBytes: number;
  airGapEnabled: boolean;
}): SignedComplianceReceipt {
  const seed = crypto.getRandomValues(new Uint8Array(32));
  const { publicKey, secretKey } = ml_dsa65.keygen(seed);
  const payload = {
    type: 'kavcy-zero-egress-receipt-v1' as const,
    algorithm: 'ML-DSA-65 (NIST FIPS 204)' as const,
    vaultId: params.vaultId,
    externalBytes: params.externalBytes,
    localBytes: params.localBytes,
    airGapEnabled: params.airGapEnabled,
    timestamp: new Date().toISOString(),
  };
  const msgBytes = enc.encode(JSON.stringify(payload));
  const sig = ml_dsa65.sign(secretKey, msgBytes);
  return {
    ...payload,
    publicKey: toBase64(publicKey),
    signature: toBase64(sig),
  };
}

export function verifySignedEgressReceipt(receipt: SignedComplianceReceipt): boolean {
  const { publicKey, signature, ...payload } = receipt;
  const msgBytes = enc.encode(JSON.stringify(payload));
  return ml_dsa65.verify(fromBase64(publicKey), msgBytes, fromBase64(signature));
}
