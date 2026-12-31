import { useCallback, useEffect, useRef, useState } from 'react';
import type { AxiomApiClient } from '../api/client';
import { ApiError } from '../api/errors';
import { releaseAttachment, type MediaAttachment } from './mediaService';

export type MediaUploadFailure =
  | 'network'
  | 'too_large'
  | 'rejected'
  | 'unauthorized'
  | 'not_supported'
  | 'server';

export interface MediaUploadEntry {
  grievanceId: string;
  item: MediaAttachment;
  status: 'waiting' | 'uploading' | 'done' | 'failed';
  failure?: MediaUploadFailure;
}

function isAmbiguous(err: unknown): boolean {
  if (!(err instanceof ApiError)) return true;
  return err.kind === 'timeout' || err.kind === 'network' || (err.status ?? 0) >= 500;
}

function classifyFailure(err: unknown): MediaUploadFailure {
  if (!(err instanceof ApiError)) return 'server';
  if (err.kind === 'offline' || err.kind === 'timeout' || err.kind === 'network') return 'network';
  if (err.status === 413) return 'too_large';
  if (err.status === 400) return 'rejected';
  if (err.status === 401 || err.status === 403) return 'unauthorized';
  if (err.status === 404 || err.status === 405) return 'not_supported';
  return 'server';
}

/**
 * Upload one attachment without creating duplicates. The endpoint has no idempotency key,
 * so whenever an earlier attempt may have reached the server, look for its unique file name first.
 */
export async function uploadAttachment(
  client: AxiomApiClient,
  grievanceId: string,
  item: MediaAttachment,
  isRetry: boolean
): Promise<void> {
  const alreadySaved = async () => {
    const res = await client.listTicketMedia(grievanceId);
    return res.data.items.some((m) => m.original_filename === item.fileName);
  };
  if (isRetry && (await alreadySaved())) return;
  try {
    await client.uploadTicketMedia(grievanceId, item);
  } catch (err) {
    if (isAmbiguous(err) && (await alreadySaved().catch(() => false))) return;
    throw err;
  }
}

/** App-level upload queue, so uploads and their failures survive moving between screens. */
export function useMediaUploads(client: AxiomApiClient) {
  const [entries, setEntries] = useState<MediaUploadEntry[]>([]);
  const chainRef = useRef<Promise<void>>(Promise.resolve());
  const entriesRef = useRef(entries);
  entriesRef.current = entries;

  // Attachments belong to the server they were queued for.
  useEffect(
    () => () => {
      entriesRef.current.forEach((e) => releaseAttachment(e.item));
      setEntries([]);
    },
    [client]
  );

  const patch = useCallback((id: string, next: Partial<MediaUploadEntry>) => {
    setEntries((prev) => prev.map((e) => (e.item.id === id ? { ...e, ...next } : e)));
  }, []);

  const run = useCallback(
    (grievanceId: string, item: MediaAttachment, isRetry: boolean) => {
      chainRef.current = chainRef.current.then(async () => {
        patch(item.id, { status: 'uploading' });
        try {
          await uploadAttachment(client, grievanceId, item, isRetry);
          patch(item.id, { status: 'done' });
        } catch (err) {
          patch(item.id, { status: 'failed', failure: classifyFailure(err) });
        }
      });
    },
    [client, patch]
  );

  const enqueue = useCallback(
    (grievanceId: string, items: MediaAttachment[]) => {
      setEntries((prev) => [
        ...prev,
        ...items.map((item) => ({ grievanceId, item, status: 'waiting' as const })),
      ]);
      items.forEach((item) => run(grievanceId, item, false));
    },
    [run]
  );

  const retry = useCallback(
    (entry: MediaUploadEntry) => {
      const current = entriesRef.current.find((e) => e.item.id === entry.item.id);
      if (current?.status !== 'failed') return;
      patch(entry.item.id, { status: 'waiting' });
      run(entry.grievanceId, entry.item, true);
    },
    [patch, run]
  );

  return { entries, enqueue, retry };
}
