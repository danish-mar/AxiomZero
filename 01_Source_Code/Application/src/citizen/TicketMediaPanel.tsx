import { useEffect, useRef, useState } from 'react';
import type { AxiomApiClient } from '../api/client';
import { ApiError } from '../api/errors';
import type { TicketMediaItem } from '../api/types';
import { Button, ConfirmDialog, TrashIcon } from '../components/ui';
import type { CitizenStrings } from '../i18n/citizen';
import { releaseAttachment, type MediaAttachment } from '../media/mediaService';
import type { MediaUploadEntry, MediaUploadFailure } from '../media/useMediaUploads';
import { MediaPicker, MediaThumb, formatMediaSize } from './MediaPicker';

export interface MediaUploadStatusProps {
  entries: MediaUploadEntry[];
  strings: CitizenStrings;
  connected: boolean;
  onRetry: (entry: MediaUploadEntry) => void;
}

/** Honest per-file progress for photos and videos being sent to one ticket. */
export function MediaUploadStatus({ entries, strings: s, connected, onRetry }: MediaUploadStatusProps) {
  if (entries.length === 0) return null;
  const failureText: Record<MediaUploadFailure, string> = {
    network: s.mediaFailNetwork,
    too_large: s.mediaErrTooLarge,
    rejected: s.mediaFailRejected,
    unauthorized: s.mediaFailUnauthorized,
    not_supported: s.mediaFailNotSupported,
    server: s.mediaFailServer,
  };
  return (
    <section
      aria-label={s.mediaTitle}
      aria-live="polite"
      className="ax-glass rounded-[16px] border border-[#dce5ee] p-4 space-y-2"
    >
      <ul className="space-y-2">
        {entries.map((entry) => {
          const failed = entry.status === 'failed';
          const text =
            entry.status === 'done'
              ? s.mediaSent
              : entry.status === 'uploading'
                ? s.mediaUploading
                : failed
                  ? failureText[entry.failure ?? 'server']
                  : s.mediaWaiting;
          return (
            <li key={entry.item.id} className="flex items-center gap-3">
              <MediaThumb item={entry.item} />
              <span className="min-w-0 flex-1">
                <span className="block text-[14px] font-semibold text-[#0f1f30]">
                  {entry.item.kind === 'photo' ? s.mediaPhotoLabel : s.mediaVideoLabel}
                </span>
                <span
                  className={`block text-[13px] leading-[1.4] ${failed ? 'text-[#b42318]' : 'text-[#526579]'}`}
                >
                  {text}
                </span>
              </span>
              {failed && (
                <Button variant="outline" disabled={!connected} onClick={() => onRetry(entry)}>
                  {s.mediaRetryBtn}
                </Button>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** One photo or video stored on the ticket. Photos load by themselves; videos only when asked, to save data. */
function SavedMedia({
  client,
  item,
  connected,
  strings: s,
  onDelete,
}: {
  client: AxiomApiClient;
  item: TicketMediaItem;
  connected: boolean;
  strings: CitizenStrings;
  onDelete: () => void;
}) {
  const isPhoto = item.mime_type.startsWith('image/');
  const label = isPhoto ? s.mediaPhotoLabel : s.mediaVideoLabel;
  const [wanted, setWanted] = useState(isPhoto);
  const [url, setUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const itemRef = useRef(item);
  itemRef.current = item;
  const urlRef = useRef<string | null>(null);
  useEffect(
    () => () => {
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    },
    []
  );

  useEffect(() => {
    // Once loaded, keep it on screen even if the connection drops.
    if (!wanted || !connected || urlRef.current) return;
    let active = true;
    setFailed(false);
    client
      .getTicketMediaFile(itemRef.current)
      .then((blob) => {
        if (!active) return;
        urlRef.current = URL.createObjectURL(blob);
        setUrl(urlRef.current);
      })
      .catch(() => {
        if (!active) return;
        setFailed(true);
        setWanted(false);
      });
    return () => {
      active = false;
    };
  }, [client, wanted, connected]);

  const frame = 'w-full max-h-[360px] rounded-[12px] bg-[#0f1f30] object-contain';
  return (
    <li className="space-y-1.5">
      <div className="flex items-center gap-3 text-[14px]">
        <span className="font-semibold text-[#0f1f30]">{label}</span>
        <span className="tabular text-[#526579] flex-1">{formatMediaSize(item.size_bytes)}</span>
        <button
          type="button"
          disabled={!connected}
          onClick={onDelete}
          aria-label={`${s.mediaRemove}: ${label}`}
          className="ax-focus min-w-[44px] min-h-[44px] -my-2 -mr-2 rounded-[10px] flex items-center justify-center text-[#b42318] disabled:opacity-55 cursor-pointer"
        >
          <TrashIcon className="w-5 h-5" />
        </button>
      </div>
      {url && isPhoto && <img src={url} alt={label} className={frame} />}
      {url && !isPhoto && <video src={url} controls playsInline aria-label={label} className={frame} />}
      {!url && wanted && connected && (
        <div
          role="status"
          className="w-full h-40 rounded-[12px] bg-[#eef3f7] flex items-center justify-center text-[13px] text-[#526579]"
        >
          {s.mediaPreparing}
        </div>
      )}
      {failed && (
        <p role="alert" className="text-[13px] text-[#b42318] leading-[1.45]">
          {s.mediaLoadErr}
        </p>
      )}
      {!wanted && (
        <Button variant="outline" fullWidth disabled={!connected} onClick={() => setWanted(true)}>
          {failed ? s.mediaRetryBtn : s.mediaShowVideo}
        </Button>
      )}
    </li>
  );
}

export interface TicketMediaPanelProps {
  client: AxiomApiClient;
  grievanceId: string;
  uploads: MediaUploadEntry[];
  connected: boolean;
  strings: CitizenStrings;
  onSend: (items: MediaAttachment[]) => void;
  onRetry: (entry: MediaUploadEntry) => void;
}

/** Ticket detail: photos and videos already on the ticket, plus adding more after submission. */
export function TicketMediaPanel({
  client,
  grievanceId,
  uploads,
  connected,
  strings: s,
  onSend,
  onRetry,
}: TicketMediaPanelProps) {
  const [saved, setSaved] = useState<TicketMediaItem[]>([]);
  const [listFailed, setListFailed] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [toDelete, setToDelete] = useState<TicketMediaItem | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteFailed, setDeleteFailed] = useState(false);
  // Uploads finished in this session are matched to the saved list by name; a removed one must not reappear.
  const [removedNames, setRemovedNames] = useState<string[]>([]);
  const [staged, setStaged] = useState<MediaAttachment[]>([]);
  const stagedRef = useRef(staged);
  stagedRef.current = staged;
  useEffect(() => () => stagedRef.current.forEach(releaseAttachment), []);
  const doneCount = uploads.filter((u) => u.status === 'done').length;

  useEffect(() => {
    if (!connected) return;
    let active = true;
    client
      .listTicketMedia(grievanceId)
      .then((res) => {
        if (!active) return;
        setSaved(res.data.items);
        setListFailed(false);
      })
      .catch((err) => {
        // Older servers have no media route (404); that is not a problem worth showing.
        if (active) setListFailed(!(err instanceof ApiError && err.status === 404));
      });
    return () => {
      active = false;
    };
  }, [client, grievanceId, connected, doneCount, reloadKey]);

  const pendingUploads = uploads.filter(
    (u) =>
      !saved.some((m) => m.original_filename === u.item.fileName) && !removedNames.includes(u.item.fileName)
  );

  const confirmDelete = async () => {
    if (!toDelete || deleting) return;
    setDeleting(true);
    setDeleteFailed(false);
    try {
      await client.deleteTicketMedia(toDelete).catch((err) => {
        // Already gone, for example when the reply to an earlier attempt was lost.
        if (!(err instanceof ApiError && err.status === 404)) throw err;
      });
      setSaved((prev) => prev.filter((m) => m.video_id !== toDelete.video_id));
      setRemovedNames((prev) => [...prev, toDelete.original_filename]);
    } catch {
      setDeleteFailed(true);
    } finally {
      setDeleting(false);
      setToDelete(null);
    }
  };

  return (
    <div className="space-y-3">
      {saved.length > 0 && (
        <section className="ax-glass rounded-[16px] border border-[#dce5ee] p-4 space-y-2">
          <h2 className="text-[15px] font-bold text-[#0f1f30]">{s.mediaSavedTitle}</h2>
          <ul className="space-y-3">
            {saved.map((m) => (
              <SavedMedia
                key={m.video_id}
                client={client}
                item={m}
                connected={connected}
                strings={s}
                onDelete={() => {
                  setDeleteFailed(false);
                  setToDelete(m);
                }}
              />
            ))}
          </ul>
          {deleteFailed && (
            <p role="alert" className="text-[13px] text-[#b42318] leading-[1.45]">
              {s.mediaDeleteErr}
            </p>
          )}
        </section>
      )}

      {listFailed && (
        <section className="ax-glass rounded-[16px] border border-[#dce5ee] p-4 space-y-2">
          <h2 className="text-[15px] font-bold text-[#0f1f30]">{s.mediaSavedTitle}</h2>
          <p role="alert" className="text-[13px] text-[#b42318] leading-[1.45]">
            {s.mediaLoadErr}
          </p>
          <Button variant="outline" disabled={!connected} onClick={() => setReloadKey((k) => k + 1)}>
            {s.mediaRetryBtn}
          </Button>
        </section>
      )}

      <MediaUploadStatus entries={pendingUploads} strings={s} connected={connected} onRetry={onRetry} />

      <MediaPicker
        items={staged}
        strings={s}
        onAdd={(item) => setStaged((prev) => [...prev, item])}
        onRemove={(item) => setStaged((prev) => prev.filter((x) => x.id !== item.id))}
      />
      {staged.length > 0 && (
        <Button
          variant="primary"
          fullWidth
          disabled={!connected}
          onClick={() => {
            onSend(staged);
            setStaged([]);
          }}
        >
          {s.mediaSendBtn}
        </Button>
      )}

      <ConfirmDialog
        open={toDelete !== null}
        title={s.mediaDeleteTitle}
        description={s.mediaDeleteDesc}
        confirmLabel={s.mediaRemove}
        cancelLabel={s.voiceCancelBtn}
        tone="danger"
        loading={deleting}
        onConfirm={() => void confirmDelete()}
        onCancel={() => setToDelete(null)}
      />
    </div>
  );
}
