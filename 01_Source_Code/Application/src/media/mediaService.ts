import { Capacitor, registerPlugin } from '@capacitor/core';

/**
 * Citizen photo & video evidence. Mirrors the backend `video_uploads.py` contract:
 * JPG/PNG/WebP photos and MP4/MOV/WebM videos, validated there by magic bytes.
 */
export type MediaKind = 'photo' | 'video';

export interface MediaAttachment {
  id: string;
  kind: MediaKind;
  /** Unique per attachment: also used to detect an upload whose response was lost. */
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  blob: Blob;
  previewUrl: string;
}

/** Backend caps the whole multipart request at 10 MB, so leave room for its envelope. */
export const MAX_MEDIA_BYTES = 10 * 1024 * 1024 - 64 * 1024;
export const MAX_MEDIA_ATTACHMENTS = 5;
export const MAX_VIDEO_SECONDS = 30;
export const PICKER_ACCEPT = 'image/*,video/*';
const MAX_PHOTO_EDGE = 2048;
const PHOTO_QUALITY = 0.85;

export type MediaErrorCode = 'too_large' | 'unsupported' | 'camera_unavailable' | 'processing_failed';

export class MediaError extends Error {
  readonly code: MediaErrorCode;
  constructor(code: MediaErrorCode) {
    super(code);
    this.name = 'MediaError';
    this.code = code;
  }
}

type VideoFormat = 'mp4' | 'mov' | 'webm';
const VIDEO_MIME: Record<VideoFormat, string> = {
  mp4: 'video/mp4',
  mov: 'video/quicktime',
  webm: 'video/webm',
};
// Same brands the backend accepts, so unsupported containers fail before a long upload.
const MP4_BRANDS = new Set(['isom', 'iso2', 'mp41', 'mp42', 'avc1', 'M4V ', 'M4A ', 'dash', 'MSNV', 'f4v ']);

export function sniffVideoFormat(head: Uint8Array): VideoFormat | null {
  if (head.length < 12) return null;
  const ascii = String.fromCharCode(...head.subarray(0, 64));
  if (ascii.slice(4, 8) === 'ftyp') {
    const brand = ascii.slice(8, 12);
    if (brand === 'qt  ') return 'mov';
    return MP4_BRANDS.has(brand) ? 'mp4' : null;
  }
  if (ascii.startsWith('\x1a\x45\xdf\xa3') && ascii.toLowerCase().includes('webm')) return 'webm';
  return null;
}

/**
 * Re-encode to a bounded JPEG. This keeps uploads small and drops EXIF metadata,
 * which can contain the citizen's exact GPS position.
 */
async function reencodePhoto(source: Blob): Promise<Blob> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(source);
  } catch {
    throw new MediaError('unsupported');
  }
  try {
    const scale = Math.min(1, MAX_PHOTO_EDGE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new MediaError('unsupported');
    // JPEG has no transparency; avoid black areas from transparent PNG/WebP sources.
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const out = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/jpeg', PHOTO_QUALITY)
    );
    if (!out) throw new MediaError('unsupported');
    return out;
  } finally {
    bitmap.close();
  }
}

function newId(): string {
  return typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

/** Validate and normalize a captured or chosen file into an uploadable attachment. */
export async function prepareAttachment(source: Blob): Promise<MediaAttachment> {
  if (source.size === 0) throw new MediaError('unsupported');
  const head = new Uint8Array(await source.slice(0, 64).arrayBuffer());
  const format = sniffVideoFormat(head);
  const id = newId();

  if (format) {
    if (source.size > MAX_MEDIA_BYTES) throw new MediaError('too_large');
    const blob = new Blob([source], { type: VIDEO_MIME[format] });
    return {
      id,
      kind: 'video',
      fileName: `video-${id}.${format}`,
      mimeType: VIDEO_MIME[format],
      sizeBytes: blob.size,
      blob,
      previewUrl: URL.createObjectURL(blob),
    };
  }
  if (source.type.startsWith('video/')) throw new MediaError('unsupported');

  const blob = await reencodePhoto(source);
  if (blob.size > MAX_MEDIA_BYTES) throw new MediaError('too_large');
  return {
    id,
    kind: 'photo',
    fileName: `photo-${id}.jpg`,
    mimeType: 'image/jpeg',
    sizeBytes: blob.size,
    blob,
    previewUrl: URL.createObjectURL(blob),
  };
}

export function releaseAttachment(item: MediaAttachment): void {
  URL.revokeObjectURL(item.previewUrl);
}

interface AxiomCameraPluginInterface {
  capture(opts: { kind: MediaKind; maxBytes: number; maxSeconds: number }): Promise<{
    cancelled: boolean;
    base64?: string;
    mimeType?: string;
  }>;
}

const AxiomCameraNative = registerPlugin<AxiomCameraPluginInterface>('AxiomCamera');

export function isNativeCameraAvailable(): boolean {
  return Capacitor.isNativePlatform();
}

/** Open the phone's own camera app. Resolves null when the citizen cancels. */
export async function captureWithCamera(kind: MediaKind): Promise<Blob | null> {
  let res: Awaited<ReturnType<AxiomCameraPluginInterface['capture']>>;
  try {
    res = await AxiomCameraNative.capture({
      kind,
      maxBytes: MAX_MEDIA_BYTES,
      maxSeconds: MAX_VIDEO_SECONDS,
    });
  } catch (err) {
    const code = (err as { code?: string } | null)?.code;
    throw new MediaError(
      code === 'TOO_LARGE'
        ? 'too_large'
        : code === 'PROCESSING_FAILED'
          ? 'processing_failed'
          : 'camera_unavailable'
    );
  }
  if (res.cancelled || !res.base64) return null;
  const binary = atob(res.base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type: res.mimeType ?? '' });
}
