import { MicIcon, PauseIcon, PlayIcon, TrashIcon } from './icons';
import { Button } from './Button';

export type VoiceRecorderState = 'idle' | 'recording' | 'recorded';

export interface VoiceRecorderLabels {
  idleTitle?: string;
  idleSubtitle?: string;
  recordBtn?: string;
  recordingLabel?: string;
  stopBtn?: string;
  readyTitle?: string;
  playAriaLabel?: string;
  pauseAriaLabel?: string;
  deleteAriaLabel?: string;
  reRecordBtn?: string;
}

export interface VoiceRecorderProps {
  state: VoiceRecorderState;
  durationSeconds: number;
  maxDurationSeconds?: number;
  isPlaying?: boolean;
  disabled?: boolean;
  /** 'centered' restores the large centered M2.1 idle microphone interaction. */
  layout?: 'compact' | 'centered';
  /** Label shown when live native recording is not yet wired (e.g., M2 preview). */
  previewNotice?: string;
  labels?: VoiceRecorderLabels;
  onStartRecord?: () => void;
  onStopRecord?: () => void;
  onTogglePlayback?: () => void;
  onReRecord?: () => void;
  onDelete?: () => void;
}

function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

/**
 * Pure presentational voice recorder control (supports idle, recording, playback,
 * delete, and re-record states). Native microphone capture is wired in M3.
 */
export function VoiceRecorder({
  state,
  durationSeconds,
  maxDurationSeconds,
  isPlaying = false,
  disabled = false,
  layout = 'compact',
  previewNotice,
  labels,
  onStartRecord,
  onStopRecord,
  onTogglePlayback,
  onReRecord,
  onDelete,
}: VoiceRecorderProps) {
  const idleTitle = labels?.idleTitle ?? 'Speak your complaint';
  const idleSubtitle = labels?.idleSubtitle ?? 'Marathi, Hindi, English, or mixed language.';
  const recordBtn = labels?.recordBtn ?? 'Record';
  const recordingLabel = labels?.recordingLabel ?? 'Recording...';
  const stopBtn = labels?.stopBtn ?? 'Stop';
  const readyTitle = labels?.readyTitle ?? 'Voice note ready';
  const playAriaLabel = labels?.playAriaLabel ?? 'Play recording';
  const pauseAriaLabel = labels?.pauseAriaLabel ?? 'Pause recording';
  const deleteAriaLabel = labels?.deleteAriaLabel ?? 'Delete recording';
  const reRecordBtn = labels?.reRecordBtn ?? 'Record again';
  const durationText =
    maxDurationSeconds && state === 'recording'
      ? `${formatDuration(durationSeconds)} / ${formatDuration(maxDurationSeconds)}`
      : formatDuration(durationSeconds);

  return (
    <div className="ax-glass rounded-[16px] border border-[#dce5ee] p-4 space-y-3">
      {state === 'idle' && layout === 'centered' && (
        <div className="py-4 flex flex-col items-center text-center gap-3.5">
          <button
            type="button"
            disabled={disabled}
            aria-label={recordBtn}
            onClick={onStartRecord}
            className="ax-focus ax-press group flex flex-col items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer rounded-[20px] px-4 py-1"
          >
            <span className="w-24 h-24 rounded-full bg-[#1f6b56] group-hover:bg-[#195847] text-white flex items-center justify-center shadow-[0_10px_24px_-8px_rgba(31,107,86,0.55)]">
              <MicIcon className="w-10 h-10" />
            </span>
            <span className="text-[15px] font-bold text-[#1f6b56] leading-[1.3]">
              {recordBtn}
            </span>
          </button>
          <div className="space-y-1">
            <p className="text-[17px] font-bold text-[#0f1f30] leading-[1.35]">
              {idleTitle}
            </p>
            <p className="text-[13.5px] text-[#526579] leading-[1.45]">
              {idleSubtitle}
            </p>
          </div>
        </div>
      )}

      {state === 'idle' && layout !== 'centered' && (
        <div className="flex items-center justify-between gap-3">
          <div className="space-y-0.5 min-w-0">
            <p className="text-[15px] font-bold text-[#0f1f30] leading-[1.4]">
              {idleTitle}
            </p>
            <p className="text-[13px] text-[#526579] leading-[1.45]">
              {idleSubtitle}
            </p>
          </div>
          <Button
            variant="primary"
            disabled={disabled}
            leftIcon={<MicIcon className="w-5 h-5" />}
            onClick={onStartRecord}
          >
            {recordBtn}
          </Button>
        </div>
      )}

      {state === 'recording' && (
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span
              className="w-3 h-3 rounded-full bg-[#b42318] shrink-0 animate-pulse"
              aria-hidden="true"
            />
            <div className="min-w-0">
              <p className="text-[15px] font-bold text-[#b42318] leading-[1.4]" aria-live="polite">
                {recordingLabel}
              </p>
              <p className="tabular text-[13px] font-mono text-[#0f1f30]">
                {durationText}
              </p>
            </div>
          </div>
          <Button variant="danger" onClick={onStopRecord}>
            {stopBtn}
          </Button>
        </div>
      )}

      {state === 'recorded' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-3 rounded-[12px] bg-[#f4f7fa] border border-[#dce5ee] px-3 py-2">
            <button
              type="button"
              disabled={disabled}
              onClick={onTogglePlayback}
              aria-label={isPlaying ? pauseAriaLabel : playAriaLabel}
              className="ax-focus min-w-[44px] min-h-[44px] rounded-full bg-[#1f6b56] text-white flex items-center justify-center cursor-pointer shrink-0 disabled:opacity-50"
            >
              {isPlaying ? <PauseIcon className="w-4 h-4" /> : <PlayIcon className="w-4 h-4" />}
            </button>
            <div className="flex-1 min-w-0">
              <p className="text-[14px] font-semibold text-[#0f1f30]">{readyTitle}</p>
              <p className="tabular text-[12.5px] font-mono text-[#526579]">
                {formatDuration(durationSeconds)}
              </p>
            </div>
            {onDelete && (
              <button
                type="button"
                disabled={disabled}
                onClick={onDelete}
                aria-label={deleteAriaLabel}
                className="ax-focus min-w-[44px] min-h-[44px] rounded-[10px] text-[#b42318] hover:bg-[#fde8e8] flex items-center justify-center cursor-pointer shrink-0 disabled:opacity-50"
              >
                <TrashIcon className="w-4 h-4" />
              </button>
            )}
          </div>
          {onReRecord && (
            <Button
              variant="outline"
              fullWidth
              disabled={disabled}
              leftIcon={<MicIcon className="w-4 h-4" />}
              onClick={onReRecord}
            >
              {reRecordBtn}
            </Button>
          )}
        </div>
      )}

      {previewNotice && (
        <p className="text-[12px] text-[#526579] leading-[1.45]">{previewNotice}</p>
      )}
    </div>
  );
}
