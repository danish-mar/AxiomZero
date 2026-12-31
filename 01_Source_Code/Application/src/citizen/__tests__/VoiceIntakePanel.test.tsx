import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AxiomApiClient } from '../../api/client';
import { ApiError } from '../../api/errors';
import {
  ALLOWED_AUDIO_MIMES,
  MAX_AUDIO_BYTES,
  normalizeAudioMime,
  validateAudioFile,
} from '../../audio/voiceService';
import * as voiceService from '../../audio/voiceService';
import { getCitizenStrings } from '../../i18n/citizen';
import { VoiceIntakePanel } from '../VoiceIntakePanel';

describe('M3.2 voice validation', () => {
  it('matches backend ALLOWED_AUDIO_MIMES and rejects empty, unsupported, and oversized audio', () => {
    expect(ALLOWED_AUDIO_MIMES.has('audio/mp4')).toBe(true);
    expect(ALLOWED_AUDIO_MIMES.has('audio/webm')).toBe(true);
    expect(ALLOWED_AUDIO_MIMES.has('audio/m4a')).toBe(true);
    expect(MAX_AUDIO_BYTES).toBe(10 * 1024 * 1024);

    expect(normalizeAudioMime('audio/webm;codecs=opus')).toBe('audio/webm');
    expect(normalizeAudioMime('', 'note.m4a')).toBe('audio/m4a');

    expect(validateAudioFile({ size: 0, type: 'audio/mp4', name: 'a.m4a' }).error).toBe('empty');
    expect(validateAudioFile({ size: 500, type: 'text/plain', name: 'a.txt' }).error).toBe(
      'unsupported_type'
    );
    expect(
      validateAudioFile({ size: MAX_AUDIO_BYTES + 1, type: 'audio/mp4', name: 'big.m4a' }).error
    ).toBe('too_large');
    expect(validateAudioFile({ size: 1024, type: 'audio/webm;codecs=opus', name: 'v.webm' })).toEqual(
      { error: null, mimeType: 'audio/webm' }
    );
  });
});

describe('M3.2 VoiceIntakePanel', () => {
  const client = new AxiomApiClient({ baseUrl: 'http://127.0.0.1:5050', devMode: true });
  const strings = getCitizenStrings('en');

  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(voiceService, 'checkMicPermission').mockResolvedValue({
      state: 'prompt',
      permanentlyDenied: false,
    });
    vi.spyOn(voiceService, 'subscribeAudioEvents').mockResolvedValue(() => {});
  });

  it('shows the speaking hint during capture and keeps timing past 30 seconds', async () => {
    vi.mocked(voiceService.checkMicPermission).mockResolvedValue({ state: 'granted', permanentlyDenied: false });
    vi.spyOn(voiceService, 'startAudioCapture').mockResolvedValue();
    vi.useFakeTimers();
    try {
      render(<VoiceIntakePanel client={client} connected strings={strings}
        existingTypedText="" onApplyTranscript={vi.fn()} onSwitchToText={vi.fn()} />);
      expect(screen.queryByText(strings.voiceRecordingHint)).toBeNull();
      await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Record' })); });
      expect(screen.getByText(strings.voiceRecordingHint)).toBeVisible();
      act(() => { vi.advanceTimersByTime(31000); });
      expect(screen.getByText('00:31 / 02:00')).toBeVisible();
    } finally {
      vi.useRealTimers();
    }
  });

  it('offers Settings after permanent denial without requesting a second permission prompt', async () => {
    vi.mocked(voiceService.checkMicPermission).mockResolvedValue({ state: 'denied', permanentlyDenied: true });
    const settings = vi.spyOn(voiceService, 'openAppSettingsForMic').mockResolvedValue();
    const request = vi.spyOn(voiceService, 'requestMicPermission');
    render(<VoiceIntakePanel client={client} connected strings={strings}
      existingTypedText="" onApplyTranscript={vi.fn()} onSwitchToText={vi.fn()} />);
    fireEvent.click(await screen.findByRole('button', { name: strings.voiceOpenSettingsBtn }));
    expect(settings).toHaveBeenCalledTimes(1);
    expect(request).not.toHaveBeenCalled();
  });

  it('shows microphone permission rationale before requesting OS permission', async () => {
    const reqSpy = vi.spyOn(voiceService, 'requestMicPermission').mockResolvedValue({
      state: 'denied',
      permanentlyDenied: false,
    });
    render(
      <VoiceIntakePanel
        client={client}
        connected
        strings={strings}
        existingTypedText=""
        onApplyTranscript={vi.fn()}
        onSwitchToText={vi.fn()}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Record' }));
    expect(await screen.findByText('Microphone access needed')).toBeInTheDocument();
    expect(reqSpy).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Allow microphone' }));
    await waitFor(() => expect(reqSpy).toHaveBeenCalledTimes(1));
    expect(await screen.findByText('Microphone access denied')).toBeInTheDocument();
  });

  it('validates picked audio, handles recoverable 502 preserving audio, and retries cleanly', async () => {
    const submitSpy = vi.spyOn(client, 'submitGrievanceSafe');
    const uploadSpy = vi
      .spyOn(client, 'uploadIntakeAudio')
      .mockRejectedValueOnce(new ApiError({ kind: 'http', status: 502, message: 'STT error' }))
      .mockResolvedValueOnce({
        status: 200,
        data: {
          raw_text: 'पाणी पुरवठा बंद आहे',
          normalized_english: 'Water supply is stopped',
          language: 'mr',
          broad_location_taluka: '',
          broad_location_locality: 'Station Road',
          ai_summary: 'Water supply is stopped',
          missing_details: [],
          model: 'gemini-3.1-flash-lite (voice)',
          latency_ms: 410,
        },
      });

    const onApply = vi.fn();
    render(
      <VoiceIntakePanel
        client={client}
        connected
        strings={strings}
        existingTypedText=""
        onApplyTranscript={onApply}
        onSwitchToText={vi.fn()}
      />
    );

    const fileInput = screen.getByLabelText(/Choose audio file/i);
    const badFile = new File(['abc'], 'notes.txt', { type: 'text/plain' });
    fireEvent.change(fileInput, { target: { files: [badFile] } });
    expect(await screen.findByText(/Unsupported audio format/i)).toBeInTheDocument();

    const goodFile = new File([new Uint8Array([1, 2, 3, 4])], 'voice.m4a', { type: 'audio/mp4' });
    fireEvent.change(fileInput, { target: { files: [goodFile] } });

    fireEvent.click(await screen.findByRole('button', { name: 'Transcribe voice note' }));
    expect(await screen.findByText(/Could not transcribe right now/i)).toBeInTheDocument();
    // Audio file stays available for safe retry
    const retryBtn = screen.getByRole('button', { name: 'Try transcription again' });
    fireEvent.click(retryBtn);

    expect(await screen.findByText('Review transcript')).toBeInTheDocument();
    expect(screen.getByDisplayValue('पाणी पुरवठा बंद आहे')).toBeInTheDocument();
    expect(screen.getByText('Water supply is stopped')).toBeInTheDocument();
    expect(uploadSpy).toHaveBeenCalledTimes(2);
    expect(submitSpy).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Use this text in complaint' }));
    expect(onApply).toHaveBeenCalledWith(
      'पाणी पुरवठा बंद आहे',
      'Station Road',
      expect.objectContaining({ normalized_english: 'Water supply is stopped' })
    );
  });

  it('guards edited transcript before retranscribing and discards stale async responses', async () => {
    let resolveFirst!: (val: { status: number; data: typeof firstData }) => void;
    const firstData = {
      raw_text: 'Stale transcript',
      normalized_english: 'Stale transcript',
      language: 'en',
      broad_location_taluka: '',
      broad_location_locality: '',
      ai_summary: 'Stale transcript',
      missing_details: [],
      model: 'gemini-3.1-flash-lite (voice)',
      latency_ms: 100,
    };
    const uploadSpy = vi
      .spyOn(client, 'uploadIntakeAudio')
      .mockImplementationOnce(
        () =>
          new Promise((res) => {
            resolveFirst = res;
          })
      )
      .mockResolvedValueOnce({
        status: 200,
        data: {
          ...firstData,
          raw_text: 'Fresh transcript',
          normalized_english: 'Fresh transcript',
          ai_summary: 'Fresh transcript',
        },
      });

    render(
      <VoiceIntakePanel
        client={client}
        connected
        strings={strings}
        existingTypedText=""
        onApplyTranscript={vi.fn()}
        onSwitchToText={vi.fn()}
      />
    );

    const fileInput = screen.getByLabelText(/Choose audio file/i);
    const f1 = new File([new Uint8Array([1, 2])], 'first.m4a', { type: 'audio/mp4' });
    fireEvent.change(fileInput, { target: { files: [f1] } });
    fireEvent.click(await screen.findByRole('button', { name: 'Transcribe voice note' }));
    await waitFor(() => expect(uploadSpy).toHaveBeenCalledTimes(1));

    // Delete file while first transcription is in-flight, then resolve stale request
    fireEvent.click(screen.getByRole('button', { name: /Remove first\.m4a/i }));
    resolveFirst({ status: 200, data: firstData });
    await new Promise((r) => setTimeout(r, 20));
    expect(screen.queryByDisplayValue('Stale transcript')).not.toBeInTheDocument();

    // Pick new file, transcribe, edit text, then confirm retranscription guard
    const f2 = new File([new Uint8Array([3, 4])], 'second.m4a', { type: 'audio/mp4' });
    fireEvent.change(screen.getByLabelText(/Choose audio file/i), { target: { files: [f2] } });
    fireEvent.click(await screen.findByRole('button', { name: 'Transcribe voice note' }));
    const box = await screen.findByDisplayValue('Fresh transcript');
    fireEvent.change(box, { target: { value: 'My corrected transcript' } });
    fireEvent.click(screen.getByRole('button', { name: 'Transcribe again' }));
    expect(await screen.findByText('Discard your transcript edits?')).toBeInTheDocument();
  });

  it('never silently overwrites existing typed complaint text', async () => {
    vi.spyOn(client, 'uploadIntakeAudio').mockResolvedValueOnce({
      status: 200,
      data: {
        raw_text: 'New voice transcript',
        normalized_english: 'New voice transcript',
        language: 'en',
        broad_location_taluka: '',
        broad_location_locality: '',
        ai_summary: 'New voice transcript',
        missing_details: [],
        model: 'gemini-3.1-flash-lite (voice)',
        latency_ms: 250,
      },
    });
    const onApply = vi.fn();
    render(
      <VoiceIntakePanel
        client={client}
        connected
        strings={strings}
        existingTypedText="Existing typed text"
        onApplyTranscript={onApply}
        onSwitchToText={vi.fn()}
      />
    );

    const fileInput = screen.getByLabelText(/Choose audio file/i);
    const goodFile = new File([new Uint8Array([1, 2, 3])], 'voice.m4a', { type: 'audio/mp4' });
    fireEvent.change(fileInput, { target: { files: [goodFile] } });
    fireEvent.click(await screen.findByRole('button', { name: 'Transcribe voice note' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Use this text in complaint' }));

    // Must ask explicitly before overwriting
    expect(await screen.findByRole('alertdialog')).toBeInTheDocument();
    expect(onApply).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Keep my typed text' }));
    expect(onApply).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Use this text in complaint' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Replace with transcript' }));
    expect(onApply).toHaveBeenCalledWith(
      'New voice transcript',
      undefined,
      expect.objectContaining({ raw_text: 'New voice transcript' })
    );
  });

  it('handles missing provider key HTTP 400 honestly without fabricating transcript', async () => {
    vi.spyOn(client, 'uploadIntakeAudio').mockRejectedValueOnce(
      new ApiError({
        kind: 'http',
        status: 400,
        message: 'GEMINI_API_KEY is required for voice note transcription.',
      })
    );
    render(
      <VoiceIntakePanel
        client={client}
        connected
        strings={strings}
        existingTypedText=""
        onApplyTranscript={vi.fn()}
        onSwitchToText={vi.fn()}
      />
    );

    const fileInput = screen.getByLabelText(/Choose audio file/i);
    const goodFile = new File([new Uint8Array([1, 2, 3])], 'voice.wav', { type: 'audio/wav' });
    fireEvent.change(fileInput, { target: { files: [goodFile] } });
    fireEvent.click(await screen.findByRole('button', { name: 'Transcribe voice note' }));
    expect(await screen.findByText(/currently unavailable on the server/i)).toBeInTheDocument();
    expect(screen.queryByText('Review transcript')).not.toBeInTheDocument();
  });
});
