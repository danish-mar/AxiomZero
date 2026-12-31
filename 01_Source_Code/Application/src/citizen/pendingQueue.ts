import type { AxiomApiClient } from '../api/client';
import { ApiError } from '../api/errors';
import type {
  CitizenTicket,
  GrievanceReplayResponse,
  GrievanceSubmitRequest,
  GrievanceSubmitResponse,
} from '../api/types';
import { safeLog } from '../security/redact';
import {
  getTicketToken,
  listPendingSubmissions,
  removePendingSubmission,
  savePendingSubmission,
  saveTicketToken,
  type PendingSubmissionRecord,
  type PendingSubmissionStatus,
} from '../storage/secureStorage';

/**
 * In-memory concurrency locks keyed by idempotencyKey.
 * Prevents duplicate concurrent retries OR simultaneous token-rotating `/recover` calls.
 */
const activeKeys = new Set<string>();

export function generateSafeId(prefix: 'idem' | 'nonce'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export function isActionablePending(record: PendingSubmissionRecord): boolean {
  return record.status !== 'CONFIRMED';
}

/**
 * Normalize records loaded from encrypted storage after an app restart/force-stop.
 * Any record stuck in `IN_FLIGHT` or legacy `PENDING_SEND` may have been committed on the server
 * before the process died, so it MUST surface honestly as `UNCERTAIN` (never silently dropped or auto-resent).
 */
export function normalizePendingAfterRestart(
  records: PendingSubmissionRecord[]
): PendingSubmissionRecord[] {
  return records
    .map((rec): PendingSubmissionRecord => {
      if (rec.status === 'IN_FLIGHT' || rec.status === 'PENDING_SEND') {
        return {
          ...rec,
          status: 'UNCERTAIN',
          lastErrorKind: rec.lastErrorKind ?? 'interrupted',
        };
      }
      return rec;
    })
    .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
}

export async function loadActionablePendingSubmissions(
  origin: string
): Promise<PendingSubmissionRecord[]> {
  const raw = await listPendingSubmissions(origin);
  const normalized = normalizePendingAfterRestart(raw);
  // Persist the `IN_FLIGHT -> UNCERTAIN` transition so the record stays truthful on disk.
  for (let i = 0; i < raw.length; i += 1) {
    const orig = raw[i];
    const next = normalized.find((n) => n.idempotencyKey === orig?.idempotencyKey);
    if (orig && next && orig.status !== next.status && !activeKeys.has(orig.idempotencyKey)) {
      try {
        await savePendingSubmission(origin, {
          ...next,
          updatedAt: new Date().toISOString(),
        });
      } catch {
        // Keep normalized in-memory view even if persistence fails temporarily.
      }
    }
  }
  return normalized.filter(isActionablePending);
}

/**
 * Persist an explicitly confirmed complaint when the device is offline and E05 is enabled.
 * Never calls unauthenticated server-side draft endpoints.
 */
export async function queueOfflinePendingSubmission(
  origin: string,
  payload: GrievanceSubmitRequest,
  ids?: { idempotencyKey?: string; recoveryNonce?: string }
): Promise<PendingSubmissionRecord> {
  const idempotencyKey = ids?.idempotencyKey ?? payload.idempotency_key ?? generateSafeId('idem');
  const recoveryNonce = ids?.recoveryNonce ?? payload.recovery_nonce ?? generateSafeId('nonce');
  const nowIso = new Date().toISOString();
  const immutablePayload: GrievanceSubmitRequest = {
    ...payload,
    idempotency_key: idempotencyKey,
    recovery_nonce: recoveryNonce,
  };
  const record: PendingSubmissionRecord = {
    idempotencyKey,
    recoveryNonce,
    payload: immutablePayload,
    origin,
    createdAt: nowIso,
    updatedAt: nowIso,
    status: 'WAITING_CONNECTIVITY',
    lastErrorKind: 'offline',
  };
  await savePendingSubmission(origin, record);
  return record;
}

export type ExistingAccessCheck =
  | { state: 'valid'; ticket: CitizenTicket }
  | { state: 'missing' }
  | { state: 'invalid' }
  | { state: 'unknown'; errorKind: string };

/**
 * Verify whether an existing saved ticket token works BEFORE calling `/recover`.
 * Crucial invariant: `/recover` rotates the token and invalidates the old one.
 */
export async function verifyExistingTicketAccess(
  client: AxiomApiClient,
  grievanceId: string
): Promise<ExistingAccessCheck> {
  const origin = client.getBaseUrl();
  let token: string | null = null;
  try {
    token = await getTicketToken(origin, grievanceId);
  } catch {
    return { state: 'unknown', errorKind: 'storage_failed' };
  }
  if (!token) return { state: 'missing' };

  try {
    const res = await client.getCitizenTicket(grievanceId);
    return { state: 'valid', ticket: res.data };
  } catch (err) {
    if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
      return { state: 'invalid' };
    }
    return {
      state: 'unknown',
      errorKind: err instanceof ApiError ? err.kind : 'network',
    };
  }
}

export type BackendE05Capability = 'supported' | 'disabled' | 'unknown';

/**
 * Zero-side-effect probe verifying whether the active backend genuinely supports
 * and has initialized E05 idempotency/recovery before any retry is attempted.
 * - `POST /api/governance/recover` with `{}` NEVER touches the DB or rotates tokens.
 *   - Backend E05 ON  -> HTTP 400 mentioning `idempotency_key` / `recovery_nonce`.
 *   - Backend E05 OFF -> HTTP 404 (`extensionDisabled=true`) or HTTP 503.
 *   - Anything else   -> `'unknown'` (fail closed: never assume retries are safe).
 */
export async function probeBackendE05Support(
  client: AxiomApiClient
): Promise<BackendE05Capability> {
  try {
    await client.request({
      method: 'POST',
      path: '/api/governance/recover',
      auth: 'public',
      extensionCode: 'E05',
      body: {},
      timeoutMs: 8000,
    });
    // Unexpected 2xx on empty body cannot be trusted as proof of E05 idempotency.
    return 'unknown';
  } catch (err) {
    if (err instanceof ApiError) {
      if (
        err.status === 400 &&
        /idempotency_key|recovery_nonce/i.test(err.message)
      ) {
        return 'supported';
      }
      if ((err.status === 404 && err.extensionDisabled) || err.status === 503) {
        return 'disabled';
      }
    }
    return 'unknown';
  }
}

export type PendingAction = 'send' | 'check';

export type RetrySubmissionOutcome =
  | { outcome: 'READY' }
  | {
      outcome: 'CREATED';
      grievanceId: string;
      response: GrievanceSubmitResponse;
      storageSaved: boolean;
    }
  | {
      outcome: 'REPLAYED_ACCESS_VALID';
      grievanceId: string;
      response: GrievanceReplayResponse;
      ticket: CitizenTicket;
    }
  | {
      outcome: 'REPLAYED_NEEDS_RECOVERY';
      grievanceId: string;
      response: GrievanceReplayResponse;
      verifyErrorKind?: string;
    }
  | { outcome: 'LOCKED' }
  | { outcome: 'E05_DISABLED'; capability: 'disabled' }
  | { outcome: 'E05_UNVERIFIED'; capability: 'unknown' }
  | { outcome: 'E05_ORIGIN_UNPROTECTED' }
  | { outcome: 'CONFLICT'; errorKind: 'conflict' }
  | { outcome: 'FAILED'; status: PendingSubmissionStatus; errorKind: string };

export async function retryPendingSubmission(
  client: AxiomApiClient,
  record: PendingSubmissionRecord,
  action: PendingAction = 'send'
): Promise<RetrySubmissionOutcome> {
  const key = record.idempotencyKey;
  if (activeKeys.has(key)) {
    return { outcome: 'LOCKED' };
  }
  if (!client.getExtensionFlags().E05) {
    return { outcome: 'E05_DISABLED', capability: 'disabled' };
  }
  // Never retry blindly when backend E05 support is already known to be disabled.
  if (action === 'send' && record.lastErrorKind === 'e05_disabled') {
    return { outcome: 'E05_DISABLED', capability: 'disabled' };
  }

  const origin = client.getBaseUrl();
  const prevStatus: PendingSubmissionStatus =
    record.status === 'IN_FLIGHT' || record.status === 'PENDING_SEND'
      ? 'UNCERTAIN'
      : record.status;

  // CRITICAL (Part 8): If a request may ALREADY have left the device (`UNCERTAIN`),
  // current backend E05=ON alone does NOT prove the original attempt was recorded in
  // `idempotency_keys`. Fail closed unless the ORIGINAL send was verified protected.
  if (prevStatus === 'UNCERTAIN' && record.originalAttemptProtected !== true) {
    await savePendingSubmission(origin, {
      ...record,
      origin,
      status: 'UNCERTAIN',
      lastErrorKind: 'e05_origin_unprotected',
      updatedAt: new Date().toISOString(),
      lastAttemptAt: new Date().toISOString(),
    }).catch(() => {});
    return { outcome: 'E05_ORIGIN_UNPROTECTED' };
  }

  if (prevStatus !== 'WAITING_CONNECTIVITY' && prevStatus !== 'UNCERTAIN') {
    return { outcome: 'LOCKED' };
  }
  if (action === 'send' && record.lastErrorKind === 'e05_unverified') {
    return { outcome: 'E05_UNVERIFIED', capability: 'unknown' };
  }

  activeKeys.add(key);
  try {
    // Always verify live backend E05 capability before sending/re-sending POST /api/grievances.
    const capability = await probeBackendE05Support(client);
    if (capability === 'disabled') {
      await savePendingSubmission(origin, {
        ...record,
        origin,
        status: prevStatus,
        lastErrorKind: 'e05_disabled',
        updatedAt: new Date().toISOString(),
        lastAttemptAt: new Date().toISOString(),
      }).catch(() => {});
      return { outcome: 'E05_DISABLED', capability: 'disabled' };
    }
    if (capability === 'unknown') {
      await savePendingSubmission(origin, {
        ...record,
        origin,
        status: prevStatus,
        lastErrorKind: 'e05_unverified',
        updatedAt: new Date().toISOString(),
        lastAttemptAt: new Date().toISOString(),
      }).catch(() => {});
      return { outcome: 'E05_UNVERIFIED', capability: 'unknown' };
    }

    if (action === 'check') {
      // Checking availability never dispatches a complaint or upgrades the original attempt.
      try {
        await savePendingSubmission(origin, {
          ...record, status: prevStatus, lastErrorKind: '', updatedAt: new Date().toISOString(),
        });
        return { outcome: 'READY' };
      } catch {
        return { outcome: 'FAILED', status: prevStatus, errorKind: 'storage' };
      }
    }

    // Every write after dispatch must retain the same evidence as the API client's
    // IN_FLIGHT record, even when the first send is from an offline queue.
    record = { ...record, originalAttemptProtected: true };
    const res = await client.submitGrievanceSafe(record.payload, {
      idempotencyKey: record.idempotencyKey,
      recoveryNonce: record.recoveryNonce,
      createdAt: record.createdAt,
      retry: true,
      e05Enabled: true,
      originalAttemptProtected: true,
      timeoutMs: 25000,
    });

    if (res.outcome === 'CREATED') {
      const gid = res.data.grievance_id;
      if (res.storageSaved) {
        await removePendingSubmission(origin, key).catch(() => {});
      } else {
        await savePendingSubmission(origin, {
          ...record,
          origin,
          status: 'NEEDS_RECOVERY',
          grievanceId: gid,
          lastErrorKind: 'storage_failed',
          updatedAt: new Date().toISOString(),
        }).catch(() => {});
      }
      return {
        outcome: 'CREATED',
        grievanceId: gid,
        response: res.data as GrievanceSubmitResponse,
        storageSaved: res.storageSaved,
      };
    }

    // HTTP 200 REPLAYED — preserve existing valid token before ever rotating via `/recover`!
    const replayData = res.data as GrievanceReplayResponse;
    const gid = replayData.grievance_id;
    const check = await verifyExistingTicketAccess(client, gid);
    if (check.state === 'valid') {
      await removePendingSubmission(origin, key).catch(() => {});
      return {
        outcome: 'REPLAYED_ACCESS_VALID',
        grievanceId: gid,
        response: replayData,
        ticket: check.ticket,
      };
    }

    const updatedRec: PendingSubmissionRecord = {
      ...record,
      origin,
      status: 'NEEDS_RECOVERY',
      grievanceId: gid,
      updatedAt: new Date().toISOString(),
      ...(check.state === 'unknown' ? { lastErrorKind: check.errorKind } : { lastErrorKind: '' }),
    };
    await savePendingSubmission(origin, updatedRec).catch(() => {});
    return {
      outcome: 'REPLAYED_NEEDS_RECOVERY',
      grievanceId: gid,
      response: replayData,
      ...(check.state === 'unknown' ? { verifyErrorKind: check.errorKind } : {}),
    };
  } catch (err) {
    const nowIso = new Date().toISOString();
    if (err instanceof ApiError && err.status === 409) {
      await savePendingSubmission(origin, {
        ...record,
        origin,
        status: 'CONFLICT',
        lastErrorKind: 'conflict',
        updatedAt: nowIso,
        lastAttemptAt: nowIso,
      }).catch(() => {});
      return { outcome: 'CONFLICT', errorKind: 'conflict' };
    }

    // Never downgrade an UNCERTAIN outcome back to WAITING_CONNECTIVITY.
    let nextStatus: PendingSubmissionStatus = 'UNCERTAIN';
    let errorKind = 'network';
    if (err instanceof ApiError) {
      if (err.kind === 'offline') {
        nextStatus = prevStatus === 'WAITING_CONNECTIVITY' ? 'WAITING_CONNECTIVITY' : 'UNCERTAIN';
        errorKind = 'offline';
      } else if (err.status === 429) {
        nextStatus = prevStatus === 'WAITING_CONNECTIVITY' ? 'WAITING_CONNECTIVITY' : 'UNCERTAIN';
        errorKind = 'rate_limit';
      } else if (err.status === 400) {
        nextStatus = prevStatus === 'WAITING_CONNECTIVITY' ? 'WAITING_CONNECTIVITY' : 'UNCERTAIN';
        errorKind = 'validation';
      } else if (err.status === 404 && err.extensionDisabled) {
        nextStatus = prevStatus;
        errorKind = 'e05_disabled';
      } else {
        nextStatus = 'UNCERTAIN';
        errorKind = err.kind;
      }
    }

    await savePendingSubmission(origin, {
      ...record,
      origin,
      status: nextStatus,
      lastErrorKind: errorKind,
      updatedAt: nowIso,
      lastAttemptAt: nowIso,
    }).catch(() => {});
    return { outcome: 'FAILED', status: nextStatus, errorKind };
  } finally {
    activeKeys.delete(key);
  }
}

export type RecoverAccessOutcome =
  | { outcome: 'EXISTING_TOKEN_VALID'; grievanceId: string; ticket: CitizenTicket }
  | { outcome: 'RECOVERED'; grievanceId: string; ticket: CitizenTicket }
  | { outcome: 'LOCKED' }
  | { outcome: 'FAILED'; errorKind: string; grievanceId?: string };

/**
 * Safe C12 access recovery:
 * 1. Serialized per idempotencyKey (prevents simultaneous token rotations).
 * 2. Checks existing saved token first; skips `/recover` if already valid (zero unnecessary rotation).
 * 3. Does NOT rotate on transient network failure while checking existing token.
 * 4. Calls `POST /api/governance/recover` with `{ persist: false }`.
 * 5. Persists replacement token securely FIRST, verifies `GET /api/grievances/{id}`,
 *    and ONLY clears pending recovery record after both succeed!
 */
export async function recoverPendingTicketAccess(
  client: AxiomApiClient,
  record: PendingSubmissionRecord
): Promise<RecoverAccessOutcome> {
  const key = record.idempotencyKey;
  if (activeKeys.has(key)) {
    return { outcome: 'LOCKED' };
  }

  const origin = client.getBaseUrl();
  activeKeys.add(key);

  const persistError = async (errorKind: string, grievanceId?: string) => {
    const next: PendingSubmissionRecord = {
      ...record,
      origin,
      status: 'NEEDS_RECOVERY',
      lastErrorKind: errorKind,
      updatedAt: new Date().toISOString(),
      lastAttemptAt: new Date().toISOString(),
      ...(grievanceId ?? record.grievanceId
        ? { grievanceId: grievanceId ?? record.grievanceId }
        : {}),
    };
    await savePendingSubmission(origin, next).catch(() => {});
  };

  try {
    // Guard 1: Check existing valid token first so we NEVER unnecessarily rotate it.
    if (record.grievanceId) {
      const check = await verifyExistingTicketAccess(client, record.grievanceId);
      if (check.state === 'valid') {
        await removePendingSubmission(origin, key).catch(() => {});
        return {
          outcome: 'EXISTING_TOKEN_VALID',
          grievanceId: record.grievanceId,
          ticket: check.ticket,
        };
      }
      if (check.state === 'unknown') {
        await persistError(check.errorKind, record.grievanceId);
        return {
          outcome: 'FAILED',
          errorKind: check.errorKind,
          grievanceId: record.grievanceId,
        };
      }
    }

    // Guard 2: Perform token-rotating recovery without prematurely clearing pending state.
    const recovered = await client.recoverTicketAccess(
      record.idempotencyKey,
      record.recoveryNonce,
      { persist: false, timeoutMs: 25000 }
    );
    const gid = recovered.grievance_id;
    const newToken = recovered.access_token;

    if (!gid || !newToken) {
      await persistError('interrupted', record.grievanceId);
      return { outcome: 'FAILED', errorKind: 'interrupted' };
    }

    // Step 3: Persist replacement token securely BEFORE clearing pending recovery record.
    try {
      await saveTicketToken(origin, gid, newToken);
    } catch {
      safeLog('warn', 'storage', { event: 'recovery_token_persist_failed' });
      await persistError('storage_failed', gid);
      return { outcome: 'FAILED', errorKind: 'storage_failed', grievanceId: gid };
    }

    // Step 4: Verify access with the newly persisted token.
    try {
      const verifyRes = await client.getCitizenTicket(gid);
      await removePendingSubmission(origin, key).catch(() => {});
      return {
        outcome: 'RECOVERED',
        grievanceId: gid,
        ticket: verifyRes.data,
      };
    } catch (verifyErr) {
      const kind =
        verifyErr instanceof ApiError
          ? verifyErr.status === 401 || verifyErr.status === 403
            ? 'verify_rejected'
            : verifyErr.kind
          : 'verify_failed';
      await persistError(kind, gid);
      return { outcome: 'FAILED', errorKind: kind, grievanceId: gid };
    }
  } catch (err) {
    let errorKind = 'interrupted';
    if (err instanceof ApiError) {
      if (err.kind === 'offline') errorKind = 'offline';
      else if (err.status === 403) errorKind = 'invalid_nonce';
      else if (err.status === 404 && err.extensionDisabled) errorKind = 'e05_disabled';
      else if (err.status === 404) errorKind = 'e05_disabled';
      else if (err.status === 503) errorKind = 'service_unavailable';
      else if (err.status === 400) errorKind = 'invalid_nonce';
      else if (err.kind === 'timeout' || err.kind === 'network') errorKind = 'interrupted';
      else errorKind = err.kind;
    }
    await persistError(errorKind, record.grievanceId);
    return {
      outcome: 'FAILED',
      errorKind,
      ...(record.grievanceId ? { grievanceId: record.grievanceId } : {}),
    };
  } finally {
    activeKeys.delete(key);
  }
}

export function isRiskyPendingDiscard(status: PendingSubmissionStatus): boolean {
  return (
    status === 'UNCERTAIN' ||
    status === 'IN_FLIGHT' ||
    status === 'PENDING_SEND' ||
    status === 'NEEDS_RECOVERY' ||
    status === 'CONFLICT'
  );
}
