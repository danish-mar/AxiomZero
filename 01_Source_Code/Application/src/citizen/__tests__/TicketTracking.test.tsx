import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AxiomApiClient } from '../../api/client';
import { ApiError } from '../../api/errors';
import type { CitizenTicket } from '../../api/types';
import { getCitizenStrings } from '../../i18n/citizen';
import { __clearOverlaysForTests, dismissTopOverlay } from '../../navigation/overlayStack';
import {
  __resetStorageForTests,
  getTicketToken,
  saveTicketToken,
} from '../../storage/secureStorage';
import { CitizenApp } from '../CitizenApp';
import {
  buildCitizenTimeline,
  filterCitizenTickets,
  getCitizenAllowedActions,
  getLatestCitizenUpdate,
  sortTicketIdsNewestFirst,
} from '../ticketHelpers';

vi.mock('@capacitor/preferences', () => ({
  Preferences: {
    get: vi.fn(async () => ({ value: null })),
    set: vi.fn(async () => {}),
    remove: vi.fn(async () => {}),
  },
}));

function makeTicket(overrides: Partial<CitizenTicket> = {}): CitizenTicket {
  return {
    grievance_id: 'GRV-00804',
    status: 'Pending Citizen Confirmation',
    priority: 'HIGH',
    category_id: 'C1',
    category: 'Roads and Infrastructure',
    subcategory: 'Water',
    department_id: 'D1',
    department_name: 'Public Works Department',
    broad_location_taluka: 'Haveli',
    broad_location_locality: 'Railway Station',
    raw_text: 'The streetlight is not working near Station Road.',
    normalized_text: 'A water pipeline is leaking near Railway Station.',
    masked_text: 'A water pipeline is leaking near Railway Station.',
    ai_summary: 'Water pipeline leak near Railway Station.',
    resolution_text: 'Leak repaired by field crew.',
    citizen_feedback: null,
    disputed: 0,
    sla_days: 3,
    due_date: '2027-01-04',
    submission_date: '2026-12-30',
    submitted_at: '2026-12-30T10:00:00Z',
    resolution_date: '2026-12-31',
    resolved_at: '2026-12-31T10:00:00Z',
    notifications: [
      {
        notification_id: 1,
        channel: 'APP',
        message: '[GRV-00804] Assigned to Public Works Department.',
        created_at: '2026-12-30T11:00:00Z',
      },
    ],
    allowed_citizen_transitions: ['Closed', 'In Progress'],
    ...overrides,
  };
}

describe('M3.4 ticketHelpers', () => {
  it('derives citizen permissions strictly from backend allowed_citizen_transitions', () => {
    expect(getCitizenAllowedActions(makeTicket({ status: 'Submitted', allowed_citizen_transitions: [] }))).toMatchObject({
      canConfirm: false,
      canDispute: false,
      hasValidTransitions: true,
    });
    expect(getCitizenAllowedActions(makeTicket({ status: 'In Progress', allowed_citizen_transitions: [] }))).toMatchObject({
      canConfirm: false,
      canDispute: false,
    });
    expect(getCitizenAllowedActions(makeTicket({ status: 'Pending Citizen Confirmation', allowed_citizen_transitions: ['Closed', 'In Progress'] }))).toMatchObject({
      canConfirm: true,
      canDispute: true,
    });
    expect(getCitizenAllowedActions(makeTicket({ status: 'Resolved', allowed_citizen_transitions: ['Closed', 'In Progress'] }))).toMatchObject({
      canConfirm: true,
      canDispute: true,
    });
    expect(getCitizenAllowedActions(makeTicket({ status: 'Closed', allowed_citizen_transitions: ['In Progress'] }))).toMatchObject({
      canConfirm: false,
      canDispute: true,
    });
    // Missing/invalid transitions fail closed!
    expect(getCitizenAllowedActions(makeTicket({ allowed_citizen_transitions: undefined as unknown as string[] }))).toMatchObject({
      canConfirm: false,
      canDispute: false,
      hasValidTransitions: false,
    });
    // Null category_id / department_id from tracking serializer keeps manual-review flag
    expect(getCitizenAllowedActions(makeTicket({ category_id: null, department_id: null })).isManualReview).toBe(true);
  });

  it('builds timeline strictly from backend fields without fabricating events', () => {
    const s = getCitizenStrings('en');
    const bare = makeTicket({
      department_name: null,
      department_id: null,
      notifications: [],
      resolution_date: null,
      resolved_at: null,
      resolution_text: null,
      disputed: 0,
      citizen_feedback: null,
    });
    const items = buildCitizenTimeline(bare, 'en', s);
    expect(items.map((i) => i.id)).toEqual(['submitted', 'manual-review']);

    const full = buildCitizenTimeline(
      makeTicket({ disputed: 1, citizen_feedback: 'Still leaking' }),
      'en',
      s
    );
    expect(full.map((i) => i.id)).toEqual([
      'submitted',
      'dept',
      'notif-1',
      'resolution',
      'feedback',
    ]);
  });

  it('shows the newest update when the backend lists notifications newest first', () => {
    const s = getCitizenStrings('en');
    const note = (id: number, message: string, created_at: string) => ({
      notification_id: id,
      channel: 'APP',
      message,
      created_at,
    });
    const notifications = [
      note(2, '[GRV-00804] Transferred to Water Supply.', '2026-12-30T12:00:00+00:00'),
      note(1, '[GRV-00804] Assigned to Public Works Department.', '2026-12-30T11:00:00+00:00'),
    ];
    const open = makeTicket({ status: 'In Progress', resolution_text: null, notifications });
    expect(getLatestCitizenUpdate(open, s)).toBe('Transferred to Water Supply.');
    expect(getLatestCitizenUpdate(makeTicket({ status: 'Closed', notifications }), s)).toBe(
      'Leak repaired by field crew.'
    );
  });

  it('keeps a ticket in the list when a later refresh of it fails', async () => {
    const client = new AxiomApiClient({ baseUrl: 'http://127.0.0.1:5050', devMode: true });
    const seen = new Set<string>();
    vi.spyOn(client, 'getCitizenTicket').mockImplementation(async (id: string) => {
      if (id === 'GRV-00901' && seen.has(id)) throw new ApiError({ kind: 'network', message: 'down' });
      seen.add(id);
      return { status: 200, headers: {}, data: makeTicket({ grievance_id: id }) };
    });
    render(
      <CitizenApp
        client={client}
        connected
        storageMode="android-keystore"
        savedTicketIds={['GRV-00901', 'GRV-00902']}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: /My Tickets/ }));
    expect(await screen.findByText('GRV-00901')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Refresh' }));
    expect(await screen.findByText(/could not be refreshed/i)).toBeInTheDocument();
    expect(screen.getByText('GRV-00901')).toBeInTheDocument();
    expect(screen.getByText('GRV-00902')).toBeInTheDocument();
  });

  it('keeps recent activity on screen and does not refetch when the language changes', async () => {
    const client = new AxiomApiClient({ baseUrl: 'http://127.0.0.1:5050', devMode: true });
    const get = vi
      .spyOn(client, 'getCitizenTicket')
      .mockImplementation(async (id: string) => ({ status: 200, headers: {}, data: makeTicket({ grievance_id: id }) }));
    const savedTicketIds = ['GRV-00901'];
    render(
      <CitizenApp client={client} connected storageMode="android-keystore" savedTicketIds={savedTicketIds} />
    );
    expect(await screen.findByText('GRV-00901')).toBeInTheDocument();
    const calls = get.mock.calls.length;
    get.mockImplementation(() => new Promise(() => {})); // A reload now would never finish.

    fireEvent.click(within(screen.getByRole('navigation')).getByRole('button', { name: 'More' }));
    fireEvent.click(screen.getByRole('radio', { name: 'मराठी' }));
    fireEvent.click(await within(screen.getByRole('navigation')).findByRole('button', { name: 'मुख्यपृष्ठ' }));

    expect(screen.getByText('GRV-00901')).toBeInTheDocument();
    expect(get).toHaveBeenCalledTimes(calls);
  });

  it('shows the load error in the newly chosen language', async () => {
    const client = new AxiomApiClient({ baseUrl: 'http://127.0.0.1:5050', devMode: true });
    vi.spyOn(client, 'getCitizenTicket').mockRejectedValue(new ApiError({ kind: 'network', message: 'down' }));
    const savedTicketIds = ['GRV-00901'];
    render(
      <CitizenApp client={client} connected storageMode="android-keystore" savedTicketIds={savedTicketIds} />
    );
    expect(await screen.findByText(getCitizenStrings('en').ticketLoadErrorMsg)).toBeInTheDocument();
    fireEvent.click(within(screen.getByRole('navigation')).getByRole('button', { name: 'More' }));
    fireEvent.click(screen.getByRole('radio', { name: 'मराठी' }));
    fireEvent.click(await within(screen.getByRole('navigation')).findByRole('button', { name: 'मुख्यपृष्ठ' }));
    expect(screen.getByText(getCitizenStrings('mr').ticketLoadErrorMsg)).toBeInTheDocument();
  });

  it('filters tickets by search query and lifecycle status', () => {
    const list = [
      makeTicket({ grievance_id: 'GRV-001', status: 'In Progress', masked_text: 'Road pothole', ai_summary: 'Road pothole' }),
      makeTicket({ grievance_id: 'GRV-002', status: 'Pending Citizen Confirmation', masked_text: 'Water leak', ai_summary: 'Water leak' }),
      makeTicket({ grievance_id: 'GRV-003', status: 'Closed', masked_text: 'Streetlight fixed', ai_summary: 'Streetlight fixed' }),
    ];
    expect(filterCitizenTickets(list, 'water', 'all').map((t) => t.grievance_id)).toEqual(['GRV-002']);
    expect(filterCitizenTickets(list, '', 'confirm').map((t) => t.grievance_id)).toEqual(['GRV-002']);
    expect(filterCitizenTickets(list, '', 'closed').map((t) => t.grievance_id)).toEqual(['GRV-003']);
    expect(filterCitizenTickets(list, '', 'active').map((t) => t.grievance_id)).toEqual(['GRV-001']);
  });
});

describe('M3.4 CitizenApp My Tickets & Ticket Detail lifecycle', () => {
  const origin = 'http://127.0.0.1:5050';
  const client = new AxiomApiClient({ baseUrl: origin, devMode: true });

  beforeEach(() => {
    __clearOverlaysForTests();
    __resetStorageForTests();
    vi.restoreAllMocks();
  });

  it('handles manual authenticated lookup (401, 404, valid) and isolates tokens by origin', async () => {
    const getSpy = vi
      .spyOn(client, 'getCitizenTicket')
      .mockRejectedValueOnce(new ApiError({ kind: 'http', status: 401, message: 'unauthorized' }))
      .mockRejectedValueOnce(new ApiError({ kind: 'http', status: 404, message: 'not found' }))
      .mockResolvedValueOnce({ status: 200, headers: {}, data: makeTicket({ grievance_id: 'GRV-00999' }) });

    render(
      <CitizenApp
        client={client}
        connected
        storageMode="android-keystore"
        savedTicketIds={[]}
      />
    );

    fireEvent.click(within(screen.getByRole('navigation')).getByRole('button', { name: 'My Tickets' }));
    fireEvent.click(screen.getByRole('button', { name: 'Find with Ticket ID' }));
    fireEvent.change(screen.getByLabelText('Ticket ID'), { target: { value: 'GRV-00999' } });
    fireEvent.change(screen.getByLabelText('Access token'), { target: { value: 'bad-tok' } });
    fireEvent.click(screen.getByRole('button', { name: 'Find ticket' }));
    expect(await screen.findByText(/not accepted for this Ticket ID/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Find ticket' }));
    expect(await screen.findByText(/No ticket was found/i)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Access token'), { target: { value: 'valid-tok-999' } });
    fireEvent.click(screen.getByRole('button', { name: 'Find ticket' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Ticket details' })).toBeInTheDocument();
    expect(screen.getByText('GRV-00999')).toBeInTheDocument();
    expect(getSpy).toHaveBeenCalledWith('GRV-00999', 'valid-tok-999');

    // Origin isolation check: token saved ONLY for 127.0.0.1:5050, NOT 10.0.2.2:5050
    expect(await getTicketToken(origin, 'GRV-00999')).toBe('valid-tok-999');
    expect(await getTicketToken('http://10.0.2.2:5050', 'GRV-00999')).toBeNull();
  });

  it('confirms resolution, handles dispute/reopen with reason, and removes locally safely', async () => {
    await saveTicketToken(origin, 'GRV-00804', 'tok-804');
    const confirmSpy = vi.spyOn(client, 'confirmCitizenTicket').mockResolvedValueOnce({
      status: 200,
      headers: {},
      data: makeTicket({ status: 'Closed', allowed_citizen_transitions: ['In Progress'] }),
    });
    const disputeSpy = vi.spyOn(client, 'disputeCitizenTicket').mockResolvedValueOnce({
      status: 200,
      headers: {},
      data: makeTicket({
        status: 'In Progress',
        disputed: 1,
        citizen_feedback: 'Water leaking again',
        allowed_citizen_transitions: [],
      }),
    });
    vi.spyOn(client, 'getCitizenTicket').mockResolvedValue({
      status: 200,
      headers: {},
      data: makeTicket(),
    });

    const onTicketsChanged = vi.fn();
    render(
      <CitizenApp
        client={client}
        connected
        storageMode="android-keystore"
        savedTicketIds={['GRV-00804']}
        onTicketsChanged={onTicketsChanged}
      />
    );

    fireEvent.click(within(screen.getByRole('navigation')).getByRole('button', { name: /My Tickets/ }));
    fireEvent.click(await screen.findByRole('tab', { name: /Action needed/ }));
    const card = (await screen.findByText('GRV-00804')).closest('button')!;
    expect(card).toHaveTextContent('Leak repaired by field crew.');
    expect(card).not.toHaveTextContent('[GRV-00804]');
    fireEvent.click(card);

    // Confirm resolution flow (UX-04 direct question wording)
    fireEvent.click(await screen.findByRole('button', { name: "Yes, it's fixed" }));
    fireEvent.click(await screen.findByRole('button', { name: 'Yes, confirm resolved' }));
    await waitFor(() => expect(confirmSpy).toHaveBeenCalledWith('GRV-00804'));
    expect(await screen.findByText(/Your complaint is now closed/i)).toBeInTheDocument();

    // Closed ticket shows ONLY Reopen complaint (no Confirm resolution!)
    expect(screen.queryByRole('button', { name: "Yes, it's fixed" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Reopen complaint' }));
    fireEvent.change(screen.getByLabelText(/Tell us what is still unresolved/i), {
      target: { value: 'Water leaking again' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Send feedback' }));
    await waitFor(() => expect(disputeSpy).toHaveBeenCalledWith('GRV-00804', 'Water leaking again'));
    expect(await screen.findByText(/reopened for officer review/i)).toBeInTheDocument();

    // Remove locally warns that server copy is NOT deleted
    fireEvent.click(screen.getByRole('button', { name: 'Remove from this device' }));
    expect(await screen.findByText(/does NOT delete your complaint from the government server/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Remove from device' }));
    await waitFor(() => expect(onTicketsChanged).toHaveBeenCalled());
    expect(await getTicketToken(origin, 'GRV-00804')).toBeNull();
  });

  it('reconciles via GET on HTTP 409 conflict and ambiguous timeout without blind retry', async () => {
    const getSpy = vi
      .spyOn(client, 'getCitizenTicket')
      .mockResolvedValueOnce({ status: 200, headers: {}, data: makeTicket() })
      .mockResolvedValueOnce({ status: 200, headers: {}, data: makeTicket() })
      .mockResolvedValueOnce({
        status: 200,
        headers: {},
        data: makeTicket({ status: 'Closed', allowed_citizen_transitions: ['In Progress'] }),
      })
      .mockResolvedValueOnce({
        status: 200,
        headers: {},
        data: makeTicket({ status: 'In Progress', allowed_citizen_transitions: [] }),
      });

    vi.spyOn(client, 'confirmCitizenTicket').mockRejectedValueOnce(
      new ApiError({ kind: 'http', status: 409, message: 'conflict' })
    );
    vi.spyOn(client, 'disputeCitizenTicket').mockRejectedValueOnce(
      new ApiError({ kind: 'timeout', message: 'timeout' })
    );

    render(
      <CitizenApp
        client={client}
        connected
        storageMode="android-keystore"
        savedTicketIds={['GRV-00804']}
      />
    );

    fireEvent.click(within(screen.getByRole('navigation')).getByRole('button', { name: /My Tickets/ }));
    fireEvent.click(await screen.findByText('GRV-00804'));

    fireEvent.click(await screen.findByRole('button', { name: "Yes, it's fixed" }));
    fireEvent.click(await screen.findByRole('button', { name: 'Yes, confirm resolved' }));
    expect(await screen.findByText(/status changed on the server/i)).toBeInTheDocument();

    // Now test ambiguous timeout on reopen -> reconciles via GET
    fireEvent.click(await screen.findByRole('button', { name: 'Reopen complaint' }));
    fireEvent.change(screen.getByLabelText(/Tell us what is still unresolved/i), {
      target: { value: 'Issue persists' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Send feedback' }));
    expect(await screen.findByText(/could not confirm whether your update finished/i)).toBeInTheDocument();
    expect(getSpy.mock.calls.length).toBeGreaterThanOrEqual(4);

    // Back from Ticket Detail returns to My Tickets list
    act(() => {
      dismissTopOverlay();
    });
    expect(await screen.findByRole('heading', { level: 1, name: 'My Tickets' })).toBeInTheDocument();
  });

  it('loads newest 25 of 30 saved tickets first and exposes older 5 without deleting any token', async () => {
    const savedIds: string[] = [];
    for (let i = 1; i <= 30; i += 1) {
      const gid = `GRV-${String(i).padStart(5, '0')}`;
      savedIds.push(gid);
      await saveTicketToken(origin, gid, `tok-${i}`);
    }

    expect(sortTicketIdsNewestFirst(['GRV-00009', 'GRV-00010', 'GRV-00002'])).toEqual([
      'GRV-00010',
      'GRV-00009',
      'GRV-00002',
    ]);

    const getSpy = vi.spyOn(client, 'getCitizenTicket').mockImplementation(async (gid: string) => ({
      status: 200,
      headers: {},
      data: makeTicket({ grievance_id: gid, masked_text: `Complaint ${gid}` }),
    }));

    render(
      <CitizenApp
        client={client}
        connected
        storageMode="android-keystore"
        savedTicketIds={savedIds}
      />
    );

    // Home recent activity shows the 2 newest tickets first (GRV-00030, GRV-00029)
    expect(await screen.findByText('GRV-00030')).toBeInTheDocument();
    expect(screen.getByText('GRV-00029')).toBeInTheDocument();
    expect(getSpy).toHaveBeenCalledWith('GRV-00030');
    expect(getSpy).not.toHaveBeenCalledWith('GRV-00001');

    // Open My Tickets -> Load older tickets (5) fetches remaining 5 tickets
    fireEvent.click(within(screen.getByRole('navigation')).getByRole('button', { name: /My Tickets/ }));
    const loadOlderBtn = await screen.findByRole('button', { name: /Load older tickets \(5\)/i });
    fireEvent.click(loadOlderBtn);

    expect(await screen.findByText('GRV-00001')).toBeInTheDocument();
    expect(screen.getByText('GRV-00005')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Load older tickets/i })).not.toBeInTheDocument();

    // All 30 access tokens remain intact in storage
    for (let i = 1; i <= 30; i += 1) {
      const gid = `GRV-${String(i).padStart(5, '0')}`;
      expect(await getTicketToken(origin, gid)).toBe(`tok-${i}`);
    }
  });
});
