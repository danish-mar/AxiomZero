import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AxiomApiClient } from '../../api/client';
import type { CitizenTicket } from '../../api/types';
import {
  getCitizenStrings,
  localizeLifecycleStatus,
  localizePriority,
} from '../../i18n/citizen';
import { VoiceRecorder } from '../../components/ui';
import * as voiceService from '../../audio/voiceService';
import { CitizenApp } from '../CitizenApp';
import { PendingSubmissionsScreen } from '../PendingSubmissionsScreen';
import { TicketDetailScreen } from '../TicketDetailScreen';
import { VoiceIntakePanel } from '../VoiceIntakePanel';

const BASE_CLIENT = new AxiomApiClient({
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

function makeTicket(overrides: Partial<CitizenTicket> = {}): CitizenTicket {
  return {
    grievance_id: 'GRV-00805',
    status: 'Pending Citizen Confirmation',
    priority: 'HIGH',
    category_id: 'CAT-01',
    category: 'Water Supply',
    subcategory: 'Leak',
    department_id: 'DEPT-01',
    department_name: 'Water Works',
    broad_location_taluka: 'Haveli',
    broad_location_locality: 'Station Road',
    raw_text: 'Broken pipe near main road',
    normalized_text: 'Broken pipe near main road',
    masked_text: 'Broken pipe near main road',
    ai_summary: 'Broken pipe near main road',
    resolution_text: 'Valve replaced and tested.',
    citizen_feedback: null,
    disputed: 0,
    sla_days: 5,
    due_date: '2027-01-05',
    submission_date: '2026-12-30',
    submitted_at: '2026-12-30T10:00:00+05:30',
    resolution_date: '2026-12-30',
    resolved_at: '2026-12-30T14:00:00+05:30',
    notifications: [],
    allowed_citizen_transitions: ['Closed', 'In Progress'],
    ...overrides,
  };
}

beforeEach(() => {
  vi.restoreAllMocks();
});

describe('M6.2 UX-01 Marathi precomposed ॲ typography', () => {
  it('bans decomposed U+0905 U+0945 across all app-owned Marathi strings', () => {
    const mr = getCitizenStrings('mr');
    const decomposed = /\u0905\u0945/;
    for (const [key, value] of Object.entries(mr)) {
      if (typeof value === 'string') {
        expect(decomposed.test(value), `Decomposed कॅ sequence found in mr.${key}`).toBe(false);
      }
    }
    expect(mr.appLangLabel).toContain('\u0972');
    expect(mr.lookupTokenLabel).toContain('\u0972');
  });
});

describe('M6.2 UX-03 localized status & priority labels', () => {
  it('localizes lifecycle statuses and priorities in EN, MR, and HI without altering raw backend values', () => {
    const mr = getCitizenStrings('mr');
    const hi = getCitizenStrings('hi');
    const en = getCitizenStrings('en');

    expect(localizeLifecycleStatus('In Progress', en)).toBe('In progress');
    expect(localizeLifecycleStatus('In Progress', mr)).toBe('प्रगतीपथावर');
    expect(localizeLifecycleStatus('In Progress', hi)).toBe('प्रगति पर');
    expect(localizeLifecycleStatus('Closed', mr)).toBe('बंद');
    expect(localizeLifecycleStatus('Resolved', hi)).toBe('समाधान हुआ');
    expect(localizePriority('HIGH', mr)).toBe('उच्च');
    expect(localizePriority('HIGH', hi)).toBe('उच्च');
    expect(localizePriority('NORMAL', en)).toBe('Medium');

    const ticket = makeTicket({ status: 'In Progress', priority: 'HIGH', allowed_citizen_transitions: [] });
    render(
      <TicketDetailScreen
        ticket={ticket}
        interfaceLang="hi"
        strings={hi}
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
    expect(screen.getByText('प्रगति पर')).toBeInTheDocument();
    expect(screen.getByText('उच्च')).toBeInTheDocument();
    expect(ticket.status).toBe('In Progress');
    expect(ticket.priority).toBe('HIGH');
  });
});

describe('M6.2 UX-04 direct resolution question', () => {
  it('renders direct question and both equal-prominence actions in EN/MR/HI and preserves confirm dialog & dispute sheet', () => {
    const en = getCitizenStrings('en');
    const { rerender } = render(
      <TicketDetailScreen
        ticket={makeTicket()}
        interfaceLang="en"
        strings={en}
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
    expect(screen.getByText('Has your problem been resolved?')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: "Yes, it's fixed" }));
    expect(screen.getByText(en.detailConfirmDialogTitle)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: en.voiceCancelBtn }));

    fireEvent.click(screen.getByRole('button', { name: "No, it's still unresolved" }));
    expect(screen.getByText(en.detailDisputeSheetTitle)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Close sheet' }));

    const mr = getCitizenStrings('mr');
    rerender(
      <TicketDetailScreen
        ticket={makeTicket()}
        interfaceLang="mr"
        strings={mr}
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
    expect(screen.getByText('तुमची समस्या सुटली आहे का?')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'होय, समस्या सुटली' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'नाही, अजूनही समस्या आहे' })).toBeInTheDocument();

    const hi = getCitizenStrings('hi');
    rerender(
      <TicketDetailScreen
        ticket={makeTicket()}
        interfaceLang="hi"
        strings={hi}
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
    expect(screen.getByText('क्या आपकी समस्या हल हो गई है?')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'हाँ, समस्या हल हो गई' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'नहीं, अभी भी समस्या है' })).toBeInTheDocument();

    // Closed ticket keeps reopen-only behavior when only In Progress is permitted.
    rerender(
      <TicketDetailScreen
        ticket={makeTicket({ status: 'Closed', allowed_citizen_transitions: ['In Progress'] })}
        interfaceLang="en"
        strings={en}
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
    expect(screen.queryByText('Has your problem been resolved?')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: en.detailReopenBtn })).toBeInTheDocument();
  });
});

describe('M6.2 UX-05 & UX-06 voice label & single rationale CTA', () => {
  it('shows visible localized Record label on centered microphone button', () => {
    const hi = getCitizenStrings('hi');
    render(
      <VoiceRecorder
        state="idle"
        layout="centered"
        durationSeconds={0}
        labels={{ recordBtn: hi.voiceRecordBtn, idleTitle: hi.voiceIdleTitle, idleSubtitle: hi.voiceIdleSubtitle }}
      />
    );
    const btn = screen.getByRole('button', { name: 'रिकॉर्ड' });
    expect(btn).toBeInTheDocument();
    expect(btn.textContent).toContain('रिकॉर्ड');
  });

  it('hides competing Record card during microphone permission rationale', async () => {
    vi.spyOn(voiceService, 'checkMicPermission').mockResolvedValue({ state: 'prompt', permanentlyDenied: false });
    vi.spyOn(voiceService, 'subscribeAudioEvents').mockResolvedValue(() => {});

    const en = getCitizenStrings('en');
    render(
      <VoiceIntakePanel
        client={BASE_CLIENT}
        connected
        strings={en}
        existingTypedText=""
        onApplyTranscript={vi.fn()}
        onSwitchToText={vi.fn()}
      />
    );

    const recordBtn = await screen.findByRole('button', { name: 'Record' });
    fireEvent.click(recordBtn);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Allow microphone' })).toBeInTheDocument();
    });
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Record' })).not.toBeInTheDocument();
  });
});

describe('M6.2 UX-07 flex BottomNav & UX-08 distinct retry labels', () => {
  it('renders non-fixed shrink-0 BottomNav inside h-dvh flex layout', () => {
    render(
      <CitizenApp
        client={BASE_CLIENT}
        connected
        storageMode="android-keystore"
        savedTicketIds={[]}
      />
    );
    const nav = screen.getByRole('navigation', { name: 'AXIOM ZERO' });
    expect(nav.className).not.toContain('fixed');
    expect(nav.className).toContain('shrink-0');
  });

  it('distinguishes read-only Try again, offline Send complaint, and protected Retry safely', () => {
    const en = getCitizenStrings('en');
    const mr = getCitizenStrings('mr');
    const hi = getCitizenStrings('hi');
    expect(en.retryBtn).toBe('Try again');
    expect(en.pendingSendBtn).toBe('Send complaint');
    expect(en.pendingRetryBtn).toBe('Retry safely');
    expect(mr.retryBtn).toBe('पुन्हा प्रयत्न करा');
    expect(mr.pendingSendBtn).toBe('तक्रार पाठवा');
    expect(hi.retryBtn).toBe('फिर से प्रयास करें');
    expect(hi.pendingSendBtn).toBe('शिकायत भेजें');

    render(
      <PendingSubmissionsScreen
        records={[
          {
            idempotencyKey: 'idem-wait',
            recoveryNonce: 'nonce-wait',
            payload: {
              raw_text: 'Waiting offline complaint',
              normalized_english: 'Waiting offline complaint',
              language: 'en',
            },
            origin: 'http://127.0.0.1:5050',
            createdAt: '2026-12-30T10:00:00Z',
            status: 'WAITING_CONNECTIVITY',
          },
          {
            idempotencyKey: 'idem-prot',
            recoveryNonce: 'nonce-prot',
            payload: {
              raw_text: 'Protected uncertain complaint',
              normalized_english: 'Protected uncertain complaint',
              language: 'en',
            },
            origin: 'http://127.0.0.1:5050',
            createdAt: '2026-12-30T11:00:00Z',
            status: 'UNCERTAIN',
            originalAttemptProtected: true,
          },
        ]}
        e05Enabled
        connected
        storageMode="android-keystore"
        busyKey={null}
        feedbackBanner={null}
        interfaceLang="en"
        strings={en}
        onRetry={vi.fn()}
        onRecover={vi.fn()}
        onDiscard={vi.fn()}
        onViewTicket={vi.fn()}
        onCheckMyTickets={vi.fn()}
        onNewComplaint={vi.fn()}
      />
    );
    expect(screen.getByRole('button', { name: 'Send complaint' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Retry safely' })).toBeInTheDocument();
  });
});
