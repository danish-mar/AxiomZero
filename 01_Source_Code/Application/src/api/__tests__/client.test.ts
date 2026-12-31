import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AxiomApiClient } from '../client';
import { classifyHttpError } from '../errors';
import {
  __resetStorageForTests,
  listPendingSubmissions,
  saveTicketToken,
} from '../../storage/secureStorage';

vi.mock('../network', () => ({
  getCurrentNetworkState: vi.fn(async () => ({ connected: true, connectionType: 'wifi' })),
}));

describe('AxiomApiClient', () => {
  beforeEach(() => {
    __resetStorageForTests();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('attaches X-Ticket-Token only and never X-Officer-Token on citizen requests', async () => {
    await saveTicketToken('http://127.0.0.1:5050', 'GRV-00801', 'ticket-secret');

    const fetchMock = vi.fn(async () =>
      new Response(JSON.stringify({ grievance_id: 'GRV-00801', status: 'Pending Citizen Confirmation' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    );
    vi.stubGlobal('fetch', fetchMock);

    const client = new AxiomApiClient({ baseUrl: 'http://127.0.0.1:5050', devMode: true });
    await client.getCitizenTicket('GRV-00801');

    const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    const headers = init.headers as Record<string, string>;
    expect(headers['X-Ticket-Token']).toBe('ticket-secret');
    expect(headers['X-Officer-Token']).toBeUndefined();
  });

  it('persists idempotency key and nonce before send and handles HTTP 200 replay without access_token', async () => {
    const fetchMock = vi.fn(async () =>
      new Response(
        JSON.stringify({
          grievance_id: 'GRV-00801',
          status: 'Pending Citizen Confirmation',
          review_queue: 'AUTO_RESOLVED',
          department_id: 'D001',
          due_date: '2027-01-04',
          idempotency_key: 'idem-fixed',
          replayed: true,
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    );
    vi.stubGlobal('fetch', fetchMock);

    const client = new AxiomApiClient({
      baseUrl: 'http://127.0.0.1:5050',
      devMode: true,
      extensionFlags: {
        E01: false,
        E02: false,
        E03: false,
        E04: false,
        E05: true,
        E06: false,
        E07: false,
      },
    });

    const out = await client.submitGrievanceSafe(
      { raw_text: 'test', normalized_english: 'test' },
      { idempotencyKey: 'idem-fixed', recoveryNonce: 'nonce-fixed', retry: true }
    );

    expect(out.outcome).toBe('REPLAYED');
    expect(out.data.grievance_id).toBe('GRV-00801');
    const saved = await listPendingSubmissions('http://127.0.0.1:5050');
    expect(saved[0]?.idempotencyKey).toBe('idem-fixed');
    expect(saved[0]?.recoveryNonce).toBe('nonce-fixed');
    // Without a saved ticket token on device, replay honestly records NEEDS_RECOVERY (not false CONFIRMED).
    expect(saved[0]?.status).toBe('NEEDS_RECOVERY');
  });

  it('blocks retry when E05 is disabled', async () => {
    const client = new AxiomApiClient({
      baseUrl: 'http://127.0.0.1:5050',
      devMode: true,
      extensionFlags: {
        E01: false,
        E02: false,
        E03: false,
        E04: false,
        E05: false,
        E06: false,
        E07: false,
      },
    });

    await expect(
      client.submitGrievanceSafe(
        { raw_text: 'test', normalized_english: 'test' },
        { idempotencyKey: 'idem-1', recoveryNonce: 'nonce-1', retry: true }
      )
    ).rejects.toThrow(/E05 is not enabled/i);
  });

  it('distinguishes disabled extension 404 from missing route 404 and redacts secrets', () => {
    const disabledErr = classifyHttpError(
      404,
      { error: 'E04 field verification extension is disabled.' },
      { extensionCode: 'E04' }
    );
    expect(disabledErr.extensionDisabled).toBe(true);

    const missingErr = classifyHttpError(404, { error: 'Not found.' }, { extensionCode: 'E04' });
    expect(missingErr.extensionDisabled).toBe(false);

    const redacted = classifyHttpError(
      401,
      { error: 'Rejected token super-secret-val' },
      { knownSecrets: ['super-secret-val'] }
    );
    expect(redacted.message).not.toContain('super-secret-val');
    expect(redacted.message).toContain('[REDACTED]');
  });

  it('parses real backend /api/meta seeded object shape', async () => {
    const fetchMock = vi.fn(async () =>
      new Response(
        JSON.stringify({
          seeded: { cached: 1, categories: 30, departments: 20, history: 800 },
          intake_model: 'disabled',
          decision_backend: 'stub',
          has_xkiro: false,
          has_gemini: false,
          has_langfuse: false,
          embedding_backend: 'local-ngram-256',
          embedding_error: null,
          officer_auth_required: true,
          top_breaches: [],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    );
    vi.stubGlobal('fetch', fetchMock);

    const client = new AxiomApiClient({ baseUrl: 'http://127.0.0.1:5050', devMode: true });
    const res = await client.getMeta();
    expect(res.data.seeded.history).toBe(800);
    expect(res.data.seeded.categories).toBe(30);
    expect(res.data.seeded.departments).toBe(20);
  });
});
