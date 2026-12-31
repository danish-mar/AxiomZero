import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AxiomApiClient } from '../../api/client';
import { ApiError } from '../../api/errors';
import type { GrievanceSubmitResponse } from '../../api/types';
import { CitizenApp } from '../../citizen/CitizenApp';
import * as pendingQueue from '../../citizen/pendingQueue';
import { getCitizenStrings } from '../../i18n/citizen';
import { __clearOverlaysForTests, dismissTopOverlay } from '../../navigation/overlayStack';
import { __resetStorageForTests, listPendingSubmissions } from '../../storage/secureStorage';
import * as callAudio from '../callAudio';
import type { AudioRoutes } from '../callAudio';
import { createFileGrievanceTool, createTicketStatusTool, type CallFilingNotice } from '../callTools';
import { downsample, toPcm16Base64 } from '../vaaniCall';

vi.mock('@capacitor/preferences', () => ({
  Preferences: {
    get: vi.fn(async () => ({ value: null })),
    set: vi.fn(async () => {}),
    remove: vi.fn(async () => {}),
  },
}));

const ORIGIN = 'http://127.0.0.1:5050';
const s = getCitizenStrings('en');
const flags = (E05: boolean) => ({ E01: false, E02: false, E03: false, E04: false, E05, E06: false, E07: false });
const makeClient = (e05 = true) =>
  new AxiomApiClient({ baseUrl: ORIGIN, devMode: true, extensionFlags: flags(e05) });

const created = (id = 'GRV-00901') =>
  ({
    grievance_id: id,
    access_token: 'secret-token',
    status: 'In Progress',
    department: null,
  }) as unknown as GrievanceSubmitResponse;

/** Route the client's requests: E05 probe answers "supported", submit is up to the test. */
function stubRequests(client: AxiomApiClient, submit: () => Promise<GrievanceSubmitResponse>) {
  const submits: Array<Record<string, unknown>> = [];
  vi.spyOn(client, 'request').mockImplementation(async (opts) => {
    if (opts.path === '/api/governance/recover') {
      throw new ApiError({ kind: 'http', status: 400, message: 'idempotency_key is required' });
    }
    if (opts.path === '/api/grievances') {
      submits.push(opts.body as Record<string, unknown>);
      return { status: 201, headers: {}, data: (await submit()) as never };
    }
    if (opts.path === '/api/call/status') return { status: 200, headers: {}, data: { configured: true } as never };
    if (opts.path === '/api/call/session') {
      return { status: 201, headers: {}, data: { interactionId: 'i-1', authToken: 'a/b' } as never };
    }
    throw new ApiError({ kind: 'http', status: 404, message: 'not found' });
  });
  return submits;
}

class FakeSocket {
  static OPEN = 1;
  static last: FakeSocket | null = null;
  readyState = 1;
  sent: Array<Record<string, any>> = [];
  onopen: (() => void) | null = null;
  onmessage: ((ev: { data: string }) => void) | null = null;
  onclose: (() => void) | null = null;
  onerror: (() => void) | null = null;
  close = vi.fn();
  constructor(readonly url: string) {
    FakeSocket.last = this;
  }
  send(raw: string) {
    this.sent.push(JSON.parse(raw) as Record<string, any>);
  }
  emit(ev: Record<string, unknown>) {
    this.onmessage?.({ data: JSON.stringify(ev) });
  }
}

const sources: Array<{ buffer: unknown; start: ReturnType<typeof vi.fn>; stop: ReturnType<typeof vi.fn> }> = [];
class FakeAudioContext {
  currentTime = 0;
  sampleRate = 48000;
  state = 'running';
  destination = {};
  resume = async () => {};
  close = async () => {};
  createMediaStreamSource = () => ({ connect: vi.fn() });
  createScriptProcessor = () => ({ connect: vi.fn(), disconnect: vi.fn(), onaudioprocess: null });
  createOscillator = () => ({ frequency: { value: 0 }, connect: vi.fn(), start: vi.fn(), stop: vi.fn() });
  createGain = () => ({
    gain: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
    connect: vi.fn(),
  });
  createBuffer = () => ({ duration: 1, copyToChannel: vi.fn() });
  createBufferSource = () => {
    const node = { buffer: null, connect: vi.fn(), start: vi.fn(), stop: vi.fn(), onended: null };
    sources.push(node);
    return node;
  };
}

const track = { enabled: true, stop: vi.fn() };
const getUserMedia = vi.fn();

beforeEach(() => {
  __clearOverlaysForTests();
  __resetStorageForTests();
  sources.length = 0;
  FakeSocket.last = null;
  track.enabled = true;
  track.stop.mockClear();
  getUserMedia.mockReset();
  getUserMedia.mockResolvedValue({ getTracks: () => [track], getAudioTracks: () => [track] });
  vi.stubGlobal('WebSocket', FakeSocket);
  vi.stubGlobal('AudioContext', FakeAudioContext);
  Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getUserMedia } });
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('call audio', () => {
  it('converts microphone audio to 16 kHz little-endian PCM', () => {
    expect(downsample(new Float32Array(4800).fill(0.5), 48000, 16000)).toHaveLength(1600);
    const bytes = atob(toPcm16Base64(new Float32Array([0, 1, -1])));
    expect(Array.from(bytes, (c) => c.charCodeAt(0))).toEqual([0, 0, 0xff, 0x7f, 0x00, 0x80]);
  });
});

describe('filing a complaint during a call', () => {
  const args = { complaint: 'Streetlight is broken', raw_text: 'लाईट बंद आहे', taluka: 'Haveli', locality: 'Station Road' };

  it('sends one protected complaint, saves access, and never gives the model the token', async () => {
    const client = makeClient();
    const submits = stubRequests(client, async () => created());
    const notices: CallFilingNotice[] = [];
    const tool = createFileGrievanceTool(client, (n) => notices.push(n));
    const [first, second] = [await tool(args), await tool(args)];

    expect(submits).toHaveLength(1);
    expect(submits[0]).toMatchObject({
      raw_text: 'लाईट बंद आहे',
      normalized_english: 'Streetlight is broken',
      broad_location_taluka: 'Haveli',
    });
    expect(submits[0]?.idempotency_key).toBeTruthy();
    expect(first).toEqual(second);
    expect(JSON.stringify(first)).not.toContain('secret-token');
    expect(notices).toEqual([{ kind: 'filed', grievanceId: 'GRV-00901' }]);
    expect(await listPendingSubmissions(ORIGIN)).toHaveLength(0);
  });

  it('never files again after an unclear failure, and keeps the pending record', async () => {
    const client = makeClient();
    const submits = stubRequests(client, async () => {
      throw new ApiError({ kind: 'timeout', message: 'timed out' });
    });
    const notices: CallFilingNotice[] = [];
    const tool = createFileGrievanceTool(client, (n) => notices.push(n));
    expect((await tool(args)).ok).toBe(false);
    expect((await tool({ ...args, complaint: 'Streetlight broken, reworded' })).ok).toBe(false);
    expect(submits).toHaveLength(1);
    expect(notices).toEqual([{ kind: 'uncertain' }]);
    expect(await listPendingSubmissions(ORIGIN)).toMatchObject([
      { status: 'UNCERTAIN', originalAttemptProtected: true },
    ]);
  });

  it('allows another try after a clear refusal and leaves no pending record', async () => {
    const client = makeClient();
    let attempt = 0;
    const submits = stubRequests(client, async () => {
      attempt += 1;
      if (attempt === 1) throw new ApiError({ kind: 'http', status: 429, message: 'slow down' });
      return created();
    });
    const tool = createFileGrievanceTool(client, () => {});
    expect((await tool(args)).ok).toBe(false);
    expect(await listPendingSubmissions(ORIGIN)).toHaveLength(0);
    expect((await tool(args)).ok).toBe(true);
    expect(submits).toHaveLength(2);
  });

  it('sends nothing when duplicate protection cannot be confirmed', async () => {
    const client = makeClient();
    const submits = stubRequests(client, async () => created());
    vi.spyOn(pendingQueue, 'probeBackendE05Support').mockResolvedValue('unknown');
    const tool = createFileGrievanceTool(client, () => {});
    expect((await tool(args)).ok).toBe(false);
    expect(submits).toHaveLength(0);
  });

  it('reads status only for tickets saved on this phone', async () => {
    const client = makeClient();
    const get = vi.spyOn(client, 'getCitizenTicket').mockResolvedValue({
      status: 200,
      headers: {},
      data: { grievance_id: 'GRV-00104', status: 'In Progress' } as never,
    });
    const tool = createTicketStatusTool(client, (id) => id === 'GRV-00104');
    expect(await tool({ grievance_id: 'grv 104', token: 'x' })).toMatchObject({ ok: true });
    expect(await tool({ grievance_id: 'GRV-00999', token: 'x' })).toMatchObject({ ok: false });
    expect(get).toHaveBeenCalledTimes(1);
  });
});

describe('Call Vaani screen', () => {
  const openCall = async (client: AxiomApiClient) => {
    render(<CitizenApp client={client} connected storageMode="android-keystore" savedTicketIds={[]} />);
    fireEvent.click(await screen.findByRole('button', { name: new RegExp(s.callCta) }));
  };
  const connect = async () => {
    fireEvent.click(screen.getByRole('button', { name: s.callStart }));
    await waitFor(() => expect(FakeSocket.last).not.toBeNull());
    const ws = FakeSocket.last!;
    act(() => {
      ws.onopen?.();
      ws.emit({ event_type: 'interaction.connected' });
    });
    return ws;
  };

  it('is hidden when the backend cannot start calls', async () => {
    const client = makeClient();
    vi.spyOn(client, 'isLiveCallAvailable').mockResolvedValue(false);
    render(<CitizenApp client={client} connected storageMode="android-keystore" savedTicketIds={[]} />);
    await act(async () => {});
    expect(screen.queryByRole('button', { name: new RegExp(s.callCta) })).not.toBeInTheDocument();
  });

  it('connects, shows the conversation, stops talking when interrupted, and files the complaint', async () => {
    const client = makeClient();
    stubRequests(client, async () => created());
    await openCall(client);
    expect(getUserMedia).not.toHaveBeenCalled();
    const ws = await connect();

    expect(ws.url).toContain('auth_token=a%2Fb');
    expect(ws.sent.map((m) => m.event_type)).toEqual(['interaction.connect', 'input']);
    expect(screen.getByText(s.callLive)).toBeInTheDocument();

    const audio = { event_type: 'output.audio.append', data: btoa('\0\0\0\0'), stream_id: 'out_0' };
    act(() => {
      ws.emit({ event_type: 'output.audio.start', stream_id: 'out_0' });
      ws.emit(audio);
      ws.emit({ event_type: 'output.transcript.start', transcript_id: 't0', source: 'model' });
      ws.emit({ event_type: 'output.transcript.delta', transcript_id: 't0', text: 'Hello, ' });
      ws.emit({ event_type: 'output.transcript.delta', transcript_id: 't0', text: "I'm Vaani" });
      ws.emit({ event_type: 'output.transcript.start', transcript_id: 't1', source: 'user' });
      ws.emit({ event_type: 'output.interrupted' });
      ws.emit(audio);
      ws.emit({ event_type: 'output.transcript.delta', transcript_id: 't1', text: 'No water here' });
    });
    expect(sources).toHaveLength(1);
    expect(sources[0]?.stop).toHaveBeenCalled();
    expect(screen.getByText(/Hello, I'm Vaani/)).toHaveTextContent('Vaani:');
    expect(screen.getByText(/No water here/)).toHaveTextContent(`${s.callYou}:`);

    act(() => ws.emit({ event_type: 'function_call', name: 'file_grievance', call_id: 'c1', arguments: { complaint: 'No water' } }));
    expect(await screen.findByText(`${s.callFiled}: GRV-00901`)).toBeInTheDocument();
    await waitFor(() =>
      expect(ws.sent.at(-1)).toMatchObject({ event_type: 'function_result', call_id: 'c1', is_error: false })
    );

    fireEvent.click(screen.getByRole('button', { name: s.callMute }));
    expect(track.enabled).toBe(false);
    fireEvent.click(screen.getByRole('button', { name: s.callEnd }));
    expect(track.stop).toHaveBeenCalled();
    expect(ws.close).toHaveBeenCalled();
    expect(screen.getByRole('button', { name: s.callAgain })).toBeInTheDocument();
  });

  it('plays a sound when she answers, when a complaint is filed, and when the call ends', async () => {
    vi.stubGlobal('fetch', vi.fn(async (url: string) => ({ arrayBuffer: async () => url })));
    vi.stubGlobal(
      'AudioContext',
      class extends FakeAudioContext {
        decodeAudioData = async (url: unknown) => url;
      }
    );
    const played = () => sources.filter((n) => n.start.mock.calls.length > 0).map((n) => /(\w+)\.mp3/.exec(String(n.buffer))?.[1]);
    const client = makeClient();
    stubRequests(client, async () => created());
    await openCall(client);
    const ws = await connect();
    expect(played()).toEqual(['accepted']);
    act(() => ws.emit({ event_type: 'function_call', name: 'file_grievance', call_id: 'c1', arguments: { complaint: 'No water' } }));
    await screen.findByText(`${s.callFiled}: GRV-00901`);
    expect(played()).toEqual(['accepted', 'filed']);
    fireEvent.click(screen.getByRole('button', { name: s.callEnd }));
    expect(track.stop).toHaveBeenCalled();
    expect(played()).toEqual(['accepted', 'filed', 'ended']);
  });

  it('switches between phone, speaker and Bluetooth, and releases the audio after the call', async () => {
    const setRoute = vi.fn(async () => {});
    const stop = vi.fn();
    let report: (r: AudioRoutes) => void = () => {};
    vi.spyOn(callAudio, 'startCallAudio').mockImplementation((onRoutes) => {
      report = onRoutes;
      return { setRoute, stop };
    });
    const client = makeClient();
    stubRequests(client, async () => created());
    await openCall(client);
    await connect();
    expect(screen.queryByRole('button', { name: s.callSpeaker })).not.toBeInTheDocument();

    const routes: AudioRoutes['routes'] = [{ route: 'earpiece' }, { route: 'speaker' }];
    act(() => report({ routes, current: 'earpiece' }));
    fireEvent.click(screen.getByRole('button', { name: s.callSpeaker }));
    expect(setRoute).toHaveBeenLastCalledWith('speaker');
    act(() => report({ routes, current: 'speaker' }));
    expect(screen.getByRole('button', { name: s.callSpeaker })).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(screen.getByRole('button', { name: s.callSpeaker }));
    expect(setRoute).toHaveBeenLastCalledWith('earpiece');

    fireEvent.click(screen.getByRole('button', { name: s.callAudio }));
    expect(screen.getByText(s.callRouteHint)).toBeInTheDocument();
    act(() => report({ routes: [...routes, { route: 'bluetooth', name: 'My Buds' }], current: 'speaker' }));
    fireEvent.click(screen.getByRole('radio', { name: /My Buds/ }));
    expect(setRoute).toHaveBeenLastCalledWith('bluetooth');
    await waitFor(() => expect(screen.queryByRole('radiogroup')).not.toBeInTheDocument());

    expect(stop).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: s.callEnd }));
    expect(stop).toHaveBeenCalledTimes(1);
  });

  it('explains a refused microphone without opening a session', async () => {
    const client = makeClient();
    stubRequests(client, async () => created());
    const session = vi.spyOn(client, 'createCallSession');
    getUserMedia.mockRejectedValue(Object.assign(new Error('no'), { name: 'NotAllowedError' }));
    await openCall(client);
    fireEvent.click(screen.getByRole('button', { name: s.callStart }));
    expect(await screen.findByText(s.callErrMic)).toBeInTheDocument();
    expect(session).not.toHaveBeenCalled();
  });

  it('hangs up when Android Back closes the screen', async () => {
    const client = makeClient();
    stubRequests(client, async () => created());
    await openCall(client);
    const ws = await connect();
    act(() => void dismissTopOverlay());
    expect(ws.close).toHaveBeenCalled();
    expect(track.stop).toHaveBeenCalled();
    expect(screen.queryByRole('dialog', { name: s.callTitle })).not.toBeInTheDocument();
  });
});
