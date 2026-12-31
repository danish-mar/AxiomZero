import { SecureStorage } from '@aparajita/capacitor-secure-storage';
import { Capacitor } from '@capacitor/core';
import { Preferences } from '@capacitor/preferences';
import { getOriginNamespace } from '../config/env';
import type { GrievanceSubmitRequest } from '../api/types';
import { safeLog } from '../security/redact';

export type SecureStorageBackendMode = 'android-keystore' | 'memory-only';

export type PendingSubmissionStatus =
  | 'WAITING_CONNECTIVITY'
  | 'PENDING_SEND'
  | 'IN_FLIGHT'
  | 'UNCERTAIN'
  | 'NEEDS_RECOVERY'
  | 'CONFIRMED'
  | 'CONFLICT';

export interface PendingSubmissionRecord {
  idempotencyKey: string;
  recoveryNonce: string;
  payload: GrievanceSubmitRequest;
  /** Origin recorded at creation for defense-in-depth isolation. */
  origin?: string;
  createdAt: string;
  updatedAt?: string;
  lastAttemptAt?: string;
  status: PendingSubmissionStatus;
  grievanceId?: string;
  /** High-level non-sensitive error code only (never keys, nonces, or tokens). */
  lastErrorKind?: string;
  /**
   * True ONLY when backend E05 idempotency support was verified BEFORE the very first
   * POST /api/grievances left the device. Prevents duplicate retries if backend E05 is
   * turned ON after an unprotected attempt committed and lost its response.
   */
  originalAttemptProtected?: boolean;
}

export interface SensitiveDraftRecord {
  draftId: string;
  updatedAt: string;
  rawText: string;
  normalizedEnglish?: string;
  taluka?: string;
  locality?: string;
}

const KEY_PREFIX = 'axiom_zero_';
const PREF_DEV_SERVER_URL = 'axiom_dev_server_url';
const PREF_INTERFACE_LANGUAGE = 'axiom_interface_language';

// In-memory fallback map ONLY used when native Keystore storage is unavailable
// (e.g., web dev browser or broken OS keystore). NEVER downgrades to localStorage.
const memoryStore = new Map<string, string>();
let backendMode: SecureStorageBackendMode = 'memory-only';
let initPromise: Promise<{ mode: SecureStorageBackendMode; warning: string | null }> | null = null;
let initWarning: string | null = null;

function ticketTokensKey(origin: string): string {
  return `${getOriginNamespace(origin)}__ticket_tokens`;
}

function pendingSubmissionsKey(origin: string): string {
  return `${getOriginNamespace(origin)}__pending_submissions`;
}

function draftsKey(origin: string): string {
  return `${getOriginNamespace(origin)}__sensitive_drafts`;
}

export async function initSecureStorage(): Promise<{
  mode: SecureStorageBackendMode;
  warning: string | null;
}> {
  if (initPromise) {
    return initPromise;
  }

  initPromise = (async () => {
    if (!Capacitor.isNativePlatform()) {
      backendMode = 'memory-only';
      initWarning =
        'Running outside native Android Keystore; sensitive credentials are kept in memory only and cleared on reload.';
      return { mode: backendMode, warning: initWarning };
    }

    try {
      await SecureStorage.setKeyPrefix(KEY_PREFIX);
      // Probe availability without storing sensitive data
      await SecureStorage.keys();
      backendMode = 'android-keystore';
      initWarning = null;
    } catch {
      backendMode = 'memory-only';
      initWarning =
        'Android Keystore encrypted storage is unavailable; keeping sensitive credentials in memory only (no plaintext fallback).';
      safeLog('warn', 'storage', { event: 'keystore_unavailable_memory_only' });
    }

    return { mode: backendMode, warning: initWarning };
  })();

  return initPromise;
}

export function getSecureStorageMode(): { mode: SecureStorageBackendMode; warning: string | null } {
  return { mode: backendMode, warning: initWarning };
}

/** Test helper to reset module state cleanly between unit tests. */
export function __resetStorageForTests(): void {
  initPromise = null;
  backendMode = 'memory-only';
  initWarning = null;
  memoryStore.clear();
}

async function readSecretString(key: string): Promise<string | null> {
  await initSecureStorage();
  if (backendMode === 'android-keystore') {
    try {
      return await SecureStorage.getItem(key);
    } catch {
      throw new Error('Encrypted storage read failed.');
    }
  }
  return memoryStore.get(key) ?? null;
}

async function writeSecretString(key: string, value: string): Promise<void> {
  await initSecureStorage();
  if (backendMode === 'android-keystore') {
    try {
      await SecureStorage.setItem(key, value);
      return;
    } catch {
      throw new Error('Encrypted storage write failed.');
    }
  }
  memoryStore.set(key, value);
}

async function removeSecretKey(key: string): Promise<void> {
  await initSecureStorage();
  if (backendMode === 'android-keystore') {
    try {
      await SecureStorage.removeItem(key);
      return;
    } catch {
      // Ignore if absent
      return;
    }
  }
  memoryStore.delete(key);
}

// --- Non-sensitive setting (Preferences only allowed for dev endpoint URL) ---

export async function getSavedDevServerUrl(): Promise<string | null> {
  try {
    const res = await Preferences.get({ key: PREF_DEV_SERVER_URL });
    return res.value ?? null;
  } catch {
    return null;
  }
}

export async function saveDevServerUrl(url: string): Promise<void> {
  await Preferences.set({ key: PREF_DEV_SERVER_URL, value: url });
}

export async function clearDevServerUrl(): Promise<void> {
  await Preferences.remove({ key: PREF_DEV_SERVER_URL });
}

export async function getSavedInterfaceLanguage(): Promise<string | null> {
  try {
    const res = await Preferences.get({ key: PREF_INTERFACE_LANGUAGE });
    return res.value ?? null;
  } catch {
    return null;
  }
}

export async function saveInterfaceLanguage(lang: 'en' | 'mr' | 'hi'): Promise<void> {
  await Preferences.set({ key: PREF_INTERFACE_LANGUAGE, value: lang });
}

// --- Origin-isolated Citizen Ticket Tokens (Keystore / memory-only) ---

export async function getTicketToken(origin: string, grievanceId: string): Promise<string | null> {
  const gid = grievanceId.trim().toUpperCase();
  const raw = await readSecretString(ticketTokensKey(origin));
  if (!raw) return null;
  const map = JSON.parse(raw) as Record<string, string>;
  return map[gid] ?? null;
}

export async function saveTicketToken(
  origin: string,
  grievanceId: string,
  accessToken: string
): Promise<void> {
  const gid = grievanceId.trim().toUpperCase();
  const raw = await readSecretString(ticketTokensKey(origin));
  const map = raw ? (JSON.parse(raw) as Record<string, string>) : {};
  map[gid] = accessToken;
  await writeSecretString(ticketTokensKey(origin), JSON.stringify(map));
}

export async function listSavedTicketIds(origin: string): Promise<string[]> {
  const raw = await readSecretString(ticketTokensKey(origin));
  if (!raw) return [];
  const map = JSON.parse(raw) as Record<string, string>;
  return Object.keys(map).sort();
}

export async function removeTicketToken(origin: string, grievanceId: string): Promise<void> {
  const gid = grievanceId.trim().toUpperCase();
  const raw = await readSecretString(ticketTokensKey(origin));
  if (!raw) return;
  const map = JSON.parse(raw) as Record<string, string>;
  delete map[gid];
  await writeSecretString(ticketTokensKey(origin), JSON.stringify(map));
}

// --- Origin-isolated Pending Submissions (for safe E05 retry & recovery) ---

export async function getPendingSubmission(
  origin: string,
  idempotencyKey: string
): Promise<PendingSubmissionRecord | null> {
  const all = await listPendingSubmissions(origin);
  return all.find((r) => r.idempotencyKey === idempotencyKey) ?? null;
}

export async function listPendingSubmissions(origin: string): Promise<PendingSubmissionRecord[]> {
  const raw = await readSecretString(pendingSubmissionsKey(origin));
  if (!raw) return [];
  const parsed = JSON.parse(raw) as PendingSubmissionRecord[];
  if (!Array.isArray(parsed)) return [];
  const expectedNs = getOriginNamespace(origin);
  return parsed.filter((rec) => {
    if (!rec || !rec.idempotencyKey) return false;
    if (rec.origin && getOriginNamespace(rec.origin) !== expectedNs) return false;
    return true;
  });
}

export async function savePendingSubmission(
  origin: string,
  record: PendingSubmissionRecord
): Promise<void> {
  const all = await listPendingSubmissions(origin);
  const idx = all.findIndex((r) => r.idempotencyKey === record.idempotencyKey);
  const scoped: PendingSubmissionRecord = {
    ...record,
    origin: record.origin ?? origin,
    updatedAt: record.updatedAt ?? new Date().toISOString(),
  };
  if (idx >= 0) {
    all[idx] = scoped;
  } else {
    all.unshift(scoped);
  }
  await writeSecretString(pendingSubmissionsKey(origin), JSON.stringify(all));
}

export async function removePendingSubmission(
  origin: string,
  idempotencyKey: string
): Promise<void> {
  const all = await listPendingSubmissions(origin);
  const filtered = all.filter((r) => r.idempotencyKey !== idempotencyKey);
  if (filtered.length === 0) {
    await removeSecretKey(pendingSubmissionsKey(origin));
    return;
  }
  await writeSecretString(pendingSubmissionsKey(origin), JSON.stringify(filtered));
}

// --- Origin-isolated Sensitive Drafts ---

export async function saveSensitiveDraft(
  origin: string,
  draft: SensitiveDraftRecord
): Promise<void> {
  const raw = await readSecretString(draftsKey(origin));
  const all = raw ? (JSON.parse(raw) as SensitiveDraftRecord[]) : [];
  const idx = all.findIndex((d) => d.draftId === draft.draftId);
  if (idx >= 0) all[idx] = draft;
  else all.unshift(draft);
  await writeSecretString(draftsKey(origin), JSON.stringify(all));
}

export async function listSensitiveDrafts(origin: string): Promise<SensitiveDraftRecord[]> {
  const raw = await readSecretString(draftsKey(origin));
  if (!raw) return [];
  return JSON.parse(raw) as SensitiveDraftRecord[];
}

export async function removeSensitiveDraft(origin: string, draftId: string): Promise<void> {
  const all = await listSensitiveDrafts(origin);
  const filtered = all.filter((d) => d.draftId !== draftId);
  if (filtered.length === 0) {
    await removeSecretKey(draftsKey(origin));
    return;
  }
  await writeSecretString(draftsKey(origin), JSON.stringify(filtered));
}

/**
 * Purge all protected data belonging to a specific server origin.
 * Used when switching server destinations in development builds to guarantee isolation.
 */
export async function purgeOriginState(origin: string): Promise<void> {
  await removeSecretKey(ticketTokensKey(origin));
  await removeSecretKey(pendingSubmissionsKey(origin));
  await removeSecretKey(draftsKey(origin));
}
