import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { AxiomApiClient } from '../../api/client';
import { ApiError } from '../../api/errors';
import type {
  CitizenTicket,
  GrievanceReplayResponse,
  GrievanceSubmitRequest,
  GrievanceSubmitResponse,
  RecoverAccessResponse,
} from '../../api/types';
import { getCitizenStrings } from '../../i18n/citizen';
import * as storage from '../../storage/secureStorage';
import {
  loadActionablePendingSubmissions,
  normalizePendingAfterRestart,
  probeBackendE05Support,
  queueOfflinePendingSubmission,
  recoverPendingTicketAccess,
  retryPendingSubmission,
} from '../pendingQueue';
import { PendingSubmissionsScreen } from '../PendingSubmissionsScreen';
import { CitizenApp } from '../CitizenApp';

const ORIGIN_A = 'http://127.0.0.1:5050';
const ORIGIN_B = 'http://10.0.2.2:5050';

const BASE_FLAGS = {
  E01: false,
  E02: false,
  E03: false,
  E04: false,
  E05: true,
  E06: false,
  E07: false,
};

const SAMPLE_PAYLOAD: GrievanceSubmitRequest = {
  raw_text: 'Broken water pipe near Nanded Railway Station.',
  normalized_english: 'Broken water pipe near Nanded Railway Station.',
  language: 'en',
  broad_location_taluka: 'Nanded',
  broad_location_locality: 'Station Road',
};

function makeTicket(id: string, status = 'In Progress'): CitizenTicket {
  return {
    grievance_id: id,
    status,
    priority: 'NORMAL',
    category_id: 'CAT-01',
    category: 'Water Supply',
    subcategory: 'Pipeline Leak',
    department_id: 'DEPT-01',
    department_name: 'Water Department',
    broad_location_taluka: 'Nanded',
    broad_location_locality: 'Station Road',
    raw_text: SAMPLE_PAYLOAD.raw_text,
    normalized_text: SAMPLE_PAYLOAD.normalized_english,
    masked_text: SAMPLE_PAYLOAD.normalized_english,
    ai_summary: SAMPLE_PAYLOAD.normalized_english,
    resolution_text: null,
    citizen_feedback: null,
    disputed: 0,
    sla_days: 5,
    due_date: '2027-01-05',
    submission_date: '2026-12-30',
    submitted_at: '2026-12-30T10:00:00+05:30',
    resolution_date: null,
    resolved_at: null,
    notifications: [],
    allowed_citizen_transitions: [],
  };
}

function makeCreated(id: string, token = 'tok-fresh-secret-123'): GrievanceSubmitResponse {
  return {
    grievance_id: id,
    access_token: token,
    status: 'In Progress',
    decision: 'AUTO_ASSIGN',
    triage_pending: false,
    category: {
      category_id: 'CAT-01',
      category: 'Water Supply',
      subcategory: 'Pipeline Leak',
      sla_days: 5,
    },
    department: {
      department_id: 'DEPT-01',
      department_name: 'Water Department',
    },
    priority: 'NORMAL',
    due_date: '2027-01-05',
    sla: { due_date: '2027-01-05' },
    duplicate_detected: false,
    grounding_count: 1,
    masked_text: SAMPLE_PAYLOAD.normalized_english,
    ai_summary: SAMPLE_PAYLOAD.normalized_english,
    resolution_text: null,
    allowed_citizen_transitions: [],
    timings: {},
  };
}

function makeReplay(id: string, idemKey: string): GrievanceReplayResponse {
  return {
    grievance_id: id,
    status: 'In Progress',
    review_queue: null,
    department_id: 'DEPT-01',
    due_date: '2027-01-05',
    idempotency_key: idemKey,
    replayed: true,
  };
}

function makeClient(e05 = true, baseUrl = ORIGIN_A): AxiomApiClient {
  return new AxiomApiClient({
    baseUrl,
    devMode: true,
    extensionFlags: { ...BASE_FLAGS, E05: e05 },
  });
}

function mockProbeSupported(client: AxiomApiClient) {
  return vi.spyOn(client, 'request').mockRejectedValue(
    new ApiError({
      kind: 'http',
      status: 400,
      message: 'idempotency_key and recovery_nonce are required.',
    })
  );
}

beforeEach(() => {
  vi.restoreAllMocks();
  storage.__resetStorageForTests();
});

describe('M5.1 E05 pending queue & restart normalization', () => {
  it('normalizes IN_FLIGHT and legacy PENDING_SEND records to UNCERTAIN after restart', async () => {
    await storage.savePendingSubmission(ORIGIN_A, {
      idempotencyKey: 'idem-inflight-1',
      recoveryNonce: 'nonce-1',
      payload: SAMPLE_PAYLOAD,
      origin: ORIGIN_A,
      createdAt: '2026-12-30T10:00:00Z',
      status: 'IN_FLIGHT',
    });
    await storage.savePendingSubmission(ORIGIN_A, {
      idempotencyKey: 'idem-legacy-2',
      recoveryNonce: 'nonce-2',
      payload: SAMPLE_PAYLOAD,
      origin: ORIGIN_A,
      createdAt: '2026-12-30T11:00:00Z',
      status: 'PENDING_SEND',
    });

    const loaded = await loadActionablePendingSubmissions(ORIGIN_A);
    expect(loaded).toHaveLength(2);
    expect(loaded[0]?.idempotencyKey).toBe('idem-legacy-2');
    expect(loaded[0]?.status).toBe('UNCERTAIN');
    expect(loaded[1]?.status).toBe('UNCERTAIN');

    const pure = normalizePendingAfterRestart([
      {
        idempotencyKey: 'idem-ok',
        recoveryNonce: 'n',
        payload: SAMPLE_PAYLOAD,
        createdAt: '2026-12-30T09:00:00Z',
        status: 'WAITING_CONNECTIVITY',
      },
    ]);
    expect(pure[0]?.status).toBe('WAITING_CONNECTIVITY');
  });

  it('queues offline submission locally and isolates records by backend origin', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const rec = await queueOfflinePendingSubmission(ORIGIN_A, SAMPLE_PAYLOAD, {
      idempotencyKey: 'idem-offline-1',
      recoveryNonce: 'nonce-offline-1',
    });
    expect(rec.status).toBe('WAITING_CONNECTIVITY');
    expect(rec.origin).toBe(ORIGIN_A);
    // Strictly never calls unauthenticated server-side draft endpoints.
    expect(fetchSpy).not.toHaveBeenCalled();

    expect(await loadActionablePendingSubmissions(ORIGIN_A)).toHaveLength(1);
    expect(await loadActionablePendingSubmissions(ORIGIN_B)).toHaveLength(0);
  });
});

describe('M5.1 E05 idempotent retry & conflict handling', () => {
  it('separates supported, disabled, and unknown backend E05 capability and blocks unsafe retries', async () => {
    const client = makeClient(true);
    const reqSpy = vi.spyOn(client, 'request');
    const submitSpy = vi.spyOn(client, 'submitGrievanceSafe');

    // Supported: backend validates empty body with 400 mentioning idempotency_key/recovery_nonce.
    reqSpy.mockRejectedValueOnce(
      new ApiError({
        kind: 'http',
        status: 400,
        message: 'idempotency_key and recovery_nonce are required.',
      })
    );
    expect(await probeBackendE05Support(client)).toBe('supported');

    // Known-disabled: 404 with extensionDisabled=true OR 503.
    reqSpy.mockRejectedValueOnce(
      new ApiError({
        kind: 'http',
        status: 404,
        message: 'E05 offline resilience extension is disabled.',
        extensionDisabled: true,
      })
    );
    expect(await probeBackendE05Support(client)).toBe('disabled');

    // Unknown: generic 404, 500, or timeout fails closed.
    reqSpy.mockRejectedValueOnce(new ApiError({ kind: 'http', status: 500, message: 'Boom' }));
    expect(await probeBackendE05Support(client)).toBe('unknown');

    // Drop-after-commit scenario with mobile E05=true & backend E05=false:
    // MUST preserve UNCERTAIN record and NEVER re-send POST /api/grievances!
    const rec = await queueOfflinePendingSubmission(ORIGIN_A, SAMPLE_PAYLOAD, {
      idempotencyKey: 'idem-be-off',
      recoveryNonce: 'nonce-be-off',
    });
    await storage.savePendingSubmission(ORIGIN_A, {
      ...rec,
      status: 'IN_FLIGHT',
      originalAttemptProtected: true,
    });
    const restarted = (await loadActionablePendingSubmissions(ORIGIN_A))[0]!;
    expect(restarted.status).toBe('UNCERTAIN');

    reqSpy.mockRejectedValueOnce(
      new ApiError({
        kind: 'http',
        status: 404,
        message: 'E05 offline resilience extension is disabled.',
        extensionDisabled: true,
      })
    );
    const disabledOut = await retryPendingSubmission(client, restarted);
    expect(disabledOut).toEqual({ outcome: 'E05_DISABLED', capability: 'disabled' });
    expect(submitSpy).not.toHaveBeenCalled();
    const afterDisabled = await storage.getPendingSubmission(ORIGIN_A, 'idem-be-off');
    expect(afterDisabled?.status).toBe('UNCERTAIN');
    expect(afterDisabled?.lastErrorKind).toBe('e05_disabled');

    // Unknown backend state also blocks retry & keeps record intact with distinct lastErrorKind.
    const recUnk = await queueOfflinePendingSubmission(ORIGIN_A, SAMPLE_PAYLOAD, {
      idempotencyKey: 'idem-be-unk',
      recoveryNonce: 'nonce-be-unk',
    });
    await storage.savePendingSubmission(ORIGIN_A, {
      ...recUnk,
      status: 'UNCERTAIN',
      originalAttemptProtected: true,
    });
    reqSpy.mockRejectedValueOnce(new ApiError({ kind: 'timeout', message: 'Probe timed out' }));
    const unkOut = await retryPendingSubmission(client, {
      ...recUnk,
      status: 'UNCERTAIN',
      originalAttemptProtected: true,
    });
    expect(unkOut).toEqual({ outcome: 'E05_UNVERIFIED', capability: 'unknown' });
    expect(submitSpy).not.toHaveBeenCalled();
    const afterUnk = await storage.getPendingSubmission(ORIGIN_A, 'idem-be-unk');
    expect(afterUnk?.status).toBe('UNCERTAIN');
    expect(afterUnk?.lastErrorKind).toBe('e05_unverified');
  });

  it('reuses exact immutable key/nonce/payload on retry and clears record after 201 + token save', async () => {
    const client = makeClient(true);
    mockProbeSupported(client);
    const rec = await queueOfflinePendingSubmission(ORIGIN_A, SAMPLE_PAYLOAD, {
      idempotencyKey: 'idem-retry-1',
      recoveryNonce: 'nonce-retry-1',
    });

    const submitSpy = vi.spyOn(client, 'submitGrievanceSafe').mockResolvedValue({
      status: 201,
      outcome: 'CREATED',
      data: makeCreated('GRV-00901'),
      idempotencyKey: rec.idempotencyKey,
      recoveryNonce: rec.recoveryNonce,
      storageSaved: true,
    });

    const res = await retryPendingSubmission(client, rec);
    expect(res.outcome).toBe('CREATED');
    expect(submitSpy).toHaveBeenCalledWith(
      rec.payload,
      expect.objectContaining({
        idempotencyKey: 'idem-retry-1',
        recoveryNonce: 'nonce-retry-1',
        createdAt: rec.createdAt,
        retry: true,
        e05Enabled: true,
      })
    );
    expect(await loadActionablePendingSubmissions(ORIGIN_A)).toHaveLength(0);
  });

  it('keeps record as NEEDS_RECOVERY on 201 if local token persistence fails (no duplicate resubmit)', async () => {
    const client = makeClient(true);
    mockProbeSupported(client);
    const rec = await queueOfflinePendingSubmission(ORIGIN_A, SAMPLE_PAYLOAD, {
      idempotencyKey: 'idem-store-fail',
      recoveryNonce: 'nonce-store-fail',
    });

    vi.spyOn(client, 'submitGrievanceSafe').mockResolvedValue({
      status: 201,
      outcome: 'CREATED',
      data: makeCreated('GRV-00902'),
      idempotencyKey: rec.idempotencyKey,
      recoveryNonce: rec.recoveryNonce,
      storageSaved: false,
    });

    const res = await retryPendingSubmission(client, rec);
    expect(res.outcome).toBe('CREATED');
    const pending = await loadActionablePendingSubmissions(ORIGIN_A);
    expect(pending).toHaveLength(1);
    expect(pending[0]?.status).toBe('NEEDS_RECOVERY');
    expect(pending[0]?.grievanceId).toBe('GRV-00902');
    expect(pending[0]?.lastErrorKind).toBe('storage_failed');
  });

  it('marks HTTP 409 CONFLICT without generating a new idempotency key', async () => {
    const client = makeClient(true);
    mockProbeSupported(client);
    const rec = await queueOfflinePendingSubmission(ORIGIN_A, SAMPLE_PAYLOAD, {
      idempotencyKey: 'idem-conflict-1',
      recoveryNonce: 'nonce-conflict-1',
    });

    vi.spyOn(client, 'submitGrievanceSafe').mockRejectedValue(
      new ApiError({ kind: 'http', status: 409, message: 'Conflict' })
    );

    const res = await retryPendingSubmission(client, rec);
    expect(res.outcome).toBe('CONFLICT');
    const pending = await loadActionablePendingSubmissions(ORIGIN_A);
    expect(pending).toHaveLength(1);
    expect(pending[0]?.idempotencyKey).toBe('idem-conflict-1');
    expect(pending[0]?.status).toBe('CONFLICT');
  });

  it('never downgrades UNCERTAIN back to WAITING_CONNECTIVITY on offline retry', async () => {
    const client = makeClient(true);
    mockProbeSupported(client);
    const rec: storage.PendingSubmissionRecord = {
      idempotencyKey: 'idem-uncertain-1',
      recoveryNonce: 'nonce-uncertain-1',
      payload: SAMPLE_PAYLOAD,
      origin: ORIGIN_A,
      createdAt: '2026-12-30T10:00:00Z',
      status: 'UNCERTAIN',
      originalAttemptProtected: true,
    };
    await storage.savePendingSubmission(ORIGIN_A, rec);

    vi.spyOn(client, 'submitGrievanceSafe').mockRejectedValue(
      new ApiError({ kind: 'offline', message: 'Offline' })
    );

    const res = await retryPendingSubmission(client, rec);
    expect(res.outcome).toBe('FAILED');
    if (res.outcome === 'FAILED') {
      expect(res.status).toBe('UNCERTAIN');
    }
    const pending = await loadActionablePendingSubmissions(ORIGIN_A);
    expect(pending[0]?.status).toBe('UNCERTAIN');
  });

  it('blocks duplicate retry across backend E05 OFF->ON transition when original attempt was unprotected (Part 8)', async () => {
    const client = makeClient(true);
    const submitSpy = vi.spyOn(client, 'submitGrievanceSafe');

    // t0: Original submission committed while backend E05 was OFF, response dropped.
    const rec: storage.PendingSubmissionRecord = {
      idempotencyKey: 'idem-off-to-on',
      recoveryNonce: 'nonce-off-to-on',
      payload: SAMPLE_PAYLOAD,
      origin: ORIGIN_A,
      createdAt: '2026-12-30T10:00:00Z',
      status: 'UNCERTAIN',
      originalAttemptProtected: false,
    };
    await storage.savePendingSubmission(ORIGIN_A, rec);

    // t1: Backend E05 is NOW enabled on the same database.
    mockProbeSupported(client);

    // t2: Retry MUST fail closed immediately and NEVER call POST /api/grievances.
    const out = await retryPendingSubmission(client, rec);
    expect(out).toEqual({ outcome: 'E05_ORIGIN_UNPROTECTED' });
    expect(submitSpy).not.toHaveBeenCalled();
    const after = await storage.getPendingSubmission(ORIGIN_A, 'idem-off-to-on');
    expect(after?.status).toBe('UNCERTAIN');
    expect(after?.lastErrorKind).toBe('e05_origin_unprotected');
    expect(after?.originalAttemptProtected).toBe(false);

    // Legacy UNCERTAIN records missing originalAttemptProtected MUST also fail closed.
    const legacyRec: storage.PendingSubmissionRecord = {
      idempotencyKey: 'idem-legacy-uncertain',
      recoveryNonce: 'nonce-legacy-uncertain',
      payload: SAMPLE_PAYLOAD,
      origin: ORIGIN_A,
      createdAt: '2026-12-30T09:00:00Z',
      status: 'UNCERTAIN',
    };
    await storage.savePendingSubmission(ORIGIN_A, legacyRec);
    expect((await retryPendingSubmission(client, legacyRec, 'check')).outcome)
      .toBe('E05_ORIGIN_UNPROTECTED');
    expect(client.request).not.toHaveBeenCalled();
    const legacyOut = await retryPendingSubmission(client, legacyRec);
    expect(legacyOut).toEqual({ outcome: 'E05_ORIGIN_UNPROTECTED' });
    expect(submitSpy).not.toHaveBeenCalled();

    // UI must hide Retry safely and offer Check My Tickets with honest guidance.
    const s = getCitizenStrings('en');
    render(
      <PendingSubmissionsScreen
        records={[after!]}
        e05Enabled
        connected
        storageMode="android-keystore"
        busyKey={null}
        feedbackBanner={null}
        interfaceLang="en"
        strings={s}
        onRetry={vi.fn()}
        onRecover={vi.fn()}
        onDiscard={vi.fn()}
        onViewTicket={vi.fn()}
        onCheckMyTickets={vi.fn()}
        onNewComplaint={vi.fn()}
      />
    );
    expect(screen.queryByRole('button', { name: s.pendingRetryBtn })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: s.pendingCheckTicketsBtn })).toBeInTheDocument();
    expect(screen.getByText(s.pendingErrOriginUnprotected)).toBeInTheDocument();
  });

  it('blocks retry when E05 is disabled and prevents concurrent retries for the same key', async () => {
    const rec = await queueOfflinePendingSubmission(ORIGIN_A, SAMPLE_PAYLOAD, {
      idempotencyKey: 'idem-lock-1',
      recoveryNonce: 'nonce-lock-1',
    });
    expect((await retryPendingSubmission(makeClient(false), rec)).outcome).toBe('E05_DISABLED');

    const client = makeClient(true);
    mockProbeSupported(client);
    let resolveSubmit!: () => void;
    vi.spyOn(client, 'submitGrievanceSafe').mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveSubmit = () =>
            resolve({
              status: 201,
              outcome: 'CREATED',
              data: makeCreated('GRV-00903'),
              idempotencyKey: rec.idempotencyKey,
              recoveryNonce: rec.recoveryNonce,
              storageSaved: true,
            });
        })
    );

    const first = retryPendingSubmission(client, rec);
    const second = await retryPendingSubmission(client, rec);
    expect(second.outcome).toBe('LOCKED');
    await waitFor(() => {
      expect(typeof resolveSubmit).toBe('function');
    });
    resolveSubmit();
    expect((await first).outcome).toBe('CREATED');
  });

  it('preserves existing valid token on HTTP 200 replay with ZERO /recover rotation', async () => {
    const client = makeClient(true);
    mockProbeSupported(client);
    await storage.saveTicketToken(ORIGIN_A, 'GRV-00904', 'tok-existing-valid');
    const rec = await queueOfflinePendingSubmission(ORIGIN_A, SAMPLE_PAYLOAD, {
      idempotencyKey: 'idem-replay-valid',
      recoveryNonce: 'nonce-replay-valid',
    });

    vi.spyOn(client, 'submitGrievanceSafe').mockResolvedValue({
      status: 200,
      outcome: 'REPLAYED',
      data: makeReplay('GRV-00904', rec.idempotencyKey),
      idempotencyKey: rec.idempotencyKey,
      recoveryNonce: rec.recoveryNonce,
      storageSaved: true,
    });
    vi.spyOn(client, 'getCitizenTicket').mockResolvedValue({
      status: 200,
      data: makeTicket('GRV-00904'),
      headers: {},
    });
    const recoverSpy = vi.spyOn(client, 'recoverTicketAccess');

    const res = await retryPendingSubmission(client, rec);
    expect(res.outcome).toBe('REPLAYED_ACCESS_VALID');
    expect(recoverSpy).not.toHaveBeenCalled();
    expect(await storage.getTicketToken(ORIGIN_A, 'GRV-00904')).toBe('tok-existing-valid');
    expect(await loadActionablePendingSubmissions(ORIGIN_A)).toHaveLength(0);
  });
});

describe('M5.1 C12 non-destructive ticket access recovery', () => {
  it('skips /recover when existing token is valid or verification hits transient network error', async () => {
    const client = makeClient(true);
    await storage.saveTicketToken(ORIGIN_A, 'GRV-00910', 'tok-keep-me');
    const rec: storage.PendingSubmissionRecord = {
      idempotencyKey: 'idem-rec-keep',
      recoveryNonce: 'nonce-rec-keep',
      payload: SAMPLE_PAYLOAD,
      origin: ORIGIN_A,
      createdAt: '2026-12-30T10:00:00Z',
      status: 'NEEDS_RECOVERY',
      grievanceId: 'GRV-00910',
    };
    await storage.savePendingSubmission(ORIGIN_A, rec);

    const recoverSpy = vi.spyOn(client, 'recoverTicketAccess');
    const getSpy = vi.spyOn(client, 'getCitizenTicket').mockRejectedValueOnce(
      new ApiError({ kind: 'timeout', message: 'Temporary timeout' })
    );

    const transient = await recoverPendingTicketAccess(client, rec);
    expect(transient.outcome).toBe('FAILED');
    expect(recoverSpy).not.toHaveBeenCalled();

    getSpy.mockResolvedValueOnce({ status: 200, data: makeTicket('GRV-00910'), headers: {} });
    const valid = await recoverPendingTicketAccess(client, rec);
    expect(valid.outcome).toBe('EXISTING_TOKEN_VALID');
    expect(recoverSpy).not.toHaveBeenCalled();
    expect(await storage.getTicketToken(ORIGIN_A, 'GRV-00910')).toBe('tok-keep-me');
    expect(await loadActionablePendingSubmissions(ORIGIN_A)).toHaveLength(0);
  });

  it('recovers missing token, persists replacement BEFORE verifying & clearing, and prevents concurrent rotations', async () => {
    const client = makeClient(true);
    const rec: storage.PendingSubmissionRecord = {
      idempotencyKey: 'idem-rec-rotate',
      recoveryNonce: 'nonce-rec-rotate',
      payload: SAMPLE_PAYLOAD,
      origin: ORIGIN_A,
      createdAt: '2026-12-30T10:00:00Z',
      status: 'NEEDS_RECOVERY',
      grievanceId: 'GRV-00911',
    };
    await storage.savePendingSubmission(ORIGIN_A, rec);

    let resolveRecover!: (val: RecoverAccessResponse) => void;
    const recoverSpy = vi.spyOn(client, 'recoverTicketAccess').mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveRecover = resolve;
        })
    );
    vi.spyOn(client, 'getCitizenTicket').mockImplementation(async (id) => {
      // Token must ALREADY be persisted before verification GET runs.
      const saved = await storage.getTicketToken(ORIGIN_A, id);
      expect(saved).toBe('tok-rotated-new');
      return { status: 200, data: makeTicket(id), headers: {} };
    });

    const first = recoverPendingTicketAccess(client, rec);
    const second = await recoverPendingTicketAccess(client, rec);
    expect(second.outcome).toBe('LOCKED');
    await waitFor(() => {
      expect(recoverSpy).toHaveBeenCalledTimes(1);
    });
    expect(recoverSpy).toHaveBeenCalledWith('idem-rec-rotate', 'nonce-rec-rotate', {
      persist: false,
      timeoutMs: 25000,
    });

    resolveRecover({ grievance_id: 'GRV-00911', access_token: 'tok-rotated-new' });
    const done = await first;
    expect(done.outcome).toBe('RECOVERED');
    expect(await storage.getTicketToken(ORIGIN_A, 'GRV-00911')).toBe('tok-rotated-new');
    expect(await loadActionablePendingSubmissions(ORIGIN_A)).toHaveLength(0);
  });

  it('keeps pending recovery record on 403 invalid nonce, 404 disabled, 503 unavailable, interrupted response, or storage failure', async () => {
    const client = makeClient(true);
    const makeRec = (k: string): storage.PendingSubmissionRecord => ({
      idempotencyKey: k,
      recoveryNonce: `nonce-${k}`,
      payload: SAMPLE_PAYLOAD,
      origin: ORIGIN_A,
      createdAt: '2026-12-30T10:00:00Z',
      status: 'NEEDS_RECOVERY',
    });

    const cases: Array<[string, ApiError, string]> = [
      ['idem-403', new ApiError({ kind: 'http', status: 403, message: 'Bad nonce' }), 'invalid_nonce'],
      ['idem-404', new ApiError({ kind: 'http', status: 404, message: 'Disabled', extensionDisabled: true }), 'e05_disabled'],
      ['idem-503', new ApiError({ kind: 'http', status: 503, message: 'Unavailable' }), 'service_unavailable'],
      ['idem-net', new ApiError({ kind: 'timeout', message: 'Interrupted' }), 'interrupted'],
    ];

    for (const [key, err, expectedKind] of cases) {
      const rec = makeRec(key);
      await storage.savePendingSubmission(ORIGIN_A, rec);
      vi.spyOn(client, 'recoverTicketAccess').mockRejectedValueOnce(err);
      const res = await recoverPendingTicketAccess(client, rec);
      expect(res.outcome).toBe('FAILED');
      if (res.outcome === 'FAILED') expect(res.errorKind).toBe(expectedKind);
      expect(await storage.getPendingSubmission(ORIGIN_A, key)).not.toBeNull();
    }

    // Secure storage write failure after /recover returns token: MUST keep pending record.
    const storeRec = makeRec('idem-save-err');
    await storage.savePendingSubmission(ORIGIN_A, storeRec);
    vi.spyOn(client, 'recoverTicketAccess').mockResolvedValueOnce({
      grievance_id: 'GRV-00920',
      access_token: 'tok-should-not-leak',
    });
    vi.spyOn(storage, 'saveTicketToken').mockRejectedValueOnce(new Error('Keystore locked'));
    const saveFail = await recoverPendingTicketAccess(client, storeRec);
    expect(saveFail.outcome).toBe('FAILED');
    if (saveFail.outcome === 'FAILED') expect(saveFail.errorKind).toBe('storage_failed');
    const kept = await storage.getPendingSubmission(ORIGIN_A, 'idem-save-err');
    expect(kept?.grievanceId).toBe('GRV-00920');
    expect(kept?.status).toBe('NEEDS_RECOVERY');
  });
});

describe('M5.1 PendingSubmissionsScreen & CitizenApp UI', () => {
  it('distinguishes safe unsent discard from risky server-possible discard and hides raw secrets', () => {
    const s = getCitizenStrings('en');
    const onDiscard = vi.fn();
    render(
      <PendingSubmissionsScreen
        records={[
          {
            idempotencyKey: 'idem-SECRET-KEY-XYZ',
            recoveryNonce: 'nonce-SECRET-NONCE-XYZ',
            payload: SAMPLE_PAYLOAD,
            origin: ORIGIN_A,
            createdAt: '2026-12-30T10:00:00Z',
            status: 'WAITING_CONNECTIVITY',
          },
          {
            idempotencyKey: 'idem-SECRET-KEY-RISKY',
            recoveryNonce: 'nonce-SECRET-NONCE-RISKY',
            payload: { ...SAMPLE_PAYLOAD, raw_text: 'Streetlight outage on main chowk.' },
            origin: ORIGIN_A,
            createdAt: '2026-12-30T11:00:00Z',
            status: 'NEEDS_RECOVERY',
            grievanceId: 'GRV-00950',
          },
        ]}
        e05Enabled
        connected
        storageMode="android-keystore"
        busyKey={null}
        feedbackBanner={null}
        interfaceLang="en"
        strings={s}
        onRetry={vi.fn()}
        onRecover={vi.fn()}
        onDiscard={onDiscard}
        onViewTicket={vi.fn()}
        onCheckMyTickets={vi.fn()}
        onNewComplaint={vi.fn()}
      />
    );

    // Zero raw technical secrets displayed anywhere.
    expect(document.body.textContent).not.toContain('idem-SECRET-KEY-XYZ');
    expect(document.body.textContent).not.toContain('nonce-SECRET-NONCE-XYZ');
    expect(document.body.textContent).not.toContain('idem-SECRET-KEY-RISKY');
    expect(document.body.textContent).not.toContain('nonce-SECRET-NONCE-RISKY');

    const removeButtons = screen.getAllByRole('button', { name: s.pendingRemoveBtn });
    fireEvent.click(removeButtons[0]!);
    expect(screen.getByText(s.pendingDiscardSafeTitle)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: s.closeLabel }));

    fireEvent.click(removeButtons[1]!);
    expect(screen.getByText(s.pendingDiscardRiskyTitle)).toBeInTheDocument();
    expect(screen.getByText(s.pendingDiscardRiskyDesc)).toBeInTheDocument();
  });

  it('shows compact pending banners on Home & My Tickets and opens Pending Submissions inside More', async () => {
    await queueOfflinePendingSubmission(ORIGIN_A, SAMPLE_PAYLOAD, {
      idempotencyKey: 'idem-ui-banner',
      recoveryNonce: 'nonce-ui-banner',
    });

    const client = makeClient(true);
    render(
      <CitizenApp
        client={client}
        connected={false}
        storageMode="android-keystore"
        savedTicketIds={[]}
      />
    );

    await waitFor(() => {
      expect(screen.getByText(/Pending complaints on this device \(1\)/i)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'My Tickets' }));
    expect(screen.getByText(/Pending complaints on this device \(1\)/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Review' }));
    await waitFor(() => {
      expect(screen.getByText('Waiting for connection')).toBeInTheDocument();
    });
    expect(document.body.textContent).not.toContain('idem-ui-banner');
    expect(document.body.textContent).not.toContain('nonce-ui-banner');
  });

  it('queues offline submission explicitly when E05 is enabled and renders Marathi/Hindi labels', async () => {
    const mr = getCitizenStrings('mr');
    const hi = getCitizenStrings('hi');
    expect(mr.pendingTitle).toBe('प्रलंबित तक्रारी');
    expect(hi.pendingTitle).toBe('लंबित शिकायतें');
    expect(mr.pendingRecoverBtn.length).toBeGreaterThan(0);
    expect(hi.pendingRecoverBtn.length).toBeGreaterThan(0);

    const client = makeClient(true);
    const submitSpy = vi.spyOn(client, 'submitGrievanceSafe');
    render(
      <CitizenApp
        client={client}
        connected={false}
        storageMode="android-keystore"
        savedTicketIds={[]}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Type your complaint' }));
    fireEvent.change(screen.getByLabelText('Describe your complaint'), {
      target: { value: 'Overflowing drain near Gandhi Chowk.' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));

    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: 'Save to send when online' })
      ).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save to send when online' }));

    await waitFor(() => {
      expect(screen.getByText(/Saved for later sending/i)).toBeInTheDocument();
    });
    expect(submitSpy).not.toHaveBeenCalled();
    const pending = await loadActionablePendingSubmissions(ORIGIN_A);
    expect(pending).toHaveLength(1);
    expect(pending[0]?.status).toBe('WAITING_CONNECTIVITY');
    expect(pending[0]?.payload.raw_text).toBe('Overflowing drain near Gandhi Chowk.');
  });
});

describe('Offline first dispatch and explicit connection checks', () => {
  it('retains protection across a lost reply and replays the same submission after reload', async () => {
    const client = makeClient();
    const queued = await queueOfflinePendingSubmission(ORIGIN_A, SAMPLE_PAYLOAD);
    const supported = new ApiError({ kind: 'http', status: 400, message: 'idempotency_key required' });
    const requests = vi.spyOn(client, 'request')
      .mockRejectedValueOnce(supported)
      .mockRejectedValueOnce(new ApiError({ kind: 'timeout', message: 'Lost reply' }))
      .mockRejectedValueOnce(supported)
      .mockResolvedValueOnce({ status: 200, headers: {}, data: makeReplay('GRV-00901', queued.idempotencyKey) });

    expect((await retryPendingSubmission(client, queued)).outcome).toBe('FAILED');
    const [saved] = await loadActionablePendingSubmissions(ORIGIN_A);
    expect(saved).toMatchObject({ status: 'UNCERTAIN', originalAttemptProtected: true });
    expect((await retryPendingSubmission(client, saved!)).outcome).toBe('REPLAYED_NEEDS_RECOVERY');
    const posts = requests.mock.calls.map(([req]) => req).filter(req => req.path === '/api/grievances');
    expect(posts).toHaveLength(2);
    for (const post of posts) {
      expect(post.body).toEqual(queued.payload);
      expect(post.headers?.['Idempotency-Key']).toBe(queued.idempotencyKey);
    }
    expect((await loadActionablePendingSubmissions(ORIGIN_A))[0]?.status).toBe('NEEDS_RECOVERY');
  });

  it.each([
    ['WAITING_CONNECTIVITY', 503, 'Send complaint'],
    ['WAITING_CONNECTIVITY', 0, 'Send complaint'],
    ['UNCERTAIN', 503, 'Retry safely'],
    ['UNCERTAIN', 0, 'Retry safely'],
  ] as const)('rechecks %s after probe failure %i without submitting', async (status, code, label) => {
    const client = makeClient();
    vi.spyOn(client, 'isLiveCallAvailable').mockResolvedValue(false);
    const queued = await queueOfflinePendingSubmission(ORIGIN_A, SAMPLE_PAYLOAD);
    const rec = status === 'UNCERTAIN' ? { ...queued, status, originalAttemptProtected: true } : queued;
    await storage.savePendingSubmission(ORIGIN_A, rec);
    const request = mockProbeSupported(client).mockRejectedValueOnce(
      new ApiError({ kind: code ? 'http' : 'timeout', status: code, message: 'Unavailable' })
    );
    await retryPendingSubmission(client, rec);
    render(<CitizenApp client={client} connected storageMode="memory-only" savedTicketIds={[]} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Review' }));
    const check = await screen.findByRole('button', { name: 'Check connection again' });
    expect(screen.queryByRole('button', { name: label })).toBeNull();
    fireEvent.click(check);
    fireEvent.click(check);
    const send = await screen.findByRole('button', { name: label });
    expect(request.mock.calls.map(([req]) => req.path)).toEqual([
      '/api/governance/recover', '/api/governance/recover',
    ]);
    const [restored] = await loadActionablePendingSubmissions(ORIGIN_A);
    expect(restored?.status).toBe(status);
    expect(restored?.originalAttemptProtected).toBe(rec.originalAttemptProtected);
    expect(restored?.payload).toEqual(rec.payload);
    request.mockRejectedValueOnce(new ApiError({ kind: 'timeout', message: 'Unavailable again' }));
    fireEvent.click(send);
    await screen.findByRole('button', { name: 'Check connection again' });
    expect(request).toHaveBeenCalledTimes(3);
    expect(request.mock.calls.every(([r]) => r.path === '/api/governance/recover')).toBe(true);
  });
});
