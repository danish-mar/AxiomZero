import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AxiomApiClient } from '../../api/client';
import { ApiError } from '../../api/errors';
import type { TicketMediaItem } from '../../api/types';
import { getCitizenStrings } from '../../i18n/citizen';
import {
  MAX_MEDIA_BYTES,
  MediaError,
  prepareAttachment,
  sniffVideoFormat,
  type MediaAttachment,
} from '../../media/mediaService';
import { uploadAttachment } from '../../media/useMediaUploads';
import { __clearOverlaysForTests } from '../../navigation/overlayStack';
import { __resetStorageForTests } from '../../storage/secureStorage';
import { CitizenApp } from '../CitizenApp';
import { TicketMediaPanel } from '../TicketMediaPanel';

vi.mock('@capacitor/preferences', () => ({
  Preferences: {
    get: vi.fn(async () => ({ value: null })),
    set: vi.fn(async () => {}),
    remove: vi.fn(async () => {}),
  },
}));

const bytes = (text: string) => Uint8Array.from(text, (c) => c.charCodeAt(0));
const mp4 = (brand = 'mp42') => bytes(`\0\0\0\x18ftyp${brand}\0\0\0\0rest-of-video`);
const s = getCitizenStrings('en');

const makeClient = () =>
  new AxiomApiClient({
    baseUrl: 'http://127.0.0.1:5050',
    devMode: true,
    extensionFlags: { E01: false, E02: false, E03: false, E04: false, E05: false, E06: false, E07: false },
  });

const savedItem = (fileName: string): TicketMediaItem => ({
  video_id: 'VID-1',
  grievance_id: 'GRV-00901',
  original_filename: fileName,
  mime_type: 'video/mp4',
  format: 'mp4',
  size_bytes: 10,
  created_at: '2026-12-31T00:00:00Z',
});

beforeEach(() => {
  __clearOverlaysForTests();
  __resetStorageForTests();
  URL.createObjectURL = vi.fn(() => 'blob:preview');
  URL.revokeObjectURL = vi.fn();
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('media validation', () => {
  it('recognizes exactly the video containers the backend accepts', () => {
    expect(sniffVideoFormat(mp4('mp42'))).toBe('mp4');
    expect(sniffVideoFormat(mp4('isom'))).toBe('mp4');
    expect(sniffVideoFormat(mp4('qt  '))).toBe('mov');
    expect(sniffVideoFormat(mp4('heic'))).toBeNull();
    expect(sniffVideoFormat(bytes('\x1a\x45\xdf\xa3\0\0\0\0\x42\x82\x84webm'))).toBe('webm');
    expect(sniffVideoFormat(bytes('short'))).toBeNull();
  });

  it('names videos by detected format and rejects oversized or unknown videos', async () => {
    const ok = await prepareAttachment(new Blob([mp4()], { type: 'application/octet-stream' }));
    expect(ok).toMatchObject({ kind: 'video', mimeType: 'video/mp4' });
    expect(ok.fileName).toMatch(/^video-[\w-]+\.mp4$/);

    const big = new Blob([mp4(), new Uint8Array(MAX_MEDIA_BYTES)], { type: 'video/mp4' });
    await expect(prepareAttachment(big)).rejects.toMatchObject({ code: 'too_large' });
    await expect(
      prepareAttachment(new Blob([mp4('3gp4')], { type: 'video/3gpp' }))
    ).rejects.toBeInstanceOf(MediaError);
  });

  it('always re-encodes photos to a bounded JPEG so location metadata is never uploaded', async () => {
    const drawImage = vi.fn();
    vi.stubGlobal('createImageBitmap', vi.fn(async () => ({ width: 4096, height: 3072, close: vi.fn() })));
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
      fillRect: vi.fn(),
      drawImage,
    } as unknown as never);
    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((cb) =>
      cb(new Blob(['clean'], { type: 'image/jpeg' }))
    );
    const photo = await prepareAttachment(new Blob(['raw with EXIF GPS'], { type: 'image/png' }));
    expect(photo).toMatchObject({ kind: 'photo', mimeType: 'image/jpeg', sizeBytes: 5 });
    expect(photo.fileName).toMatch(/\.jpg$/);
    expect(drawImage).toHaveBeenCalledWith(expect.anything(), 0, 0, 2048, 1536);
  });

  it('rejects files that cannot be decoded as a photo', async () => {
    vi.stubGlobal('createImageBitmap', vi.fn(async () => Promise.reject(new Error('decode'))));
    await expect(prepareAttachment(new Blob(['%PDF-1.7']))).rejects.toMatchObject({ code: 'unsupported' });
  });
});

describe('uploadAttachment never duplicates evidence', () => {
  const item = { id: '1', kind: 'video', fileName: 'video-1.mp4' } as MediaAttachment;
  const timeout = new ApiError({ kind: 'timeout', message: 'timeout' });
  const listed = (names: string[]) => ({
    status: 200,
    headers: {},
    data: { grievance_id: 'GRV-00901', items: names.map(savedItem) },
  });

  it('treats a lost response as success when the server already has the file', async () => {
    const client = makeClient();
    const post = vi.spyOn(client, 'uploadTicketMedia').mockRejectedValue(timeout);
    vi.spyOn(client, 'listTicketMedia').mockResolvedValue(listed(['video-1.mp4']));
    await expect(uploadAttachment(client, 'GRV-00901', item, false)).resolves.toBeUndefined();
    expect(post).toHaveBeenCalledTimes(1);
  });

  it('checks the server before re-sending on retry', async () => {
    const client = makeClient();
    const post = vi.spyOn(client, 'uploadTicketMedia').mockResolvedValue({ status: 201, data: savedItem('video-1.mp4') });
    const list = vi.spyOn(client, 'listTicketMedia').mockResolvedValue(listed(['video-1.mp4']));
    await uploadAttachment(client, 'GRV-00901', item, true);
    expect(post).not.toHaveBeenCalled();
    list.mockResolvedValue(listed([]));
    await uploadAttachment(client, 'GRV-00901', item, true);
    expect(post).toHaveBeenCalledTimes(1);
  });

  it('does not re-send when the retry check itself fails', async () => {
    const client = makeClient();
    const post = vi.spyOn(client, 'uploadTicketMedia');
    vi.spyOn(client, 'listTicketMedia').mockRejectedValue(timeout);
    await expect(uploadAttachment(client, 'GRV-00901', item, true)).rejects.toBe(timeout);
    expect(post).not.toHaveBeenCalled();
  });

  it('sends the ticket token to the ticket-scoped route only', async () => {
    const client = makeClient();
    const up = vi.spyOn(client, 'uploadMultipart').mockResolvedValue({ status: 201, data: {} });
    await client.uploadTicketMedia('grv-00901', { blob: new Blob(['x']), fileName: 'a.jpg', mimeType: 'image/jpeg' });
    expect(up.mock.calls[0]?.[0]).toMatchObject({
      path: '/api/grievances/GRV-00901/videos',
      auth: 'citizen',
      files: [{ key: 'file', fileName: 'a.jpg' }],
    });
  });
});

describe('saved photos and videos on a ticket', () => {
  const photo: TicketMediaItem = { ...savedItem('photo-1.jpg'), video_id: 'VID-P', mime_type: 'image/jpeg' };
  const panel = (client: AxiomApiClient, connected = true) => (
    <TicketMediaPanel
      client={client}
      grievanceId="GRV-00901"
      uploads={[]}
      connected={connected}
      strings={s}
      onSend={vi.fn()}
      onRetry={vi.fn()}
    />
  );
  const list = (client: AxiomApiClient, items: TicketMediaItem[]) =>
    vi.spyOn(client, 'listTicketMedia').mockResolvedValue({
      status: 200, headers: {}, data: { grievance_id: 'GRV-00901', items },
    });

  it('shows the saved photo itself and keeps it when the connection drops', async () => {
    const client = makeClient();
    list(client, [photo]);
    const get = vi.spyOn(client, 'getTicketMediaFile').mockResolvedValue(new Blob(['x']));
    const { rerender } = render(panel(client));
    expect(await screen.findByRole('img', { name: s.mediaPhotoLabel })).toHaveAttribute('src', 'blob:preview');
    rerender(panel(client, false));
    expect(screen.getByRole('img', { name: s.mediaPhotoLabel })).toBeInTheDocument();
    rerender(panel(client));
    expect(get).toHaveBeenCalledTimes(1);
  });

  it('removes a saved file only after confirmation, and keeps it when the server fails', async () => {
    const client = makeClient();
    vi.spyOn(client, 'listTicketMedia').mockResolvedValue({
      status: 200,
      headers: {},
      data: { grievance_id: 'GRV-00901', items: [savedItem('video-a.mp4')] },
    });
    const del = vi
      .spyOn(client, 'deleteTicketMedia')
      .mockRejectedValueOnce(new ApiError({ kind: 'network', message: 'down' }))
      .mockResolvedValueOnce({ status: 200, headers: {}, data: { deleted: true } });
    render(
      <TicketMediaPanel client={client} grievanceId="GRV-00901" uploads={[]} connected strings={s} onSend={vi.fn()} onRetry={vi.fn()} />
    );
    const trash = { name: `${s.mediaRemove}: ${s.mediaVideoLabel}` };
    fireEvent.click(await screen.findByRole('button', trash));
    expect(del).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: s.mediaRemove }));
    expect(await screen.findByText(s.mediaDeleteErr)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', trash));
    fireEvent.click(screen.getByRole('button', { name: s.mediaRemove }));
    await waitFor(() => expect(screen.queryByRole('button', trash)).not.toBeInTheDocument());
    expect(del).toHaveBeenCalledTimes(2);
  });

  it('downloads a video only when asked', async () => {
    const client = makeClient();
    list(client, [savedItem('video-1.mp4')]);
    const get = vi.spyOn(client, 'getTicketMediaFile').mockResolvedValue(new Blob(['x']));
    render(panel(client));
    const play = await screen.findByRole('button', { name: s.mediaShowVideo });
    expect(get).not.toHaveBeenCalled();
    fireEvent.click(play);
    expect(await screen.findByLabelText(s.mediaVideoLabel)).toHaveAttribute('src', 'blob:preview');
  });

  it('says so and offers a retry when a photo or the list cannot be loaded', async () => {
    const client = makeClient();
    const listed = list(client, [photo]);
    listed.mockRejectedValueOnce(new ApiError({ kind: 'network', message: 'down' }));
    vi.spyOn(client, 'getTicketMediaFile')
      .mockRejectedValueOnce(new ApiError({ kind: 'network', message: 'down' }))
      .mockResolvedValue(new Blob(['x']));
    render(panel(client));
    expect(await screen.findByText(s.mediaLoadErr)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: s.mediaRetryBtn }));
    await waitFor(() => expect(listed).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(client.getTicketMediaFile).toHaveBeenCalledTimes(1));
    fireEvent.click(await screen.findByRole('button', { name: s.mediaRetryBtn }));
    expect(await screen.findByRole('img', { name: s.mediaPhotoLabel })).toBeInTheDocument();
  });

  it('downloads with the ticket token from the ticket-scoped route', async () => {
    const client = makeClient();
    const { saveTicketToken } = await import('../../storage/secureStorage');
    await saveTicketToken('http://127.0.0.1:5050', 'GRV-00901', 'test-ticket-access');
    const fetchMock = vi.fn(async (_url: string, _init: RequestInit) => new Response('img', { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    const blob = await client.getTicketMediaFile(photo);
    expect(blob.type).toBe('image/jpeg');
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe('http://127.0.0.1:5050/api/grievances/GRV-00901/videos/VID-P');
    expect(init.headers).toMatchObject({ 'X-Ticket-Token': 'test-ticket-access' });
  });
});

describe('CitizenApp photo & video flow', () => {
  const intake = {
    status: 200,
    headers: {},
    data: {
      raw_text: 'Street light broken', normalized_english: 'Street light broken', language: 'en',
      broad_location_taluka: '', broad_location_locality: '', ai_summary: '', missing_details: [],
      model: 'test', latency_ms: 1,
    },
  };

  async function submitWithVideo(client: AxiomApiClient, storageSaved: boolean) {
    vi.spyOn(client, 'request').mockRejectedValue(new ApiError({ kind: 'http', status: 404, message: 'n/a' }));
    vi.spyOn(client, 'parseIntakeText').mockResolvedValue(intake);
    vi.spyOn(client, 'submitGrievanceSafe').mockResolvedValue({
      status: 201,
      outcome: 'CREATED',
      idempotencyKey: '',
      recoveryNonce: '',
      storageSaved,
      data: {
        grievance_id: 'GRV-00901', access_token: 'secret', status: 'In Progress',
        triage_pending: false, category: null, department: null, due_date: null,
      } as never,
    });
    render(<CitizenApp client={client} connected storageMode="memory-only" savedTicketIds={[]} />);
    fireEvent.click(screen.getByRole('button', { name: s.typeCta }));
    fireEvent.change(screen.getByLabelText(new RegExp(s.descriptionLabel)), {
      target: { value: 'Street light broken' },
    });
    await act(async () => {
      fireEvent.change(screen.getByTestId('media-file-input'), {
        target: { files: [new File([mp4()], 'clip.mp4', { type: 'video/mp4' })] },
      });
    });
    await screen.findByRole('button', { name: `${s.mediaRemove}: ${s.mediaVideoLabel}` });
    fireEvent.click(screen.getByRole('button', { name: s.continueBtn }));
    fireEvent.click(await screen.findByRole('button', { name: s.reviewSubmitBtn }));
    await screen.findByText('GRV-00901');
  }

  it('sends attachments only after the complaint exists, and lets a failed upload be retried', async () => {
    const client = makeClient();
    const upload = vi
      .spyOn(client, 'uploadTicketMedia')
      .mockRejectedValueOnce(new ApiError({ kind: 'http', status: 400, message: 'bad' }))
      .mockResolvedValue({ status: 201, data: savedItem('x') });
    vi.spyOn(client, 'listTicketMedia').mockResolvedValue({
      status: 200, headers: {}, data: { grievance_id: 'GRV-00901', items: [] },
    });
    await submitWithVideo(client, true);
    await screen.findByText(s.mediaFailRejected);
    expect(upload.mock.calls[0]?.[0]).toBe('GRV-00901');

    fireEvent.click(screen.getByRole('button', { name: s.mediaRetryBtn }));
    await screen.findByText(s.mediaSent);
    expect(upload).toHaveBeenCalledTimes(2);
  });

  it('never claims attachments were sent when this phone has no saved ticket access', async () => {
    const client = makeClient();
    const upload = vi.spyOn(client, 'uploadTicketMedia');
    await submitWithVideo(client, false);
    expect(screen.getByText(s.mediaAddLaterNote)).toBeInTheDocument();
    expect(upload).not.toHaveBeenCalled();
  });

  it('offers camera, video and file choices in both voice and text modes, in every language', async () => {
    const client = makeClient();
    vi.spyOn(client, 'request').mockRejectedValue(new ApiError({ kind: 'http', status: 404, message: 'n/a' }));
    render(<CitizenApp client={client} connected storageMode="memory-only" savedTicketIds={[]} />);
    for (const cta of [s.speakCta, s.typeCta]) {
      fireEvent.click(screen.getByRole('button', { name: cta }));
      for (const name of [s.mediaTakePhoto, s.mediaRecordVideo, s.mediaChooseFile]) {
        expect(screen.getByRole('button', { name })).toBeEnabled();
      }
      fireEvent.click(screen.getByRole('button', { name: s.navHome }));
    }
    await waitFor(() => expect(screen.getByRole('button', { name: s.speakCta })).toBeInTheDocument());
    for (const lang of ['mr', 'hi'] as const) {
      const t = getCitizenStrings(lang);
      const keys = Object.keys(s).filter((k) => k.startsWith('media')) as Array<keyof typeof s>;
      keys.forEach((k) => expect(t[k], `${lang}.${k}`).not.toBe(s[k]));
    }
  });
});
