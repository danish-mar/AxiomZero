import { useId, useRef, useState } from 'react';
import {
  Button,
  CameraIcon,
  CloseIcon,
  UploadIcon,
  VideoIcon,
} from '../components/ui';
import type { CitizenStrings } from '../i18n/citizen';
import {
  MAX_MEDIA_ATTACHMENTS,
  MediaError,
  PICKER_ACCEPT,
  captureWithCamera,
  isNativeCameraAvailable,
  prepareAttachment,
  releaseAttachment,
  type MediaAttachment,
  type MediaKind,
} from '../media/mediaService';

export interface MediaPickerProps {
  items: MediaAttachment[];
  strings: CitizenStrings;
  disabled?: boolean;
  onAdd: (item: MediaAttachment) => void;
  onRemove: (item: MediaAttachment) => void;
}

export function MediaThumb({ item }: { item: MediaAttachment }) {
  const cls = 'w-14 h-14 rounded-[10px] object-cover bg-[#0f1f30] border border-[#dce5ee] shrink-0';
  return item.kind === 'photo' ? (
    <img src={item.previewUrl} alt="" className={cls} />
  ) : (
    <video src={item.previewUrl} muted playsInline preload="metadata" aria-hidden="true" className={cls} />
  );
}

export function formatMediaSize(bytes: number): string {
  return bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} KB`
    : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function MediaPicker({ items, strings: s, disabled = false, onAdd, onRemove }: MediaPickerProps) {
  const headingId = useId();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const busyRef = useRef(false);
  const photoInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const locked = disabled || busy;
  const full = items.length >= MAX_MEDIA_ATTACHMENTS;

  const add = async (getSources: () => Promise<Blob[]>) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setError(null);
    try {
      const sources = await getSources();
      const room = MAX_MEDIA_ATTACHMENTS - items.length;
      for (const source of sources.slice(0, room)) {
        onAdd(await prepareAttachment(source));
      }
      if (sources.length > room) setError(s.mediaErrLimit);
    } catch (err) {
      const code = err instanceof MediaError ? err.code : 'unsupported';
      setError(
        code === 'too_large'
          ? s.mediaErrTooLarge
          : code === 'camera_unavailable'
            ? s.mediaErrCamera
            : code === 'processing_failed'
              ? s.mediaErrProcessing
              : s.mediaErrUnsupported
      );
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const openCamera = (kind: MediaKind) => {
    if (isNativeCameraAvailable()) {
      void add(async () => {
        const blob = await captureWithCamera(kind);
        return blob ? [blob] : [];
      });
      return;
    }
    (kind === 'photo' ? photoInputRef : videoInputRef).current?.click();
  };

  const onFiles = (input: HTMLInputElement) => {
    const files = Array.from(input.files ?? []);
    input.value = ''; // Allow choosing the same file again after removing it.
    if (files.length > 0) void add(async () => files);
  };

  const hiddenInput = {
    type: 'file',
    className: 'hidden',
    tabIndex: -1,
    'aria-hidden': true,
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => onFiles(e.currentTarget),
  } as const;

  return (
    <section
      aria-labelledby={headingId}
      className="ax-glass rounded-[16px] border border-[#dce5ee] p-4 space-y-3"
    >
      <div className="space-y-0.5">
        <h2 id={headingId} className="text-[14px] font-semibold text-[#0f1f30] leading-[1.45]">
          {s.mediaTitle}
        </h2>
        <p className="text-[12.5px] text-[#526579] leading-[1.45]">{s.mediaHelper}</p>
      </div>

      {items.length > 0 && (
        <ul className="space-y-2">
          {items.map((item) => {
            const label = item.kind === 'photo' ? s.mediaPhotoLabel : s.mediaVideoLabel;
            return (
              <li
                key={item.id}
                className="rounded-[12px] bg-[#f4f7fa] border border-[#dce5ee] p-2 flex items-center gap-3"
              >
                <MediaThumb item={item} />
                <span className="min-w-0 flex-1">
                  <span className="block text-[14px] font-semibold text-[#0f1f30]">{label}</span>
                  <span className="block tabular text-[12px] text-[#526579]">
                    {formatMediaSize(item.sizeBytes)}
                  </span>
                </span>
                <button
                  type="button"
                  disabled={locked}
                  aria-label={`${s.mediaRemove}: ${label}`}
                  onClick={() => {
                    setError(null);
                    onRemove(item);
                    releaseAttachment(item);
                  }}
                  className="ax-focus min-w-[44px] min-h-[44px] rounded-[10px] flex items-center justify-center text-[#526579] cursor-pointer shrink-0 disabled:opacity-50"
                >
                  <CloseIcon className="w-4 h-4" />
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {!full && (
        <div className="space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <Button
              variant="outline"
              disabled={locked}
              leftIcon={<CameraIcon className="w-5 h-5" />}
              onClick={() => openCamera('photo')}
            >
              {s.mediaTakePhoto}
            </Button>
            <Button
              variant="outline"
              disabled={locked}
              leftIcon={<VideoIcon className="w-5 h-5" />}
              onClick={() => openCamera('video')}
            >
              {s.mediaRecordVideo}
            </Button>
          </div>
          <Button
            variant="outline"
            fullWidth
            disabled={locked}
            leftIcon={<UploadIcon className="w-5 h-5" />}
            onClick={() => fileInputRef.current?.click()}
          >
            {s.mediaChooseFile}
          </Button>
        </div>
      )}

      {busy && (
        <p role="status" className="text-[13px] text-[#526579]">
          {s.mediaPreparing}
        </p>
      )}
      {error && (
        <p role="alert" className="text-[13px] font-medium text-[#b42318] leading-[1.45]">
          {error}
        </p>
      )}

      <input ref={photoInputRef} accept="image/*" capture="environment" {...hiddenInput} />
      <input ref={videoInputRef} accept="video/*" capture="environment" {...hiddenInput} />
      <input ref={fileInputRef} accept={PICKER_ACCEPT} multiple data-testid="media-file-input" {...hiddenInput} />
    </section>
  );
}
