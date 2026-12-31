import { Capacitor, registerPlugin, type PluginListenerHandle } from '@capacitor/core';

/** Exact backend-verified allowlist from `src/demo_zero/web.py` (`ALLOWED_AUDIO_MIMES`). */
export const ALLOWED_AUDIO_MIMES: ReadonlySet<string> = new Set([
  'audio/webm',
  'audio/wav',
  'audio/x-wav',
  'audio/mpeg',
  'audio/mp4',
  'audio/ogg',
  'audio/m4a',
  'audio/x-m4a',
]);

/** Exact backend global upload limit from `src/demo_zero/web.py` (`MAX_CONTENT_LENGTH`). */
export const MAX_AUDIO_BYTES = 10 * 1024 * 1024;

/** Client safety cap matching STT latency & 2000-character complaint limit. */
export const MAX_RECORDING_SECONDS = 120;

const EXT_TO_MIME: Record<string, string> = {
  m4a: 'audio/m4a',
  mp4: 'audio/mp4',
  wav: 'audio/wav',
  mp3: 'audio/mpeg',
  mpeg: 'audio/mpeg',
  ogg: 'audio/ogg',
  webm: 'audio/webm',
};

export type MicPermissionState = 'granted' | 'prompt' | 'prompt-with-rationale' | 'denied';

export interface MicPermissionStatus {
  state: MicPermissionState;
  permanentlyDenied: boolean;
}

export interface RecordedAudioMeta {
  source: 'recorded' | 'file';
  fileId?: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  durationMs: number;
  blob?: Blob;
}

export interface RecordingInterruptedEvent {
  reason: 'backgrounded' | 'audio_focus_lost' | 'max_duration';
  empty: boolean;
  fileId?: string;
  fileName?: string;
  mimeType?: string;
  sizeBytes?: number;
  durationMs?: number;
}

interface AxiomAudioPluginInterface {
  checkMicrophonePermission(): Promise<MicPermissionStatus>;
  requestMicrophonePermission(): Promise<MicPermissionStatus>;
  openAppSettings(): Promise<void>;
  startRecording(): Promise<{ fileId: string; mimeType: string; maxDurationSeconds: number }>;
  stopRecording(): Promise<{
    fileId: string;
    fileName: string;
    mimeType: string;
    sizeBytes: number;
    durationMs: number;
  }>;
  readRecordingBase64(opts: { fileId: string }): Promise<{
    base64: string;
    mimeType: string;
    fileName: string;
    sizeBytes: number;
  }>;
  startPlayback(opts: { fileId: string }): Promise<{
    state: 'playing';
    positionMs: number;
    durationMs: number;
  }>;
  pausePlayback(): Promise<{
    state: 'paused' | 'idle';
    positionMs: number;
    durationMs: number;
  }>;
  stopPlayback(): Promise<void>;
  deleteRecording(opts: { fileId: string }): Promise<void>;
  cleanupRecordings(): Promise<{ deleted: number }>;
  addListener(
    eventName: 'recordingInterrupted',
    listener: (ev: RecordingInterruptedEvent) => void
  ): Promise<PluginListenerHandle>;
  addListener(
    eventName: 'playbackEnded',
    listener: (ev: { fileId: string }) => void
  ): Promise<PluginListenerHandle>;
  addListener(
    eventName: 'playbackInterrupted',
    listener: (ev: { reason: string }) => void
  ): Promise<PluginListenerHandle>;
}

const AxiomAudioNative = registerPlugin<AxiomAudioPluginInterface>('AxiomAudio');

export function normalizeAudioMime(rawMime: string | undefined, fileName?: string): string {
  const cleaned = (rawMime ?? '').split(';', 1)[0]?.trim().toLowerCase() ?? '';
  if (cleaned && cleaned !== 'application/octet-stream') {
    return cleaned;
  }
  if (fileName) {
    const ext = fileName.split('.').pop()?.trim().toLowerCase() ?? '';
    return EXT_TO_MIME[ext] ?? '';
  }
  return '';
}

export type AudioValidationError = 'empty' | 'unsupported_type' | 'too_large' | null;

export function validateAudioFile(file: {
  size: number;
  type?: string;
  name?: string;
}): { error: AudioValidationError; mimeType: string } {
  if (!file || file.size <= 0) {
    return { error: 'empty', mimeType: '' };
  }
  if (file.size > MAX_AUDIO_BYTES) {
    return { error: 'too_large', mimeType: normalizeAudioMime(file.type, file.name) };
  }
  const mimeType = normalizeAudioMime(file.type, file.name);
  if (!ALLOWED_AUDIO_MIMES.has(mimeType)) {
    return { error: 'unsupported_type', mimeType };
  }
  return { error: null, mimeType };
}

function base64ToBlob(b64: string, mimeType: string): Blob {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) {
    bytes[i] = bin.charCodeAt(i);
  }
  return new Blob([bytes], { type: mimeType });
}

// Browser fallback state (used only when running outside native Android)
let webRecorder: MediaRecorder | null = null;
let webStream: MediaStream | null = null;
let webChunks: Blob[] = [];
let webStartMs = 0;
let webPlayer: HTMLAudioElement | null = null;
let webPlayerUrl: string | null = null;

export async function checkMicPermission(): Promise<MicPermissionStatus> {
  if (Capacitor.isNativePlatform()) {
    return AxiomAudioNative.checkMicrophonePermission();
  }
  if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
    return { state: 'denied', permanentlyDenied: true };
  }
  try {
    if (navigator.permissions?.query) {
      const status = await navigator.permissions.query({
        name: 'microphone' as PermissionName,
      });
      if (status.state === 'granted') return { state: 'granted', permanentlyDenied: false };
      if (status.state === 'denied') return { state: 'denied', permanentlyDenied: true };
    }
  } catch {
    // Some browsers throw for microphone permission query; fall back to prompt.
  }
  return { state: 'prompt', permanentlyDenied: false };
}

export async function requestMicPermission(): Promise<MicPermissionStatus> {
  if (Capacitor.isNativePlatform()) {
    return AxiomAudioNative.requestMicrophonePermission();
  }
  if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
    return { state: 'denied', permanentlyDenied: true };
  }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    stream.getTracks().forEach((t) => t.stop());
    return { state: 'granted', permanentlyDenied: false };
  } catch {
    return { state: 'denied', permanentlyDenied: false };
  }
}

export async function openAppSettingsForMic(): Promise<void> {
  if (Capacitor.isNativePlatform()) {
    await AxiomAudioNative.openAppSettings();
  }
}

export async function startAudioCapture(): Promise<void> {
  if (Capacitor.isNativePlatform()) {
    await AxiomAudioNative.startRecording();
    return;
  }
  if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
    throw new Error('MIC_UNAVAILABLE');
  }
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const preferredMime =
    typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported?.('audio/webm')
      ? 'audio/webm'
      : '';
  const mr = preferredMime
    ? new MediaRecorder(stream, { mimeType: preferredMime })
    : new MediaRecorder(stream);
  webChunks = [];
  webStream = stream;
  webStartMs = Date.now();
  mr.ondataavailable = (e) => {
    if (e.data.size > 0) webChunks.push(e.data);
  };
  mr.start();
  webRecorder = mr;
}

export async function stopAudioCapture(): Promise<RecordedAudioMeta> {
  if (Capacitor.isNativePlatform()) {
    const res = await AxiomAudioNative.stopRecording();
    return {
      source: 'recorded',
      fileId: res.fileId,
      fileName: res.fileName,
      mimeType: res.mimeType,
      sizeBytes: res.sizeBytes,
      durationMs: res.durationMs,
    };
  }

  if (!webRecorder) {
    throw new Error('NOT_RECORDING');
  }
  const mr = webRecorder;
  const stream = webStream;
  const durationMs = Math.max(0, Date.now() - webStartMs);
  const blob = await new Promise<Blob>((resolve) => {
    mr.onstop = () => {
      const mime = normalizeAudioMime(mr.mimeType || 'audio/webm') || 'audio/webm';
      resolve(new Blob(webChunks, { type: mime }));
    };
    mr.stop();
  });
  stream?.getTracks().forEach((t) => t.stop());
  webRecorder = null;
  webStream = null;
  webChunks = [];

  if (blob.size <= 0) {
    throw new Error('EMPTY_RECORDING');
  }
  const ext = blob.type.includes('mp4') ? 'm4a' : blob.type.includes('ogg') ? 'ogg' : 'webm';
  return {
    source: 'recorded',
    fileName: `voice-note.${ext}`,
    mimeType: normalizeAudioMime(blob.type) || 'audio/webm',
    sizeBytes: blob.size,
    durationMs,
    blob,
  };
}

export async function resolveAudioBlob(audio: RecordedAudioMeta): Promise<{
  blob: Blob;
  fileName: string;
  mimeType: string;
}> {
  if (audio.blob) {
    return {
      blob: audio.blob,
      fileName: audio.fileName,
      mimeType: normalizeAudioMime(audio.mimeType, audio.fileName) || audio.mimeType,
    };
  }
  if (Capacitor.isNativePlatform() && audio.fileId) {
    const data = await AxiomAudioNative.readRecordingBase64({ fileId: audio.fileId });
    return {
      blob: base64ToBlob(data.base64, data.mimeType),
      fileName: data.fileName,
      mimeType: data.mimeType,
    };
  }
  throw new Error('AUDIO_MISSING');
}

export async function startAudioPlayback(
  audio: RecordedAudioMeta,
  onEnded?: () => void
): Promise<void> {
  if (Capacitor.isNativePlatform() && audio.fileId) {
    await AxiomAudioNative.startPlayback({ fileId: audio.fileId });
    return;
  }
  if (webPlayer && webPlayer.paused && webPlayerUrl) {
    await webPlayer.play();
    return;
  }
  stopAudioPlaybackSync();
  const resolved = audio.blob ? audio.blob : (await resolveAudioBlob(audio)).blob;
  webPlayerUrl = URL.createObjectURL(resolved);
  const el = new Audio(webPlayerUrl);
  if (onEnded) {
    el.onended = () => {
      stopAudioPlaybackSync();
      onEnded();
    };
  }
  webPlayer = el;
  await el.play();
}

export async function pauseAudioPlayback(): Promise<void> {
  if (Capacitor.isNativePlatform()) {
    await AxiomAudioNative.pausePlayback();
    return;
  }
  webPlayer?.pause();
}

function stopAudioPlaybackSync(): void {
  if (webPlayer) {
    webPlayer.pause();
    webPlayer.onended = null;
    webPlayer = null;
  }
  if (webPlayerUrl) {
    URL.revokeObjectURL(webPlayerUrl);
    webPlayerUrl = null;
  }
}

export async function stopAudioPlayback(): Promise<void> {
  if (Capacitor.isNativePlatform()) {
    await AxiomAudioNative.stopPlayback();
    return;
  }
  stopAudioPlaybackSync();
}

export async function deleteTempAudio(audio: RecordedAudioMeta | null): Promise<void> {
  await stopAudioPlayback().catch(() => {});
  if (Capacitor.isNativePlatform() && audio?.fileId) {
    await AxiomAudioNative.deleteRecording({ fileId: audio.fileId }).catch(() => {});
  }
}

export async function cleanupOrphanRecordings(): Promise<void> {
  if (Capacitor.isNativePlatform()) {
    await AxiomAudioNative.cleanupRecordings().catch(() => {});
  }
}

export async function subscribeAudioEvents(handlers: {
  onRecordingInterrupted?: (ev: RecordingInterruptedEvent) => void;
  onPlaybackEnded?: () => void;
  onPlaybackInterrupted?: () => void;
}): Promise<() => void> {
  if (!Capacitor.isNativePlatform()) {
    return () => {};
  }
  const handles: PluginListenerHandle[] = [];
  if (handlers.onRecordingInterrupted) {
    handles.push(
      await AxiomAudioNative.addListener('recordingInterrupted', handlers.onRecordingInterrupted)
    );
  }
  if (handlers.onPlaybackEnded) {
    handles.push(await AxiomAudioNative.addListener('playbackEnded', handlers.onPlaybackEnded));
  }
  if (handlers.onPlaybackInterrupted) {
    handles.push(
      await AxiomAudioNative.addListener('playbackInterrupted', handlers.onPlaybackInterrupted)
    );
  }
  return () => {
    for (const h of handles) {
      void h.remove();
    }
  };
}
