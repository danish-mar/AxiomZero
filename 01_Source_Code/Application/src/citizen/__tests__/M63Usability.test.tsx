import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { BottomSheet } from '../../components/ui';
import { getCitizenStrings } from '../../i18n/citizen';
import { DraftReviewScreen } from '../DraftReviewScreen';
import { snapshotFromIntake } from '../draftReview';
import { displayUpdate } from '../ticketHelpers';

describe('M6.3 citizen copy and focus', () => {
  it.each(['en', 'mr', 'hi'] as const)('formats only known leading tags in %s', lang => {
    const s = getCitizenStrings(lang);
    expect(displayUpdate(' [GRV-00804] Routed', s)).toBe('Routed');
    expect(displayUpdate('[AI-Assisted Estimate] [GRV-00804] Three days', s))
      .toBe(s.aiEstimateLabel + ' · Three days');
    expect(displayUpdate('[Urgent] Check [GRV-00804]', s)).toBe('[Urgent] Check [GRV-00804]');
    expect(s.privacyCardDesc).not.toMatch(/token|logs|टोकन|लॉग/i);
    expect(s.areaPlaceholder).toBe(s.reviewLocalityPlaceholder);
    expect(s.areaPlaceholder).not.toContain(',');
    expect(s.voiceRetryBtn).not.toBe(s.pendingRetryBtn);
  });

  it('suppresses equivalent summaries but keeps distinct summaries and edit notices', () => {
    const s = getCitizenStrings('en');
    const text = 'Water supply stopped.';
    const snap = snapshotFromIntake(text, {
      raw_text: text, normalized_english: text, ai_summary: ' Water  supply\nstopped. ',
      language: 'en', broad_location_taluka: '', broad_location_locality: '',
      missing_details: [], model: 'test', latency_ms: 0,
    });
    const props = {
      snapshot: snap, strings: s, edits: { normalizedText: text, taluka: '', locality: '' },
      connected: true, submitting: false, submitError: null, intakeWarning: null,
      onChangeEdits: vi.fn(), onSubmit: vi.fn(), onBackToEdit: vi.fn(),
    };
    const view = render(<DraftReviewScreen {...props} />);
    expect(screen.queryByText(s.reviewSummaryLabel)).toBeNull();
    view.rerender(<DraftReviewScreen {...props} snapshot={{ ...snap, aiSummary: 'Water outage' }} />);
    expect(screen.getByText('Water outage')).toBeVisible();
    view.rerender(<DraftReviewScreen {...props} edits={{ ...props.edits, locality: 'Road' }} />);
    expect(screen.getByText(s.reviewSummaryEditedNote)).toBeVisible();
    expect(snap.aiSummary).toBe('Water  supply\nstopped.');
  });

  it('starts on the sheet heading, wraps keyboard focus and restores the opener', async () => {
    const opener = document.createElement('button');
    document.body.append(opener);
    opener.focus();
    const { unmount } = render(
      <BottomSheet title="Details" open onClose={vi.fn()}><button>Done</button></BottomSheet>
    );
    const heading = screen.getByRole('heading', { name: 'Details' });
    await waitFor(() => expect(heading).toHaveFocus());
    fireEvent.keyDown(heading, { key: 'Tab', shiftKey: true });
    const last = screen.getByRole('button', { name: 'Done' });
    expect(last).toHaveFocus();
    fireEvent.keyDown(last, { key: 'Tab' });
    expect(screen.getByRole('button', { name: 'Close sheet' })).toHaveFocus();
    unmount();
    expect(opener).toHaveFocus();
    opener.remove();
  });
});
