import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AxiomApiClient } from '../../api/client';
import { __clearOverlaysForTests, dismissTopOverlay } from '../../navigation/overlayStack';
import { __resetStorageForTests } from '../../storage/secureStorage';
import { CitizenApp } from '../CitizenApp';
import { MAX_COMPLAINT_CHARS, validateComplaintText } from '../types';

const prefStore = new Map<string, string>();
vi.mock('@capacitor/preferences', () => ({
  Preferences: {
    get: vi.fn(async ({ key }: { key: string }) => ({ value: prefStore.get(key) ?? null })),
    set: vi.fn(async ({ key, value }: { key: string; value: string }) => {
      prefStore.set(key, value);
    }),
    remove: vi.fn(async ({ key }: { key: string }) => {
      prefStore.delete(key);
    }),
  },
}));

describe('M3.1 CitizenApp', () => {
  const client = new AxiomApiClient({ baseUrl: 'http://127.0.0.1:5050', devMode: true });

  beforeEach(() => {
    prefStore.clear();
    __clearOverlaysForTests();
    __resetStorageForTests();
    vi.restoreAllMocks();
  });

  it('validates empty, whitespace-only, and backend MAX_COMPLAINT_CHARS=2000 text', () => {
    expect(MAX_COMPLAINT_CHARS).toBe(2000);
    expect(validateComplaintText('')).toBe('empty');
    expect(validateComplaintText('   \n\t  ')).toBe('empty');
    expect(validateComplaintText('a'.repeat(2000))).toBe('ok');
    expect(validateComplaintText('a'.repeat(2001))).toBe('too_long');
  });

  it('shows honest empty state when zero saved tickets exist (no synthetic data)', async () => {
    render(
      <CitizenApp
        client={client}
        connected
        storageMode="android-keystore"
        savedTicketIds={[]}
      />
    );
    expect(await screen.findByText('No complaints saved yet')).toBeInTheDocument();
    expect(screen.queryByText('GRV-00804')).not.toBeInTheDocument();
  });

  it('persists interface language across restarts and offers no complaint language setting', async () => {
    const { unmount } = render(
      <CitizenApp
        client={client}
        connected
        storageMode="android-keystore"
        savedTicketIds={[]}
      />
    );

    fireEvent.click(within(screen.getByRole('navigation')).getByRole('button', { name: 'More' }));
    fireEvent.click(screen.getByRole('radio', { name: 'मराठी' }));
    await waitFor(() => expect(prefStore.get('axiom_interface_language')).toBe('mr'));
    expect(within(screen.getByRole('navigation')).getByRole('button', { name: 'मुख्यपृष्ठ' })).toBeInTheDocument();

    unmount();

    // Simulated restart: interface language restores to Marathi
    render(
      <CitizenApp
        client={client}
        connected
        storageMode="android-keystore"
        savedTicketIds={[]}
      />
    );
    const navAfter = await waitFor(() => screen.getByRole('navigation'));
    expect(await within(navAfter).findByRole('button', { name: 'मुख्यपृष्ठ' })).toBeInTheDocument();

    fireEvent.click(within(navAfter).getByRole('button', { name: 'नवीन तक्रार' }));
    expect(screen.queryByRole('radio')).not.toBeInTheDocument();
    expect(screen.getByText(/कोणत्याही भाषेत लिहा किंवा बोला/)).toBeInTheDocument();
  });

  it('preserves typed complaint across Voice/Text switching and tab navigation, and blocks submit until M3.3', async () => {
    vi.spyOn(client, 'parseIntakeText').mockResolvedValueOnce({
      status: 200,
      headers: {},
      data: {
        raw_text: 'पाणी पुरवठा दोन दिवसांपासून बंद आहे.',
        normalized_english: 'Water supply has been off for two days.',
        language: 'mr',
        broad_location_taluka: '',
        broad_location_locality: 'Station Road',
        ai_summary: 'Water supply outage.',
        missing_details: [],
        model: 'test-intake',
        latency_ms: 15,
      },
    });
    const fetchSpy = vi.spyOn(client, 'submitGrievanceSafe');
    render(
      <CitizenApp
        client={client}
        connected
        storageMode="memory-only"
        savedTicketIds={[]}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Type your complaint' }));
    const continueBtn = screen.getByRole('button', { name: 'Continue' });
    expect(continueBtn).toBeDisabled();

    const textarea = screen.getByLabelText('Describe your complaint');
    fireEvent.change(textarea, { target: { value: '   ' } });
    expect(continueBtn).toBeDisabled();

    fireEvent.change(textarea, { target: { value: 'पाणी पुरवठा दोन दिवसांपासून बंद आहे.' } });
    fireEvent.change(screen.getByLabelText(/Area or landmark/i), {
      target: { value: 'Station Road' },
    });
    expect(continueBtn).toBeEnabled();

    // Switch Voice -> Text preserves input
    fireEvent.click(screen.getByRole('tab', { name: 'Voice' }));
    expect(screen.getByRole('button', { name: 'Record' })).toBeInTheDocument();
    expect(screen.queryByText(/M3\.2/)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('tab', { name: 'Text' }));
    expect(screen.getByLabelText('Describe your complaint')).toHaveValue(
      'पाणी पुरवठा दोन दिवसांपासून बंद आहे.'
    );

    // Switch tab Home -> New Complaint preserves input
    const nav = within(screen.getByRole('navigation'));
    fireEvent.click(nav.getByRole('button', { name: 'Home' }));
    fireEvent.click(nav.getByRole('button', { name: 'New Complaint' }));
    expect(screen.getByLabelText('Describe your complaint')).toHaveValue(
      'पाणी पुरवठा दोन दिवसांपासून बंद आहे.'
    );
    expect(screen.getByLabelText(/Area or landmark/i)).toHaveValue('Station Road');

    // Continue opens Draft Review — zero POST /api/grievances calls until explicit Submit!
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
    expect(await screen.findByText('Review complaint')).toBeInTheDocument();
    expect(screen.queryByText(/M3\.3/)).not.toBeInTheDocument();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('guards unsent draft on Android Back with Continue editing, Keep draft, and Discard options', async () => {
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
      target: { value: 'Street light issue' },
    });

    // Simulate Android Back button on Compose tab -> choose Continue editing
    let handled = false;
    act(() => {
      handled = dismissTopOverlay();
    });
    expect(handled).toBe(true);
    expect(await screen.findByRole('alertdialog')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Continue editing' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Keep draft & go back' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Discard draft' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Continue editing' }));
    expect(screen.getByLabelText('Describe your complaint')).toHaveValue('Street light issue');

    // Back again -> Keep draft & go back
    act(() => {
      dismissTopOverlay();
    });
    fireEvent.click(await screen.findByRole('button', { name: 'Keep draft & go back' }));
    expect(screen.getByRole('button', { name: 'Type your complaint' })).toBeInTheDocument();

    // Re-enter compose and confirm text is still preserved
    fireEvent.click(screen.getByRole('button', { name: 'Type your complaint' }));
    expect(screen.getByLabelText('Describe your complaint')).toHaveValue('Street light issue');
  });

  it('preserves successfully loaded tickets when another ticket refresh fails and shows compact warning', async () => {
    const spy = vi.spyOn(client, 'getCitizenTicket').mockImplementation(async (id: string) => {
      if (id === 'GRV-001') {
        return {
          status: 200,
          headers: {},
          data: {
            grievance_id: 'GRV-001',
            status: 'In Progress',
            priority: 'MEDIUM',
            category_id: 'C1',
            category: 'Water Supply',
            subcategory: null,
            department_id: 'D1',
            department_name: 'Water Works',
            broad_location_taluka: null,
            broad_location_locality: null,
            raw_text: 'No water supply',
            normalized_text: 'No water supply',
            masked_text: 'No water supply',
            ai_summary: null,
            resolution_text: null,
            citizen_feedback: null,
            disputed: 0,
            sla_days: 3,
            due_date: '2027-01-03',
            submission_date: '2026-12-30',
            submitted_at: '2026-12-30',
            resolution_date: null,
            resolved_at: null,
            notifications: [],
            allowed_citizen_transitions: [],
          },
        };
      }
      throw new Error('network failed');
    });

    render(
      <CitizenApp
        client={client}
        connected
        storageMode="android-keystore"
        savedTicketIds={['GRV-001', 'GRV-002']}
      />
    );

    expect(await screen.findByText('GRV-001')).toBeInTheDocument();
    expect(screen.getByText(/Some saved complaints could not be refreshed/i)).toBeInTheDocument();
    expect(spy).toHaveBeenCalledTimes(2);
  });

  it('restores saved draft across simulated restart and clears it on discard', async () => {
    const { unmount } = render(
      <CitizenApp
        client={client}
        connected
        storageMode="memory-only"
        savedTicketIds={[]}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: 'Type your complaint' }));
    fireEvent.change(screen.getByLabelText('Describe your complaint'), {
      target: { value: 'Draft survives restart' },
    });
    // Wait for debounced save
    await new Promise((r) => setTimeout(r, 280));
    unmount();

    render(
      <CitizenApp
        client={client}
        connected
        storageMode="memory-only"
        savedTicketIds={[]}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: 'Type your complaint' }));
    expect(await screen.findByLabelText('Describe your complaint')).toHaveValue(
      'Draft survives restart'
    );

    // Discard clears draft
    fireEvent.click(screen.getByRole('button', { name: 'Clear draft' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Discard draft' }));
    await new Promise((r) => setTimeout(r, 280));
    fireEvent.click(screen.getByRole('button', { name: 'Type your complaint' }));
    expect(screen.getByLabelText('Describe your complaint')).toHaveValue('');
  });

  it('shows honest offline banner and memory-only storage warning', () => {
    render(
      <CitizenApp
        client={client}
        connected={false}
        storageMode="memory-only"
        savedTicketIds={[]}
      />
    );
    expect(screen.getByText('You are offline')).toBeInTheDocument();
    fireEvent.click(within(screen.getByRole('navigation')).getByRole('button', { name: 'More' }));
    expect(screen.getByText('Temporary memory mode')).toBeInTheDocument();
  });
});
