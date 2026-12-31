import { useCallback, useEffect, useRef, useState } from 'react';
import type { AxiomApiClient } from '../api/client';
import { ApiError } from '../api/errors';
import type { IntakeResponse } from '../api/types';
import {
  MAX_AUDIO_BYTES,
  MAX_RECORDING_SECONDS,
  checkMicPermission,
  deleteTempAudio,
  openAppSettingsForMic,
  pauseAudioPlayback,
  requestMicPermission,
  resolveAudioBlob,
  startAudioCapture,
  startAudioPlayback,
  stopAudioCapture,
  stopAudioPlayback,
  subscribeAudioEvents,
  validateAudioFile,
  type MicPermissionStatus,
  type RecordedAudioMeta,
} from '../audio/voiceService';
import {
  Button,
  ConfirmDialog,
  FileUploadControl,
  KeyboardIcon,
  MicIcon,
  NotificationBanner,
  TextArea,
  VoiceRecorder,
} from '../components/ui';
import type { CitizenStrings } from '../i18n/citizen';
import { registerOverlay } from '../navigation/overlayStack';
import { MAX_COMPLAINT_CHARS } from './types';

export interface VoiceIntakePanelProps {
  client: AxiomApiClient;
  connected: boolean;
  strings: CitizenStrings;
  existingTypedText: string;
  onApplyTranscript: (text: string, locality?: string, intake?: IntakeResponse | null) => void;
  /** Optional 6-tap shortcut: proceed directly to Draft Review (never auto-submits). */
  onProceedToReview?: (text: string, locality?: string, intake?: IntakeResponse | null) => void;
  onSwitchToText: () => void;
}

export function VoiceIntakePanel({
  client,
  connected,
  strings: s,
  existingTypedText,
  onApplyTranscript,
  onProceedToReview,
  onSwitchToText,
}: VoiceIntakePanelProps) {
  const [micPerm, setMicPerm] = useState<MicPermissionStatus | null>(null);
  const [showRationale, setShowRationale] = useState(false);
  const [permBusy, setPermBusy] = useState(false);

  const [recState, setRecState] = useState<'idle' | 'recording' | 'recorded'>('idle');
  const [elapsedSec, setElapsedSec] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [audioMeta, setAudioMeta] = useState<RecordedAudioMeta | null>(null);

  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [interruptNote, setInterruptNote] = useState<string | null>(null);

  const [transcribing, setTranscribing] = useState(false);
  const [transcribeError, setTranscribeError] = useState<string | null>(null);
  const [intakeResult, setIntakeResult] = useState<IntakeResponse | null>(null);
  const [originalTranscript, setOriginalTranscript] = useState('');
  const [editedTranscript, setEditedTranscript] = useState('');
  const [replaceDialogOpen, setReplaceDialogOpen] = useState(false);
  const [retranscribeDialogOpen, setRetranscribeDialogOpen] = useState(false);

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const requestSeqRef = useRef(0);
  const recStateRef = useRef(recState);
  recStateRef.current = recState;
  const audioRef = useRef<RecordedAudioMeta | null>(audioMeta);
  audioRef.current = audioMeta;

  const stopTimer = useCallback(() => {
    if (timerRef.current !== null) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const startTimer = useCallback(() => {
    stopTimer();
    setElapsedSec(0);
    const t0 = Date.now();
    timerRef.current = setInterval(() => {
      const secs = Math.floor((Date.now() - t0) / 1000);
      setElapsedSec(Math.min(MAX_RECORDING_SECONDS, secs));
    }, 500);
  }, [stopTimer]);

  // Initial non-intrusive permission check + native interruption event listeners
  useEffect(() => {
    let mounted = true;
    void checkMicPermission().then((status) => {
      if (mounted) setMicPerm(status);
    });

    let unsub: (() => void) | null = null;
    void subscribeAudioEvents({
      onRecordingInterrupted: (ev) => {
        if (!mounted) return;
        stopTimer();
        setIsPlaying(false);
        if (ev.reason === 'max_duration') {
          setInterruptNote(s.voiceMaxDurationNote);
        } else {
          setInterruptNote(s.voiceInterruptedNote);
        }
        if (!ev.empty && ev.fileId && ev.fileName && ev.mimeType) {
          setAudioMeta({
            source: 'recorded',
            fileId: ev.fileId,
            fileName: ev.fileName,
            mimeType: ev.mimeType,
            sizeBytes: ev.sizeBytes ?? 0,
            durationMs: ev.durationMs ?? 0,
          });
          setElapsedSec(Math.max(1, Math.round((ev.durationMs ?? 0) / 1000)));
          setRecState('recorded');
        } else {
          setRecState('idle');
          setVoiceError(s.voiceEmptyErr);
        }
      },
      onPlaybackEnded: () => {
        if (mounted) setIsPlaying(false);
      },
      onPlaybackInterrupted: () => {
        if (mounted) setIsPlaying(false);
      },
    }).then((fn) => {
      if (mounted) {
        unsub = fn;
      } else {
        fn();
      }
    });

    return () => {
      mounted = false;
      stopTimer();
      abortRef.current?.abort();
      unsub?.();
      // Release mic immediately if unmounted while recording
      if (recStateRef.current === 'recording') {
        void stopAudioCapture().catch(() => {});
      }
      void stopAudioPlayback().catch(() => {});
    };
  }, [s.voiceEmptyErr, s.voiceInterruptedNote, s.voiceMaxDurationNote, stopTimer]);

  const handleStopRecording = useCallback(async () => {
    stopTimer();
    try {
      const captured = await stopAudioCapture();
      setAudioMeta(captured);
      setElapsedSec(Math.max(1, Math.round(captured.durationMs / 1000)));
      setRecState('recorded');
      setVoiceError(null);
      setTranscribeError(null);
    } catch (err) {
      setRecState('idle');
      const msg = err instanceof Error ? err.message : '';
      if (/EMPTY/i.test(msg)) {
        setVoiceError(s.voiceEmptyErr);
      } else {
        setVoiceError(s.voiceMicUnavailableErr);
      }
    }
  }, [s.voiceEmptyErr, s.voiceMicUnavailableErr, stopTimer]);

  // Android Back during active recording stops recording safely instead of leaving mic live.
  useEffect(() => {
    if (recState !== 'recording') return;
    return registerOverlay('voice-recording', () => {
      void handleStopRecording();
    });
  }, [recState, handleStopRecording]);

  const beginCapture = useCallback(async () => {
    requestSeqRef.current += 1;
    abortRef.current?.abort();
    setTranscribing(false);
    setVoiceError(null);
    setFileError(null);
    setInterruptNote(null);
    setTranscribeError(null);
    setIntakeResult(null);
    setOriginalTranscript('');
    setEditedTranscript('');
    setIsPlaying(false);

    if (audioRef.current) {
      await deleteTempAudio(audioRef.current);
      setAudioMeta(null);
    }

    try {
      await startAudioCapture();
      setRecState('recording');
      startTimer();
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      setRecState('idle');
      if (/PERMISSION_DENIED|NotAllowed/i.test(msg)) {
        const updated = await checkMicPermission();
        setMicPerm(updated);
      } else {
        setVoiceError(s.voiceMicUnavailableErr);
      }
    }
  }, [s.voiceMicUnavailableErr, startTimer]);

  const handleRequestAndStart = async () => {
    if (permBusy) return;
    setShowRationale(false);
    setPermBusy(true);
    try {
      const updated = await requestMicPermission();
      setMicPerm(updated);
      if (updated.state === 'granted') {
        await beginCapture();
      }
    } finally {
      setPermBusy(false);
    }
  };

  const handleStartClick = async () => {
    if (permBusy || showRationale || recState === 'recording') return;
    setVoiceError(null);
    setPermBusy(true);
    try {
      const current = await checkMicPermission();
      setMicPerm(current);
      if (current.state === 'granted') {
        await beginCapture();
        return;
      }
      if (current.permanentlyDenied) {
        return;
      }
      // Show concise rationale before triggering the OS permission prompt
      setShowRationale(true);
    } finally {
      setPermBusy(false);
    }
  };

  const handleTogglePlayback = async () => {
    if (!audioMeta) return;
    if (isPlaying) {
      await pauseAudioPlayback().catch(() => {});
      setIsPlaying(false);
      return;
    }
    try {
      await startAudioPlayback(audioMeta, () => setIsPlaying(false));
      setIsPlaying(true);
    } catch {
      setIsPlaying(false);
      setVoiceError(s.voiceMicUnavailableErr);
    }
  };

  const handleDeleteAudio = async () => {
    requestSeqRef.current += 1;
    abortRef.current?.abort();
    setTranscribing(false);
    await deleteTempAudio(audioMeta);
    setAudioMeta(null);
    setElapsedSec(0);
    setIsPlaying(false);
    setRecState('idle');
    setVoiceError(null);
    setFileError(null);
    setInterruptNote(null);
    setTranscribeError(null);
    setIntakeResult(null);
    setOriginalTranscript('');
    setEditedTranscript('');
  };

  const handleReRecord = async () => {
    await handleDeleteAudio();
    await handleStartClick();
  };

  const handleFileSelect = async (file: File | null) => {
    requestSeqRef.current += 1;
    abortRef.current?.abort();
    setTranscribing(false);
    setFileError(null);
    setTranscribeError(null);
    setIntakeResult(null);
    setOriginalTranscript('');
    setEditedTranscript('');
    setInterruptNote(null);
    if (!file) return;

    const check = validateAudioFile(file);
    if (check.error === 'empty') {
      setFileError(s.voiceEmptyErr);
      return;
    }
    if (check.error === 'too_large') {
      setFileError(s.voiceTooLargeFileErr);
      return;
    }
    if (check.error === 'unsupported_type') {
      setFileError(s.voiceUnsupportedFileErr);
      return;
    }

    if (audioMeta) {
      await deleteTempAudio(audioMeta);
    }
    setIsPlaying(false);
    setAudioMeta({
      source: 'file',
      fileName: file.name || 'audio-note.m4a',
      mimeType: check.mimeType,
      sizeBytes: file.size,
      durationMs: 0,
      blob: file,
    });
    setElapsedSec(0);
    setRecState('idle');
  };

  const mapTranscribeError = (err: unknown): string => {
    if (err instanceof ApiError) {
      if (err.kind === 'offline') return s.voiceTranscribeOfflineErr;
      if (err.kind === 'timeout') return s.voiceTranscribeTimeoutErr;
      if (err.status === 400) {
        if (/required for voice|transcription|provider/i.test(err.message)) {
          return s.voiceTranscribeUnavailableErr;
        }
        if (/unsupported/i.test(err.message)) return s.voiceUnsupportedFileErr;
        if (/empty/i.test(err.message)) return s.voiceEmptyErr;
        return s.voiceTranscribeUnavailableErr;
      }
      if (err.status === 413) return s.voiceTooLargeFileErr;
      if (err.status === 422) return s.voiceTranscribeIncompleteErr;
      if (err.status === 429) return s.voiceTranscribeRateLimitErr;
      return s.voiceTranscribeFailedErr;
    }
    return s.voiceTranscribeFailedErr;
  };

  const handleTranscribe = async () => {
    if (!audioMeta || transcribing) return;
    if (!connected) {
      setTranscribeError(s.voiceTranscribeOfflineErr);
      return;
    }

    await stopAudioPlayback().catch(() => {});
    setIsPlaying(false);
    setTranscribeError(null);
    setTranscribing(true);

    const seq = ++requestSeqRef.current;
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const resolved = await resolveAudioBlob(audioMeta);
      const res = await client.uploadIntakeAudio(
        resolved.blob,
        resolved.fileName,
        resolved.mimeType,
        { signal: controller.signal, timeoutMs: 40000 }
      );
      if (seq !== requestSeqRef.current) {
        return; // Discard stale response from superseded recording/file
      }
      setIntakeResult(res.data);
      const transcriptText = (res.data.raw_text || res.data.normalized_english || '').trim();
      const bounded = transcriptText.slice(0, MAX_COMPLAINT_CHARS);
      setOriginalTranscript(bounded);
      setEditedTranscript(bounded);
    } catch (err) {
      if (seq !== requestSeqRef.current) {
        return;
      }
      if (err instanceof ApiError && err.kind === 'aborted') {
        // Citizen cancelled explicitly; keep audio for retry without alarming error.
        setTranscribeError(null);
      } else {
        setTranscribeError(mapTranscribeError(err));
      }
    } finally {
      if (seq === requestSeqRef.current) {
        abortRef.current = null;
        setTranscribing(false);
      }
    }
  };

  const handleRetranscribeRequest = () => {
    if (
      intakeResult &&
      editedTranscript.trim() !== originalTranscript.trim()
    ) {
      setRetranscribeDialogOpen(true);
      return;
    }
    void handleTranscribe();
  };

  const handleCancelTranscribe = () => {
    requestSeqRef.current += 1;
    abortRef.current?.abort();
    abortRef.current = null;
    setTranscribing(false);
  };

  const handleApplyClick = () => {
    const clean = editedTranscript.trim();
    if (!clean) return;
    if (existingTypedText.trim().length > 0 && existingTypedText.trim() !== clean) {
      setReplaceDialogOpen(true);
      return;
    }
    const locality = intakeResult?.broad_location_locality || undefined;
    const isTranscriptEdited = clean !== originalTranscript.trim();
    onApplyTranscript(clean, locality, isTranscriptEdited ? null : intakeResult);
  };

  const handleDirectReviewClick = () => {
    const clean = editedTranscript.trim();
    if (!clean || !onProceedToReview) return;
    if (existingTypedText.trim().length > 0 && existingTypedText.trim() !== clean) {
      setReplaceDialogOpen(true);
      return;
    }
    const locality = intakeResult?.broad_location_locality || undefined;
    const isTranscriptEdited = clean !== originalTranscript.trim();
    onProceedToReview(clean, locality, isTranscriptEdited ? null : intakeResult);
  };

  const canDirectReview =
    Boolean(onProceedToReview) && existingTypedText.trim().length === 0;
  const hasAudio = audioMeta !== null;
  const showDeniedBanner = micPerm?.state === 'denied';
  const showNormalized =
    Boolean(intakeResult?.normalized_english) &&
    intakeResult!.normalized_english.trim().toLowerCase() !== editedTranscript.trim().toLowerCase();
  const storageStatusNote = transcribeError
    ? s.voiceRetainedAfterFailureNote
    : intakeResult
      ? s.voiceRetainedAfterSuccessNote
      : s.voiceLocalOnlyNote;

  return (
    <div className="space-y-4 pb-2">
      {showRationale && (
        <NotificationBanner
          tone="info"
          title={s.voiceMicRationaleTitle}
          message={s.voiceMicRationaleDesc}
          action={
            <div className="flex flex-wrap gap-2">
              <Button variant="primary" onClick={() => void handleRequestAndStart()}>
                {s.voiceAllowMicBtn}
              </Button>
              <Button variant="ghost" onClick={() => setShowRationale(false)}>
                {s.voiceCancelBtn}
              </Button>
            </div>
          }
        />
      )}

      {showDeniedBanner && (
        <NotificationBanner
          tone="warning"
          title={s.voiceMicDeniedTitle}
          message={
            micPerm.permanentlyDenied ? s.voiceMicPermDeniedDesc : s.voiceMicDeniedDesc
          }
          action={
            <div className="flex flex-wrap gap-2">
              {micPerm.permanentlyDenied ? (
                <Button variant="outline" onClick={() => void openAppSettingsForMic()}>
                  {s.voiceOpenSettingsBtn}
                </Button>
              ) : (
                <Button variant="outline" onClick={() => void handleRequestAndStart()}>
                  {s.voiceAllowMicBtn}
                </Button>
              )}
              <Button
                variant="ghost"
                leftIcon={<KeyboardIcon className="w-4 h-4" />}
                onClick={onSwitchToText}
              >
                {s.switchToText}
              </Button>
            </div>
          }
        />
      )}

      {interruptNote && <NotificationBanner tone="info" message={interruptNote} />}

      {voiceError && <NotificationBanner tone="danger" message={voiceError} />}

      {audioMeta?.source !== 'file' && !showRationale && (
        <VoiceRecorder
          state={recState}
          layout="centered"
          durationSeconds={elapsedSec}
          maxDurationSeconds={MAX_RECORDING_SECONDS}
          isPlaying={isPlaying}
          disabled={transcribing || permBusy || showRationale}
          labels={{
            idleTitle: s.voiceIdleTitle,
            idleSubtitle: s.voiceIdleSubtitle,
            recordBtn: s.voiceRecordBtn,
            recordingLabel: s.voiceRecordingLabel,
            stopBtn: s.voiceStopBtn,
            readyTitle: s.voiceReadyTitle,
            playAriaLabel: s.voicePlayAria,
            pauseAriaLabel: s.voicePauseAria,
            deleteAriaLabel: s.voiceDeleteAria,
            reRecordBtn: s.voiceReRecordBtn,
          }}
          {...(recState === 'recorded' ? { previewNotice: storageStatusNote } : {})}
          onStartRecord={() => void handleStartClick()}
          onStopRecord={() => void handleStopRecording()}
          onTogglePlayback={() => void handleTogglePlayback()}
          onReRecord={() => void handleReRecord()}
          onDelete={() => void handleDeleteAudio()}
        />
      )}

      {recState === 'recording' && (
        <p className="rounded-[12px] bg-[#e6f4ee] px-3 py-2 text-[14px] leading-[1.5] text-[#175242]">
          {s.voiceRecordingHint}
        </p>
      )}

      {audioMeta?.source === 'file' && recState !== 'recording' && (
        <div className="space-y-2">
          <FileUploadControl
            label={s.voiceOrUploadLabel}
            accept="audio/*"
            chooseLabel={s.voiceChooseAudioLabel}
            helperText={s.voiceFileHelper}
            maxBytes={MAX_AUDIO_BYTES}
            disabled={transcribing}
            {...(fileError ? { error: fileError } : {})}
            selectedFile={{
              name: audioMeta.fileName,
              sizeBytes: audioMeta.sizeBytes,
              mimeType: audioMeta.mimeType,
            }}
            onFileSelect={(f) => void handleFileSelect(f)}
            onClear={() => void handleDeleteAudio()}
          />
          <p className="text-[12px] text-[#526579] leading-[1.45]">{storageStatusNote}</p>
        </div>
      )}

      {/* Transcribe immediately after playback controls when audio is ready and not yet transcribed */}
      {hasAudio && recState !== 'recording' && !intakeResult && (
        <section className="space-y-3">
          {transcribeError && (
            <NotificationBanner
              tone="warning"
              message={transcribeError}
              action={
                <Button
                  variant="ghost"
                  leftIcon={<KeyboardIcon className="w-4 h-4" />}
                  onClick={onSwitchToText}
                >
                  {s.switchToText}
                </Button>
              }
            />
          )}

          {transcribing ? (
            <div className="ax-glass rounded-[16px] border border-[#dce5ee] p-4 space-y-3">
              <div className="flex items-center gap-3">
                <span
                  aria-hidden="true"
                  className="w-5 h-5 rounded-full border-2 border-[#1f6b56] border-t-transparent animate-spin shrink-0"
                />
                <p role="status" aria-live="polite" className="text-[14.5px] font-semibold text-[#0f1f30]">
                  {s.voiceTranscribingLabel}
                </p>
              </div>
              <Button variant="outline" fullWidth onClick={handleCancelTranscribe}>
                {s.voiceCancelBtn}
              </Button>
            </div>
          ) : (
            <Button
              variant="primary"
              size="lg"
              fullWidth
              leftIcon={<MicIcon className="w-5 h-5" />}
              onClick={() => void handleTranscribe()}
            >
              {transcribeError ? s.voiceRetryBtn : s.voiceTranscribeBtn}
            </Button>
          )}
        </section>
      )}

      {intakeResult && (
        <section className="ax-glass rounded-[16px] border border-[#1f6b56]/30 p-4 space-y-3">
          <h3 className="text-[15px] font-bold text-[#0f1f30]">{s.voiceTranscriptHeading}</h3>

          <TextArea
            label={s.voiceTranscriptLabel}
            value={editedTranscript}
            onChange={(e) => setEditedTranscript(e.target.value)}
            rows={4}
            maxLength={MAX_COMPLAINT_CHARS}
            showCount
          />

          {showNormalized && (
            <div className="rounded-[10px] bg-[#f4f7fa] border border-[#dce5ee] p-3 space-y-0.5">
              <p className="text-[12px] font-semibold text-[#526579]">
                {s.voiceNormalizedLabel}
              </p>
              <p className="text-[13.5px] text-[#0f1f30] leading-[1.45]">
                {intakeResult.normalized_english}
              </p>
            </div>
          )}

          <p className="text-[12px] text-[#526579] leading-[1.45]">
            {s.voiceNoAutoSubmitNote}
          </p>

          {canDirectReview ? (
            <>
              <Button
                variant="primary"
                size="lg"
                fullWidth
                disabled={editedTranscript.trim().length === 0 || transcribing}
                onClick={handleDirectReviewClick}
              >
                {s.voiceContinueToReviewBtn}
              </Button>
              <Button
                variant="outline"
                fullWidth
                disabled={editedTranscript.trim().length === 0 || transcribing}
                onClick={handleApplyClick}
              >
                {s.voiceEditInTextBtn}
              </Button>
            </>
          ) : (
            <Button
              variant="primary"
              size="lg"
              fullWidth
              disabled={editedTranscript.trim().length === 0 || transcribing}
              onClick={handleApplyClick}
            >
              {s.voiceUseTranscriptBtn}
            </Button>
          )}

          {transcribing ? (
            <Button variant="outline" fullWidth onClick={handleCancelTranscribe}>
              {s.voiceCancelBtn}
            </Button>
          ) : (
            <Button
              variant="outline"
              fullWidth
              onClick={handleRetranscribeRequest}
            >
              {s.voiceRetranscribeBtn}
            </Button>
          )}
        </section>
      )}

      {/* Upload control: full when idle, secondary replacement control when audio already exists */}
      {recState !== 'recording' && audioMeta?.source !== 'file' && (
        <div className="space-y-2 pt-1">
          <FileUploadControl
            label={hasAudio ? s.voiceReplaceAudioLabel : s.voiceOrUploadLabel}
            accept="audio/*"
            chooseLabel={s.voiceChooseAudioLabel}
            helperText={s.voiceFileHelper}
            maxBytes={MAX_AUDIO_BYTES}
            disabled={transcribing}
            {...(fileError ? { error: fileError } : {})}
            selectedFile={null}
            onFileSelect={(f) => void handleFileSelect(f)}
            onClear={() => void handleDeleteAudio()}
          />
        </div>
      )}

      <ConfirmDialog
        open={replaceDialogOpen}
        title={s.voiceReplaceDialogTitle}
        description={s.voiceReplaceDialogDesc}
        cancelLabel={s.voiceKeepTypedBtn}
        confirmLabel={s.voiceReplaceConfirmBtn}
        tone="primary"
        onConfirm={() => {
          setReplaceDialogOpen(false);
          const clean = editedTranscript.trim();
          const locality = intakeResult?.broad_location_locality || undefined;
          const isTranscriptEdited = clean !== originalTranscript.trim();
          onApplyTranscript(clean, locality, isTranscriptEdited ? null : intakeResult);
        }}
        onCancel={() => setReplaceDialogOpen(false)}
      />

      <ConfirmDialog
        open={retranscribeDialogOpen}
        title={s.voiceRetranscribeConfirmTitle}
        description={s.voiceRetranscribeConfirmDesc}
        cancelLabel={s.voiceKeepEditedTranscriptBtn}
        confirmLabel={s.voiceRetranscribeConfirmBtn}
        tone="danger"
        onConfirm={() => {
          setRetranscribeDialogOpen(false);
          void handleTranscribe();
        }}
        onCancel={() => setRetranscribeDialogOpen(false)}
      />
    </div>
  );
}
