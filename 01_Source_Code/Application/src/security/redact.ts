const SENSITIVE_KEYS = new Set([
  'access_token',
  'access_token_hash',
  'officer_token',
  'recovery_nonce',
  'recovery_nonce_hash',
  'authorization',
  'x-ticket-token',
  'x-officer-token',
  'api_key',
  'raw_text',
  'normalized_english',
  'normalized_text',
  'masked_text',
]);

const REDACTED = '[REDACTED]';

export function redactHeaders(headers: Record<string, string>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(headers)) {
    out[k] = SENSITIVE_KEYS.has(k.toLowerCase()) ? REDACTED : v;
  }
  return out;
}

export function redactString(input: string, knownSecrets: string[] = []): string {
  let out = input;
  for (const secret of knownSecrets) {
    if (secret && secret.length >= 4) {
      out = out.split(secret).join(REDACTED);
    }
  }
  out = out.replace(/((?:access_token|officer_token|recovery_nonce|token)=)[^\s&"']+/gi, `$1${REDACTED}`);
  out = out.replace(/(Bearer\s+)[^\s"']+/gi, `$1${REDACTED}`);
  return out;
}

export function redactObject(value: unknown): unknown {
  if (value === null || value === undefined) return value;
  if (typeof value === 'string') return redactString(value);
  if (Array.isArray(value)) return value.map((item) => redactObject(item));
  if (typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (SENSITIVE_KEYS.has(k.toLowerCase())) {
        out[k] = REDACTED;
      } else {
        out[k] = redactObject(v);
      }
    }
    return out;
  }
  return value;
}

export function safeLog(level: 'info' | 'warn' | 'error', scope: string, detail?: Record<string, unknown>): void {
  const payload = detail ? redactObject(detail) : undefined;
  const tag = `[axiom:${scope}]`;
  if (level === 'error') {
    console.error(tag, payload ?? '');
  } else if (level === 'warn') {
    console.warn(tag, payload ?? '');
  } else {
    console.info(tag, payload ?? '');
  }
}
