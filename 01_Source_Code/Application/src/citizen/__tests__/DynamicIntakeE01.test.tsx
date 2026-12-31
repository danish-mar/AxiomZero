import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { AxiomApiClient } from '../../api/client';
import { ApiError, classifyHttpError } from '../../api/errors';
import type { CitizenTicket, IntakeSchemaResponse, SupplementResponse } from '../../api/types';
import { getCitizenStrings } from '../../i18n/citizen';
import * as storage from '../../storage/secureStorage';
import {
  buildSupplementAnswers,
  parseDynamicFieldDefinition,
} from '../dynamicIntake';
import { TicketDetailScreen } from '../TicketDetailScreen';
import { TicketSupplementSheet } from '../TicketSupplementSheet';
import { buildCitizenTimeline } from '../ticketHelpers';
import { queueOfflinePendingSubmission, retryPendingSubmission } from '../pendingQueue';

const ORIGIN = 'http://127.0.0.1:5050';

const FLAGS_E01_E05 = {
  E01: true,
  E02: false,
  E03: false,
  E04: false,
  E05: true,
  E06: false,
  E07: false,
};

function makeTicket(overrides: Partial<CitizenTicket> = {}): CitizenTicket {
  return {
    grievance_id: 'GRV-01001',
    status: 'In Progress',
    priority: 'NORMAL',
    category_id: 'ALT-CAT-99',
    category: 'Coastal Drainage',
    subcategory: 'Pump Failure',
    department_id: 'ALT-DEPT-7',
    department_name: 'Coastal Works Board',
    broad_location_taluka: 'Alibag',
    broad_location_locality: 'Harbor Gate',
    raw_text: 'Drainage pump stopped near Harbor Gate.',
    normalized_text: 'Drainage pump stopped near Harbor Gate.',
    masked_text: 'Drainage pump stopped near Harbor Gate.',
    ai_summary: 'Drainage pump stopped near Harbor Gate.',
    resolution_text: null,
    citizen_feedback: null,
    disputed: 0,
    sla_days: 4,
    due_date: '2027-01-04',
    submission_date: '2026-12-30',
    submitted_at: '2026-12-30T10:00:00+05:30',
    resolution_date: null,
    resolved_at: null,
    notifications: [],
    allowed_citizen_transitions: [],
    ...overrides,
  };
}

function makeClient(flags = FLAGS_E01_E05): AxiomApiClient {
  return new AxiomApiClient({ baseUrl: ORIGIN, devMode: true, extensionFlags: flags });
}

const ALT_SCHEMA: IntakeSchemaResponse = {
  policy_version: 'V2-ALT',
  category_id: 'ALT-CAT-99',
  taluka: 'Alibag',
  required_fields: ['landmark_note', 'houses_affected', 'is_emergency', 'severity_band', 'weird_field'],
  fields: [
    { field_id: 'landmark_note', prompt: 'Nearby landmark', type: 'text', constraint: '' },
    { field_id: 'houses_affected', prompt: 'Houses affected', type: 'integer', constraint: '0..50' },
    { field_id: 'is_emergency', prompt: 'Blocking emergency route?', type: 'boolean', constraint: '' },
    { field_id: 'severity_band', prompt: 'Severity level', type: 'enum', constraint: 'low|medium|critical' },
    { field_id: 'weird_field', prompt: '<script>alert(1)</script> Custom widget', type: 'gps_polygon', constraint: '' },
  ],
};

beforeEach(() => {
  vi.restoreAllMocks();
  storage.__resetStorageForTests();
});

describe('M5.2 E01 dynamic field parsing & strict JSON typing', () => {
  it('parses text, integer range, boolean, enum and safely rejects invalid/unknown definitions', () => {
    const parsed = ALT_SCHEMA.fields.map(parseDynamicFieldDefinition);
    expect(parsed[0]?.type).toBe('text');
    expect(parsed[1]).toMatchObject({ type: 'integer', min: 0, max: 50 });
    expect(parsed[2]?.type).toBe('boolean');
    expect(parsed[3]).toMatchObject({ type: 'enum', choices: ['low', 'medium', 'critical'] });
    expect(parsed[4]?.type).toBe('unsupported');

    // Reversed integer range & empty enum fail safely.
    expect(
      parseDynamicFieldDefinition({ field_id: 'bad_int', prompt: 'Bad', type: 'integer', constraint: '10..1' }).type
    ).toBe('unsupported');
    expect(
      parseDynamicFieldDefinition({ field_id: 'bad_enum', prompt: 'Bad', type: 'enum', constraint: ' | ' }).type
    ).toBe('unsupported');
  });

  it('preserves boolean false and integer 0, omits untouched fields, and rejects out-of-range ints', () => {
    const fields = ALT_SCHEMA.fields.map(parseDynamicFieldDefinition);
    const valid = buildSupplementAnswers(fields, {
      houses_affected: '0',
      is_emergency: false,
      severity_band: 'critical',
      // landmark_note intentionally omitted -> must NOT send empty string
    });
    expect(valid.errors).toEqual({});
    expect(valid.answers).toEqual({
      houses_affected: 0,
      is_emergency: false,
      severity_band: 'critical',
    });
    expect('landmark_note' in valid.answers).toBe(false);

    const bad = buildSupplementAnswers(fields, {
      houses_affected: '99',
      severity_band: 'not-in-list',
    });
    expect(bad.errors.houses_affected).toBe('integer_range');
    expect(bad.errors.severity_band).toBe('enum_invalid');
    expect(bad.answers).toEqual({});

    const nonInt = buildSupplementAnswers(fields, { houses_affected: '3.5' });
    expect(nonInt.errors.houses_affected).toBe('integer_invalid');
  });
});

describe('M5.2 E01 TicketDetailScreen & TicketSupplementSheet', () => {
  it('hides Add details on manual-triage tickets (null category_id) and when E01 is disabled', () => {
    const s = getCitizenStrings('en');
    const triageTicket = makeTicket({ category_id: null, category: null, department_id: null, department_name: null });
    const { rerender } = render(
      <TicketDetailScreen
        ticket={triageTicket}
        client={makeClient(FLAGS_E01_E05)}
        e01Enabled
        interfaceLang="en"
        strings={s}
        connected
        refreshing={false}
        mutating={false}
        feedbackBanner={null}
        onRefresh={vi.fn()}
        onConfirmResolution={vi.fn(async () => {})}
        onDisputeResolution={vi.fn(async () => true)}
        onRemoveLocal={vi.fn()}
      />
    );
    expect(screen.queryByRole('button', { name: s.e01AddDetailsBtn })).not.toBeInTheDocument();
    expect(screen.getByText(s.resultManualReviewNote)).toBeInTheDocument();

    rerender(
      <TicketDetailScreen
        ticket={makeTicket()}
        client={makeClient({ ...FLAGS_E01_E05, E01: false })}
        e01Enabled={false}
        interfaceLang="en"
        strings={s}
        connected
        refreshing={false}
        mutating={false}
        feedbackBanner={null}
        onRefresh={vi.fn()}
        onConfirmResolution={vi.fn(async () => {})}
        onDisputeResolution={vi.fn(async () => true)}
        onRemoveLocal={vi.fn()}
      />
    );
    expect(screen.queryByRole('button', { name: s.e01AddDetailsBtn })).not.toBeInTheDocument();
  });

  it('handles empty schema, disabled E01 (404), and unavailable service (503)', async () => {
    const s = getCitizenStrings('en');
    const client = makeClient();
    const getSchemaSpy = vi.spyOn(client, 'getIntakeSchema');

    getSchemaSpy.mockResolvedValueOnce({
      status: 200,
      data: { policy_version: 'V1', required_fields: [], fields: [] },
      headers: {},
    });
    const { rerender } = render(
      <TicketSupplementSheet
        open
        ticket={makeTicket()}
        client={client}
        connected
        strings={s}
        onClose={vi.fn()}
        onSaved={vi.fn()}
      />
    );
    await waitFor(() => expect(screen.getByText(s.e01NoFieldsNote)).toBeInTheDocument());

    getSchemaSpy.mockRejectedValueOnce(
      new ApiError({ kind: 'http', status: 404, message: 'Disabled', extensionDisabled: true })
    );
    rerender(
      <TicketSupplementSheet
        open
        ticket={makeTicket({ grievance_id: 'GRV-01002' })}
        client={client}
        connected
        strings={s}
        onClose={vi.fn()}
        onSaved={vi.fn()}
      />
    );
    await waitFor(() => expect(screen.getByText(s.e01DisabledErr)).toBeInTheDocument());

    getSchemaSpy.mockRejectedValueOnce(
      new ApiError({ kind: 'http', status: 503, message: 'Uninitialized' })
    );
    rerender(
      <TicketSupplementSheet
        open
        ticket={makeTicket({ grievance_id: 'GRV-01003' })}
        client={client}
        connected
        strings={s}
        onClose={vi.fn()}
        onSaved={vi.fn()}
      />
    );
    await waitFor(() => expect(screen.getByText(s.e01UnavailableErr)).toBeInTheDocument());
  });

  it('submits partial & invalid HTTP 200 responses honestly, handles complete success, and protects double-tap', async () => {
    const s = getCitizenStrings('en');
    const client = makeClient();
    vi.spyOn(client, 'getIntakeSchema').mockResolvedValue({
      status: 200,
      data: ALT_SCHEMA,
      headers: {},
    });

    let resolveSave!: (val: { status: number; data: SupplementResponse; headers: Record<string, string> }) => void;
    const submitSpy = vi.spyOn(client, 'submitTicketSupplement').mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveSave = resolve;
        })
    );
    const onSaved = vi.fn();

    render(
      <TicketSupplementSheet
        open
        ticket={makeTicket()}
        client={client}
        connected
        strings={s}
        onClose={vi.fn()}
        onSaved={onSaved}
      />
    );

    await waitFor(() => expect(screen.getByText('Nearby landmark')).toBeInTheDocument());
    // Unsupported field rendered as plain text note — never executed!
    expect(screen.getByText(s.e01UnsupportedFieldNote)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Houses affected'), { target: { value: '0' } });
    fireEvent.click(screen.getByRole('radio', { name: 'No' }));

    const saveBtn = screen.getByRole('button', { name: s.e01SaveBtn });
    fireEvent.click(saveBtn);
    fireEvent.click(saveBtn);
    expect(submitSpy).toHaveBeenCalledTimes(1);
    // Strict JSON typing: 0 (number) and false (boolean); blank fields omitted!
    expect(submitSpy).toHaveBeenCalledWith('GRV-01001', {
      houses_affected: 0,
      is_emergency: false,
    });

    // Partial HTTP 200 (remaining_gaps & invalid_fields non-empty) must NOT display complete success!
    resolveSave({
      status: 200,
      headers: {},
      data: {
        grievance_id: 'GRV-01001',
        answers: { houses_affected: 0, is_emergency: false },
        missing_fields: ['landmark_note'],
        invalid_fields: ['severity_band'],
        remaining_gaps: ['landmark_note', 'severity_band'],
      },
    });
    await waitFor(() => expect(screen.getByText(s.e01PartialInvalidMsg)).toBeInTheDocument());
    expect(screen.queryByText(s.e01SavedCompleteMsg)).not.toBeInTheDocument();
    expect(screen.getByText(s.e01ServerMissingFieldErr)).toBeInTheDocument();
    expect(screen.getByText(s.e01ServerInvalidFieldErr)).toBeInTheDocument();

    // Now complete submission returns empty gaps -> full success!
    fireEvent.change(screen.getByLabelText('Nearby landmark'), { target: { value: 'Jetty No 2' } });
    fireEvent.change(screen.getByLabelText('Severity level'), { target: { value: 'critical' } });
    submitSpy.mockResolvedValueOnce({
      status: 200,
      headers: {},
      data: {
        grievance_id: 'GRV-01001',
        answers: { houses_affected: 0, is_emergency: false, landmark_note: 'Jetty No 2', severity_band: 'critical' },
        missing_fields: [],
        invalid_fields: [],
        remaining_gaps: [],
      },
    });
    fireEvent.click(screen.getByRole('button', { name: s.e01SaveBtn }));
    await waitFor(() => expect(screen.getByText(s.e01SavedCompleteMsg)).toBeInTheDocument());
    expect(onSaved).toHaveBeenCalledTimes(2);
  });

  it('preserves entered answers on 401 token error and network interruption', async () => {
    const s = getCitizenStrings('en');
    const client = makeClient();
    vi.spyOn(client, 'getIntakeSchema').mockResolvedValue({
      status: 200,
      data: ALT_SCHEMA,
      headers: {},
    });
    const submitSpy = vi.spyOn(client, 'submitTicketSupplement');

    render(
      <TicketSupplementSheet
        open
        ticket={makeTicket()}
        client={client}
        connected
        strings={s}
        onClose={vi.fn()}
        onSaved={vi.fn()}
      />
    );
    await waitFor(() => expect(screen.getByLabelText('Nearby landmark')).toBeInTheDocument());
    fireEvent.change(screen.getByLabelText('Nearby landmark'), { target: { value: 'North Pier' } });

    submitSpy.mockRejectedValueOnce(new ApiError({ kind: 'http', status: 401, message: 'Bad token' }));
    fireEvent.click(screen.getByRole('button', { name: s.e01SaveBtn }));
    await waitFor(() => expect(screen.getByText(s.e01UnauthorizedErr)).toBeInTheDocument());
    expect((screen.getByLabelText('Nearby landmark') as HTMLInputElement).value).toBe('North Pier');

    submitSpy.mockRejectedValueOnce(new ApiError({ kind: 'timeout', message: 'Timeout' }));
    fireEvent.click(screen.getByRole('button', { name: s.e01SaveBtn }));
    await waitFor(() => expect(screen.getByText(s.e01InterruptedErr)).toBeInTheDocument());
    expect((screen.getByLabelText('Nearby landmark') as HTMLInputElement).value).toBe('North Pier');
  });

  it('reloads schema cleanly on policy version change without keeping incompatible values', async () => {
    const s = getCitizenStrings('en');
    const client = makeClient();
    const getSchemaSpy = vi.spyOn(client, 'getIntakeSchema').mockResolvedValueOnce({
      status: 200,
      data: {
        policy_version: 'V2',
        required_fields: ['shared_note', 'changed_field'],
        fields: [
          { field_id: 'shared_note', prompt: 'Shared note', type: 'text' },
          { field_id: 'changed_field', prompt: 'Changed field', type: 'text' },
        ],
      },
      headers: {},
    });

    const { rerender } = render(
      <TicketSupplementSheet
        open
        ticket={makeTicket()}
        client={client}
        connected
        strings={s}
        onClose={vi.fn()}
        onSaved={vi.fn()}
      />
    );
    await waitFor(() => expect(screen.getByText('Form version: V2')).toBeInTheDocument());

    getSchemaSpy.mockResolvedValueOnce({
      status: 200,
      data: {
        policy_version: 'V3',
        required_fields: ['shared_note', 'changed_field'],
        fields: [
          { field_id: 'shared_note', prompt: 'Shared note', type: 'text' },
          { field_id: 'changed_field', prompt: 'Changed field', type: 'boolean' },
        ],
      },
      headers: {},
    });
    rerender(
      <TicketSupplementSheet
        open
        ticket={makeTicket({ grievance_id: 'GRV-01099' })}
        client={client}
        connected
        strings={s}
        onClose={vi.fn()}
        onSaved={vi.fn()}
      />
    );
    await waitFor(() => expect(screen.getByText('Form version: V3')).toBeInTheDocument());
    expect(screen.getByRole('radio', { name: 'Yes' })).toBeInTheDocument();
  });

  it('keeps E01 supplement free of E05 Idempotency-Key when both E01 and E05 are enabled', async () => {
    await storage.saveTicketToken(ORIGIN, 'GRV-01001', 'tok-supplement-1');
    const fetchMock = vi.fn(async () =>
      new Response(
        JSON.stringify({
          grievance_id: 'GRV-01001',
          answers: { landmark_note: 'Gate 3' },
          missing_fields: [],
          invalid_fields: [],
          remaining_gaps: [],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    );
    vi.stubGlobal('fetch', fetchMock);
    const client = makeClient(FLAGS_E01_E05);
    await client.submitTicketSupplement('GRV-01001', { landmark_note: 'Gate 3' });

    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    const headers = init.headers as Record<string, string>;
    expect(url).toContain('/api/governance/grievances/GRV-01001/supplement');
    expect(headers['X-Ticket-Token']).toBe('tok-supplement-1');
    expect(headers['Idempotency-Key']).toBeUndefined();
    expect(headers['X-Officer-Token']).toBeUndefined();
    vi.unstubAllGlobals();
  });

  it('provides localized EN, MR, and HI copy with accurate manual-send offline wording', () => {
    const en = getCitizenStrings('en');
    const mr = getCitizenStrings('mr');
    const hi = getCitizenStrings('hi');
    expect(en.offlineMessage).toMatch(/send them when connected/i);
    expect(en.offlineMessage).not.toMatch(/until you reconnect/i);
    expect(mr.e01AddDetailsBtn.length).toBeGreaterThan(0);
    expect(hi.e01AddDetailsBtn.length).toBeGreaterThan(0);
    expect(mr.e01SaveBtn.length).toBeGreaterThan(0);
    expect(hi.e01SaveBtn.length).toBeGreaterThan(0);
  });
});

describe('M5.2 M5.1 config mismatch & E02-E07 regression guardrails', () => {
  it('blocks unsafe E05 retry when backend E05 is already known to be disabled', async () => {
    const rec = await queueOfflinePendingSubmission(
      ORIGIN,
      { raw_text: 'test', normalized_english: 'test' },
      { idempotencyKey: 'idem-mismatch', recoveryNonce: 'nonce-mismatch' }
    );
    await storage.savePendingSubmission(ORIGIN, {
      ...rec,
      lastErrorKind: 'e05_disabled',
      status: 'UNCERTAIN',
    });
    const saved = await storage.getPendingSubmission(ORIGIN, 'idem-mismatch');
    const res = await retryPendingSubmission(makeClient(FLAGS_E01_E05), saved!);
    expect(res.outcome).toBe('E05_DISABLED');
  });

  it('E02: classifies security/error replies without leaking internal detection rules', () => {
    const err = classifyHttpError(400, {
      error: 'Unable to process request. Please check your text.',
    });
    expect(err.message).not.toMatch(/prompt.?injection|regex|detector|heuristic/i);
  });

  it('E03 & E07: renders citizen-safe task/escalation notifications in Timeline cleanly', () => {
    const s = getCitizenStrings('en');
    const ticket = makeTicket({
      notifications: [
        {
          notification_id: 'N1',
          channel: 'SMS_DEMO',
          message: 'Transferred to Water Maintenance team for inspection.',
          created_at: '2026-12-30T11:00:00+05:30',
        },
        {
          notification_id: 'N2',
          channel: 'SMS_DEMO',
          message: 'Reminder: expected resolution date approaching.',
          created_at: '2026-12-31T09:00:00+05:30',
        },
      ],
    });
    const items = buildCitizenTimeline(ticket, 'en', s);
    expect(items.some((i) => i.description?.includes('Water Maintenance'))).toBe(true);
    expect(items.some((i) => i.description?.includes('Reminder:'))).toBe(true);
  });

  it('E06: mobile API client exposes zero hotspot endpoints', () => {
    const client = makeClient();
    const protoMethods = Object.getOwnPropertyNames(Object.getPrototypeOf(client));
    expect(protoMethods.some((m) => /hotspot|security|evidence|task|escalation|clock/i.test(m))).toBe(false);
  });
});
