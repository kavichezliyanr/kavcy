import type { AuditEvent } from '../types';

async function sha256Hex(input: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Computes a deterministic Merkle-style hash chain across the encrypted audit log
 * so any post-hoc insertion, deletion, or modification is cryptographically detectable.
 */
export async function computeAuditChainRoot(events: AuditEvent[]): Promise<{
  rootHash: string;
  verifiedCount: number;
}> {
  // Hash chronologically from oldest to newest
  const chronological = [...events].reverse();
  let prev = '0'.repeat(64);
  for (const ev of chronological) {
    prev = await sha256Hex(`${prev}|${ev.id}|${ev.action}|${ev.detail}|${ev.timestamp}`);
  }
  return { rootHash: prev, verifiedCount: chronological.length };
}
