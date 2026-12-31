import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AxiomApiClient } from '../../api/client';
import { subscribeNetworkState } from '../../api/network';
import * as voiceService from '../../audio/voiceService';
import { getCitizenStrings } from '../../i18n/citizen';
import { __resetStorageForTests } from '../../storage/secureStorage';
import { VoiceIntakePanel } from '../VoiceIntakePanel';

vi.mock('@capacitor/network', () => ({
  Network: {
    getStatus: vi.fn(async () => ({ connected: true, connectionType: 'wifi' })),
    addListener: vi.fn(async () => ({ remove: vi.fn(async () => {}) })),
  },
}));

vi.mock('@capacitor/preferences', () => ({
  Preferences: {
    get: vi.fn(async () => ({ value: null })),
    set: vi.fn(async () => {}),
    remove: vi.fn(async () => {}),
  },
}));

const CLIENT = new AxiomApiClient({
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

beforeEach(() => {
  vi.restoreAllMocks();
  __resetStorageForTests();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('M6.4 UX-19 offline banner debounce', () => {
  it('suppresses transient offline flickers, emits real disconnects after debounce, and cleans up on unsubscribe', () => {
    vi.useFakeTimers();
    const listener = vi.fn();
    const unsub = subscribeNetworkState(listener, { offlineDebounceMs: 800 });

    // Transient offline -> online before 800ms must NOT emit offline.
    act(() => {
      window.dispatchEvent(new Event('offline'));
      vi.advanceTimersByTime(500);
      window.dispatchEvent(new Event('online'));
    });
    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener).toHaveBeenLastCalledWith({ connected: true, connectionType: 'browser' });

    // Real disconnect emits after 800ms.
    act(() => {
      window.dispatchEvent(new Event('offline'));
      vi.advanceTimersByTime(799);
    });
    expect(listener).toHaveBeenCalledTimes(1);
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(listener).toHaveBeenCalledTimes(2);
    expect(listener).toHaveBeenLastCalledWith({ connected: false, connectionType: 'none' });

    // Unsubscribe cancels pending offline timer cleanly.
    act(() => {
      window.dispatchEvent(new Event('offline'));
      unsub();
      vi.advanceTimersByTime(1000);
    });
    expect(listener).toHaveBeenCalledTimes(2);
  });
});

describe('M6.4 UX-20 shorter 6-tap voice review shortcut', () => {
  it('offers direct Continue to review when typed draft is empty and preserves explicit confirmation', async () => {
    vi.spyOn(voiceService, 'checkMicPermission').mockResolvedValue({ state: 'granted', permanentlyDenied: false });
    vi.spyOn(voiceService, 'subscribeAudioEvents').mockResolvedValue(() => {});
    vi.spyOn(voiceService, 'resolveAudioBlob').mockResolvedValue({
      blob: new Blob(['audio-bytes'], { type: 'audio/mp4' }),
      fileName: 'note.m4a',
      mimeType: 'audio/mp4',
    });
    const intakePayload = {
      raw_text: 'Broken streetlight near bus stand',
      normalized_english: 'Broken streetlight near bus stand',
      language: 'en',
      broad_location_taluka: 'Haveli',
      broad_location_locality: 'Bus Stand',
      ai_summary: 'Broken streetlight near bus stand',
      missing_details: [],
      model: 'stub',
      latency_ms: 10,
    };
    vi.spyOn(CLIENT, 'uploadIntakeAudio').mockResolvedValue({
      status: 200,
      data: intakePayload,
    });

    const onApply = vi.fn();
    const onProceed = vi.fn();
    const en = getCitizenStrings('en');
    render(
      <VoiceIntakePanel
        client={CLIENT}
        connected
        strings={en}
        existingTypedText=""
        onApplyTranscript={onApply}
        onProceedToReview={onProceed}
        onSwitchToText={vi.fn()}
      />
    );

    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    fireEvent.change(fileInput, {
      target: { files: [new File(['audio-bytes'], 'note.m4a', { type: 'audio/mp4' })] },
    });

    fireEvent.click(await screen.findByRole('button', { name: en.voiceTranscribeBtn }));
    const directBtn = await screen.findByRole('button', { name: en.voiceContinueToReviewBtn });
    expect(screen.getByRole('button', { name: en.voiceEditInTextBtn })).toBeInTheDocument();

    fireEvent.click(directBtn);
    await waitFor(() => {
      expect(onProceed).toHaveBeenCalledWith(
        'Broken streetlight near bus stand',
        'Bus Stand',
        intakePayload
      );
    });
    expect(onApply).not.toHaveBeenCalled();
  });
});
