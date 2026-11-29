/**
 * Local PII Redaction Firewall (HIPAA / SOC 2 / Legal).
 * Masks sensitive patterns in browser RAM before any optional external call
 * and re-hydrates original values locally upon response.
 */

export interface RedactionResult {
  redactedText: string;
  replacements: Array<{ token: string; original: string; kind: string }>;
}

const PATTERNS: Array<{ kind: string; regex: RegExp }> = [
  { kind: 'SSN', regex: /\b\d{3}-\d{2}-\d{4}\b/g },
  { kind: 'CARD', regex: /\b(?:\d[ -]*?){13,16}\b/g },
  { kind: 'EMAIL', regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g },
  { kind: 'PHONE', regex: /\b(?:\+?1[-.\s]?)?\(?\d{3}\)?[-.\s]\d{3}[-.\s]\d{4}\b/g },
  { kind: 'API_KEY', regex: /\b(?:sk|pk|ghp|gho|AIza)[A-Za-z0-9_-]{16,}\b/g },
  { kind: 'IPV4', regex: /\b(?:\d{1,3}\.){3}\d{1,3}\b/g },
];

export function redactPii(text: string): RedactionResult {
  const replacements: Array<{ token: string; original: string; kind: string }> = [];
  let redacted = text;
  let counter = 1;

  for (const { kind, regex } of PATTERNS) {
    redacted = redacted.replace(regex, (match) => {
      const token = `[REDACTED_${kind}_${counter++}]`;
      replacements.push({ token, original: match, kind });
      return token;
    });
  }

  return { redactedText: redacted, replacements };
}

export function rehydratePii(text: string, replacements: Array<{ token: string; original: string }>): string {
  let out = text;
  for (const { token, original } of replacements) {
    out = out.split(token).join(original);
  }
  return out;
}
