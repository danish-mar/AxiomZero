export type ExtensionCode = 'E01' | 'E02' | 'E03' | 'E04' | 'E05' | 'E06' | 'E07';
export type ExtensionFlagMap = Record<ExtensionCode, boolean>;

export const DEV_USB_DEFAULT_URL = 'http://127.0.0.1:5050';
export const DEV_EMULATOR_DEFAULT_URL = 'http://10.0.2.2:5050';

const ALLOWED_DEV_HTTP_HOSTS = new Set(['127.0.0.1', 'localhost', '10.0.2.2']);
const PRIVATE_IPV4 = /^(10(\.\d{1,3}){3}|192\.168(\.\d{1,3}){2}|172\.(1[6-9]|2\d|3[01])(\.\d{1,3}){2})$/;

/** One private-network address a dev build may reach over plain HTTP. `android/app/build.gradle` reads it too. */
function isAllowedDevLanHost(hostname: string): boolean {
  const lanHost = String(import.meta.env.VITE_DEV_HTTP_HOST || '').trim();
  return lanHost !== '' && hostname === lanHost && PRIVATE_IPV4.test(lanHost);
}

export function isDevBuild(): boolean {
  return import.meta.env.MODE !== 'production';
}

export function normalizeBaseUrl(raw: string): string {
  const trimmed = raw.trim().replace(/\/+$/, '');
  if (!trimmed) return '';
  const parsed = new URL(trimmed);
  if (parsed.username || parsed.password) {
    throw new Error('Server URL must not embed credentials.');
  }
  return parsed.origin + (parsed.pathname === '/' ? '' : parsed.pathname.replace(/\/+$/, ''));
}

export function getAllowedReleaseOrigins(): string[] {
  const raw = String(import.meta.env.VITE_ALLOWED_ORIGINS || '').trim();
  if (!raw) return [];
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .map((entry) => {
      try {
        const u = new URL(entry);
        return u.protocol === 'https:' ? u.origin : '';
      } catch {
        return '';
      }
    })
    .filter(Boolean);
}

/**
 * Validate a backend endpoint against build-mode security policy:
 * - Dev builds: allow empty string (Vite proxy), http only for loopback/emulator, or https.
 * - Release builds: HTTPS only AND must match VITE_ALLOWED_ORIGINS (never forward creds arbitrarily).
 */
export function validateEndpointUrl(raw: string, devMode: boolean = isDevBuild()): string {
  const normalized = normalizeBaseUrl(raw);
  if (!normalized) {
    if (devMode) return '';
    throw new Error('Release builds require an approved HTTPS server URL.');
  }
  const parsed = new URL(normalized);
  if (devMode) {
    if (parsed.protocol === 'https:') return normalized;
    if (
      parsed.protocol === 'http:' &&
      (ALLOWED_DEV_HTTP_HOSTS.has(parsed.hostname) || isAllowedDevLanHost(parsed.hostname))
    ) {
      return normalized;
    }
    throw new Error(
      'Development HTTP endpoints are restricted to 127.0.0.1, localhost, or 10.0.2.2. Use HTTPS otherwise.'
    );
  }

  if (parsed.protocol !== 'https:') {
    throw new Error('Release builds must use HTTPS.');
  }
  const allowed = getAllowedReleaseOrigins();
  if (allowed.length === 0 || !allowed.includes(parsed.origin)) {
    throw new Error(`Destination origin ${parsed.origin} is not in approved release origins.`);
  }
  return normalized;
}

export function getDefaultBaseUrl(isNative: boolean, devMode: boolean = isDevBuild()): string {
  const envUrl = String(import.meta.env.VITE_API_BASE_URL || '').trim();
  if (envUrl) {
    return validateEndpointUrl(envUrl, devMode);
  }
  if (!isNative && devMode) {
    return ''; // Use Vite /api dev proxy
  }
  if (devMode) {
    return DEV_USB_DEFAULT_URL;
  }
  const allowed = getAllowedReleaseOrigins();
  return allowed[0] ?? '';
}

export function getOriginNamespace(baseUrl: string): string {
  const key = baseUrl.trim() ? new URL(baseUrl).origin : 'vite-dev-proxy';
  // Deterministic safe key for storage prefixes
  return key.replace(/[^a-zA-Z0-9._-]/g, '_');
}

function parseFlag(raw: unknown): boolean {
  const val = String(raw ?? '').trim().toLowerCase();
  return val === '1' || val === 'true' || val === 'yes' || val === 'on';
}

export function getConfiguredExtensionFlags(): ExtensionFlagMap {
  return {
    E01: parseFlag(import.meta.env.VITE_EXT_E01),
    E02: parseFlag(import.meta.env.VITE_EXT_E02),
    E03: parseFlag(import.meta.env.VITE_EXT_E03),
    E04: parseFlag(import.meta.env.VITE_EXT_E04),
    E05: parseFlag(import.meta.env.VITE_EXT_E05),
    E06: parseFlag(import.meta.env.VITE_EXT_E06),
    E07: parseFlag(import.meta.env.VITE_EXT_E07),
  };
}
