import { describe, expect, it, vi } from 'vitest';
import { getOriginNamespace, normalizeBaseUrl, validateEndpointUrl } from '../env';

describe('env endpoint security', () => {
  it('allows one configured private-network host over HTTP in dev builds only', () => {
    vi.stubEnv('VITE_DEV_HTTP_HOST', '192.168.1.20');
    try {
      expect(validateEndpointUrl('http://192.168.1.20:5050', true)).toBe('http://192.168.1.20:5050');
      expect(() => validateEndpointUrl('http://192.168.1.21:5050', true)).toThrow(/restricted/i);
      expect(() => validateEndpointUrl('http://192.168.1.20:5050', false)).toThrow(/HTTPS/i);
      vi.stubEnv('VITE_DEV_HTTP_HOST', '8.8.8.8');
      expect(() => validateEndpointUrl('http://8.8.8.8:5050', true)).toThrow(/restricted/i);
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it('normalizes trailing slashes and rejects embedded credentials', () => {
    expect(normalizeBaseUrl('http://127.0.0.1:5050///')).toBe('http://127.0.0.1:5050');
    expect(() => normalizeBaseUrl('https://user:pass@example.com')).toThrow(/credentials/i);
  });

  it('allows loopback and emulator HTTP only in dev builds', () => {
    expect(validateEndpointUrl('http://127.0.0.1:5050', true)).toBe('http://127.0.0.1:5050');
    expect(validateEndpointUrl('http://10.0.2.2:5050', true)).toBe('http://10.0.2.2:5050');
    expect(() => validateEndpointUrl('http://192.168.1.99:5050', true)).toThrow(/restricted/i);
  });

  it('rejects HTTP and empty endpoints in release builds', () => {
    expect(() => validateEndpointUrl('', false)).toThrow(/HTTPS/i);
    expect(() => validateEndpointUrl('http://127.0.0.1:5050', false)).toThrow(/HTTPS/i);
  });

  it('produces isolated namespaces per origin', () => {
    expect(getOriginNamespace('http://127.0.0.1:5050')).not.toBe(
      getOriginNamespace('http://10.0.2.2:5050')
    );
  });
});
