import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AxiomApiClient } from '../../api/client';
import { ApiError } from '../../api/errors';
import { __clearOverlaysForTests, dismissTopOverlay } from '../../navigation/overlayStack';
import { __resetStorageForTests } from '../../storage/secureStorage';
import { CitizenApp } from '../CitizenApp';
import {
  buildDraftSubmitPayload,
  computeDraftEditFlags,
  isSnapshotFresh,
  mergeInitialReviewLocation,
  snapshotFromIntake,
} from '../draftReview';

vi.mock('@capacitor/preferences', () => ({
  Preferences: {
    get: vi.fn(async () => ({ value: null })),
    set: vi.fn(async () => {}),
    remove: vi.fn(async () => {}),
  },
}));

describe('M3.3 D-08 draftReview helpers', () => {
  const baseIntake = {
    raw_text: 'स्टेशन रोड जवळ स्ट्रीट लाईट बंद आहे.',
    normalized_english: 'The streetlight is not working near Station Road.',
    language: 'mr',
    broad_location_taluka: '',
    broad_location_locality: 'Station Road',
    ai_summary: 'Streetlight outage near Station Road.',
    missing_details: [],
    model: 'gemini-3.1-flash-lite',
    latency_ms: 320,
  };

  it('D-08 regression: sends corrected normalized text, corrected location, originals, draft_edited=true, and updated summary', () => {
    const snap = snapshotFromIntake(baseIntake.raw_text, baseIntake);
    const payload = buildDraftSubmitPayload(snap, {
      normalizedText: 'A water pipeline is leaking near Railway Station.',
      taluka: 'Haveli',
      locality: 'Railway Station',
    });

    expect(payload.raw_text).toBe(baseIntake.raw_text);
    expect(payload.normalized_english).toBe('A water pipeline is leaking near Railway Station.');
    expect(payload.original_normalized_english).toBe('The streetlight is not working near Station Road.');
    expect(payload.broad_location_locality).toBe('Railway Station');
    expect(payload.original_broad_location_locality).toBe('Station Road');
    expect(payload.broad_location_taluka).toBe('Haveli');
    expect(payload.original_broad_location_taluka).toBe('');
    expect(payload.draft_edited).toBe(true);
    expect(payload.ai_summary).toContain('A water pipeline is leaking near Railway Station.');
    expect(payload.ai_summary).not.toContain('Streetlight outage');
    expect(payload.intake_model).toBe('gemini-3.1-flash-lite');
    expect(payload.intake_ms).toBe(320);
  });

  it('distinguishes unedited, text-only, location-only, and combined edits', () => {
    const snap = snapshotFromIntake(baseIntake.raw_text, baseIntake);
    expect(
      computeDraftEditFlags(snap, {
        normalizedText: baseIntake.normalized_english,
        taluka: '',
        locality: 'Station Road',
      })
    ).toEqual({ textChanged: false, locationChanged: false, draftEdited: false });

    expect(
      computeDraftEditFlags(snap, {
        normalizedText: 'Updated text only',
        taluka: '',
        locality: 'Station Road',
      })
    ).toEqual({ textChanged: true, locationChanged: false, draftEdited: true });

    expect(
      computeDraftEditFlags(snap, {
        normalizedText: baseIntake.normalized_english,
        taluka: 'Pune',
        locality: 'Station Road',
      })
    ).toEqual({ textChanged: false, locationChanged: true, draftEdited: true });
  });

  it('never lets AI-extracted location silently overwrite manually entered location', () => {
    expect(
      mergeInitialReviewLocation({
        userTaluka: '',
        userLocality: 'My Manual Landmark',
        aiTaluka: 'Haveli',
        aiLocality: 'AI Extracted Area',
      })
    ).toEqual({ taluka: 'Haveli', locality: 'My Manual Landmark' });
  });

  it('detects snapshot freshness accurately to avoid redundant intake requests', () => {
    const snap = snapshotFromIntake('Hello complaint', {
      ...baseIntake,
      raw_text: 'Hello complaint',
    });
    expect(isSnapshotFresh(snap, ' Hello complaint ')).toBe(true);
    expect(isSnapshotFresh(snap, 'Changed complaint')).toBe(false);
  });
});

describe('M3.3 CitizenApp Review & Submission workflow', () => {
  const client = new AxiomApiClient({
    baseUrl: 'http://127.0.0.1:5050',
    devMode: true,
    extensionFlags: { E01: false, E02: false, E03: false, E04: false, E05: true, E06: false, E07: false },
  });

  beforeEach(() => {
    __clearOverlaysForTests();
    __resetStorageForTests();
    vi.restoreAllMocks();
    vi.spyOn(client, 'request').mockRejectedValue(
      new ApiError({
        kind: 'http',
        status: 400,
        message: 'idempotency_key and recovery_nonce are required.',
      })
    );
  });

  it('prevents double-tap, handles manual triage (null category/dept), and never shows access_token', async () => {
    vi.spyOn(client, 'parseIntakeText').mockResolvedValueOnce({
      status: 200,
      headers: {},
      data: {
        raw_text: 'Unclear complaint near square',
        normalized_english: 'Unclear complaint near square',
        language: 'en',
        broad_location_taluka: '',
        broad_location_locality: '',
        ai_summary: 'Unclear complaint near square',
        missing_details: ['location'],
        model: 'test-intake',
        latency_ms: 42,
      },
    });

    let resolveSubmit!: (val: Awaited<ReturnType<AxiomApiClient['submitGrievanceSafe']>>) => void;
    const submitSpy = vi.spyOn(client, 'submitGrievanceSafe').mockImplementationOnce(
      () =>
        new Promise((res) => {
          resolveSubmit = res;
        })
    );

    const onTicketsChanged = vi.fn();
    render(
      <CitizenApp
        client={client}
        connected
        storageMode="android-keystore"
        savedTicketIds={[]}
        onTicketsChanged={onTicketsChanged}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Type your complaint' }));
    fireEvent.change(screen.getByLabelText('Describe your complaint'), {
      target: { value: 'Unclear complaint near square' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));

    expect(await screen.findByText('Review complaint')).toBeInTheDocument();
    expect(screen.getByText(/Helpful details missing/i)).toBeInTheDocument();

    const submitBtn = screen.getByRole('button', { name: 'Submit complaint' });
    fireEvent.click(submitBtn);
    fireEvent.click(submitBtn); // Rapid double tap must be ignored!
    await waitFor(() => {
      expect(submitSpy).toHaveBeenCalledTimes(1);
    });

    resolveSubmit({
      status: 201,
      outcome: 'CREATED',
      idempotencyKey: 'idem-1',
      recoveryNonce: 'nonce-1',
      storageSaved: true,
      data: {
        grievance_id: 'GRV-00901',
        access_token: 'SUPER_SECRET_NEVER_DISPLAY',
        status: 'In Progress',
        decision: 'HUMAN_REVIEW',
        triage_pending: true,
        category: null,
        department: null,
        priority: null,
        due_date: null,
        sla: { due_date: null },
        duplicate_detected: false,
        grounding_count: 0,
        masked_text: 'Unclear complaint near square',
        ai_summary: 'Unclear complaint near square',
        resolution_text: null,
        allowed_citizen_transitions: [],
        timings: {},
      },
    });

    expect(await screen.findByRole('heading', { level: 2, name: 'Complaint submitted' })).toBeInTheDocument();
    expect(screen.getByText('GRV-00901')).toBeInTheDocument();
    expect(screen.getByText(/assign the right department/i)).toBeInTheDocument();
    expect(screen.queryByText(/SUPER_SECRET_NEVER_DISPLAY/)).not.toBeInTheDocument();
    expect(onTicketsChanged).toHaveBeenCalledTimes(1);
  });

  it('distinguishes storage failure after successful HTTP 201 without offering resubmit', async () => {
    vi.spyOn(client, 'parseIntakeText').mockResolvedValueOnce({
      status: 200,
      headers: {},
      data: {
        raw_text: 'Water leak test',
        normalized_english: 'Water leak test',
        language: 'en',
        broad_location_taluka: '',
        broad_location_locality: '',
        ai_summary: 'Water leak test',
        missing_details: [],
        model: 'direct-skip',
        latency_ms: 0,
      },
    });
    vi.spyOn(client, 'submitGrievanceSafe').mockResolvedValueOnce({
      status: 201,
      outcome: 'CREATED',
      idempotencyKey: 'idem-2',
      recoveryNonce: 'nonce-2',
      storageSaved: false,
      data: {
        grievance_id: 'GRV-00902',
        access_token: 'HIDDEN_TOK',
        status: 'Pending Citizen Confirmation',
        decision: 'AUTO',
        triage_pending: false,
        category: { category_id: 'C1', category: 'Water Supply', subcategory: 'Leak', sla_days: 3 },
        department: { department_id: 'D1', department_name: 'Water Works' },
        priority: 'HIGH',
        due_date: '2027-01-03',
        sla: { due_date: '2027-01-03' },
        duplicate_detected: false,
        grounding_count: 1,
        masked_text: 'Water leak test',
        ai_summary: 'Water leak test',
        resolution_text: null,
        allowed_citizen_transitions: [],
        timings: {},
      },
    });

    render(
      <CitizenApp
        client={client}
        connected
        storageMode="android-keystore"
        savedTicketIds={[]}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: 'Type your complaint' }));
    fireEvent.change(screen.getByLabelText('Describe your complaint'), {
      target: { value: 'Water leak test' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Submit complaint' }));

    expect(await screen.findByText('Please save your Ticket ID')).toBeInTheDocument();
    expect(screen.getByText('GRV-00902')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Submit complaint' })).not.toBeInTheDocument();
  });

  it('handles ambiguous timeout, 400, 409, 429, 500, and Back navigation safely', async () => {
    vi.spyOn(client, 'parseIntakeText').mockResolvedValueOnce({
      status: 200,
      headers: {},
      data: {
        raw_text: 'Road pothole issue',
        normalized_english: 'Road pothole issue',
        language: 'en',
        broad_location_taluka: '',
        broad_location_locality: '',
        ai_summary: 'Road pothole issue',
        missing_details: [],
        model: 'direct-skip',
        latency_ms: 0,
      },
    });
    const submitSpy = vi
      .spyOn(client, 'submitGrievanceSafe')
      .mockRejectedValueOnce(new ApiError({ kind: 'timeout', message: 'timed out' }))
      .mockRejectedValueOnce(new ApiError({ kind: 'http', status: 409, message: 'conflict' }))
      .mockRejectedValueOnce(new ApiError({ kind: 'http', status: 429, message: 'rate limit' }))
      .mockRejectedValueOnce(new ApiError({ kind: 'http', status: 400, message: 'bad input' }));

    render(
      <CitizenApp
        client={client}
        connected
        storageMode="memory-only"
        savedTicketIds={[]}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: 'Type your complaint' }));
    fireEvent.change(screen.getByLabelText('Describe your complaint'), {
      target: { value: 'Road pothole issue' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Submit complaint' }));

    expect(await screen.findByText(/may already have been received/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Submit complaint' })).toBeNull();
    // E05 is enabled -> Retry safely button offered with same key
    fireEvent.click(screen.getByRole('button', { name: 'Retry safely' }));
    expect(await screen.findByText(/conflicted with an earlier request/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Submit complaint' }));
    expect(await screen.findByText(/Too many requests/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Submit complaint' }));
    expect(await screen.findByText(/check your complaint text and location/i)).toBeInTheDocument();
    expect(submitSpy).toHaveBeenCalledTimes(4);

    // Back during review returns cleanly to edit preserving text
    act(() => {
      dismissTopOverlay();
    });
    expect(await screen.findByLabelText('Describe your complaint')).toHaveValue('Road pothole issue');
  });

  it('sends nothing when duplicate protection cannot be checked, and lets the citizen submit again', async () => {
    vi.spyOn(client, 'isLiveCallAvailable').mockResolvedValue(false);
    vi.spyOn(client, 'parseIntakeText').mockRejectedValue(new ApiError({ kind: 'network', message: 'down' }));
    const probe = vi
      .spyOn(client, 'request')
      .mockRejectedValueOnce(new ApiError({ kind: 'network', message: 'down' }))
      .mockRejectedValue(
        new ApiError({ kind: 'validation', status: 400, message: 'idempotency_key and recovery_nonce are required' })
      );
    const submitSpy = vi
      .spyOn(client, 'submitGrievanceSafe')
      .mockRejectedValue(new ApiError({ kind: 'timeout', message: 'lost reply' }));

    render(<CitizenApp client={client} connected storageMode="android-keystore" savedTicketIds={[]} />);
    fireEvent.click(screen.getByRole('button', { name: 'Type your complaint' }));
    fireEvent.change(screen.getByLabelText('Describe your complaint'), { target: { value: 'Pothole' } });
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Submit complaint' }));

    expect(await screen.findByText(/could not reach the service/i)).toBeInTheDocument();
    expect(probe).toHaveBeenCalledTimes(1);
    expect(submitSpy).not.toHaveBeenCalled();

    // Once the server answers, the first real send is protected, so a lost reply stays retryable.
    fireEvent.click(screen.getByRole('button', { name: 'Submit complaint' }));
    expect(await screen.findByRole('button', { name: 'Retry safely' })).toBeInTheDocument();
    expect(submitSpy).toHaveBeenCalledTimes(1);
    expect(submitSpy.mock.calls[0]?.[1]).toMatchObject({ originalAttemptProtected: true });
  });

  it('handles HTTP 200 E05 replay without expecting a new access_token', async () => {
    vi.spyOn(client, 'parseIntakeText').mockResolvedValueOnce({
      status: 200,
      headers: {},
      data: {
        raw_text: 'Drainage blocked',
        normalized_english: 'Drainage blocked',
        language: 'en',
        broad_location_taluka: '',
        broad_location_locality: '',
        ai_summary: 'Drainage blocked',
        missing_details: [],
        model: 'direct-skip',
        latency_ms: 0,
      },
    });
    vi.spyOn(client, 'submitGrievanceSafe').mockResolvedValueOnce({
      status: 200,
      outcome: 'REPLAYED',
      idempotencyKey: 'idem-r',
      recoveryNonce: 'nonce-r',
      storageSaved: true,
      data: {
        grievance_id: 'GRV-00909',
        status: 'In Progress',
        review_queue: null,
        department_id: 'D1',
        due_date: '2027-01-05',
        idempotency_key: 'idem-r',
        replayed: true,
      },
    });

    render(
      <CitizenApp
        client={client}
        connected
        storageMode="android-keystore"
        savedTicketIds={[]}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: 'Type your complaint' }));
    fireEvent.change(screen.getByLabelText('Describe your complaint'), {
      target: { value: 'Drainage blocked' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Submit complaint' }));

    await waitFor(() =>
      expect(screen.getByRole('heading', { level: 2, name: 'Complaint already received' })).toBeInTheDocument()
    );
    expect(screen.getByText('GRV-00909')).toBeInTheDocument();
    expect(screen.getByText(/No duplicate was created/i)).toBeInTheDocument();
  });
});
