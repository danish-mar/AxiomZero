import { loadCallSounds, startCallAudio, type AudioRoute, type AudioRoutes, type CallAudioSession, type CallSound } from './callAudio';

/**
 * Live voice call with Vaani. Same protocol as the website's `citizen_call.js`: the backend creates the
 * session (persona, tools, API key stay there) and the phone streams audio with a short-lived token.
 */
export const LIVE_CALL_URL = 'wss://generativelanguage.googleapis.com/v1beta/interactions/live';
const INPUT_RATE = 16000;
const OUTPUT_RATE = 24000;
const CONNECT_TIMEOUT_MS = 20000;
const END_SOUND_LIMIT_MS = 2000;

export type CallPhase = 'idle' | 'connecting' | 'live' | 'ended';
export type CallErrorCode = 'mic_denied' | 'mic_unavailable' | 'session_failed' | 'connection_lost';
export type CallSpeaker = 'user' | 'vaani';

export interface CallSession {
  interactionId: string;
  authToken: string;
}

export type ToolResult = { ok: true; result: Record<string, unknown> } | { ok: false; error: string };
export type ToolHandler = (args: Record<string, unknown>) => Promise<ToolResult>;

export interface VaaniCallOptions {
  createSession: () => Promise<CallSession>;
  /** First instruction after connecting; the citizen does not hear or see it. */
  openingText: string;
  tools: Record<string, ToolHandler>;
  onPhase: (phase: CallPhase) => void;
  onError: (code: CallErrorCode) => void;
  onTranscript: (speaker: CallSpeaker, text: string) => void;
  /** Outputs the citizen can choose from; never called in a browser. */
  onRoutes?: (routes: AudioRoutes) => void;
}

interface LiveEvent {
  event_type?: string;
  type?: string;
  data?: string;
  text?: string;
  source?: string;
  stream_id?: string;
  transcript_id?: string;
  name?: string;
  call_id?: string;
  arguments?: unknown;
}

export function downsample(input: Float32Array, inputRate: number, targetRate: number): Float32Array {
  if (inputRate <= targetRate) return input;
  const ratio = inputRate / targetRate;
  const out = new Float32Array(Math.floor(input.length / ratio));
  for (let i = 0; i < out.length; i += 1) {
    const from = Math.floor(i * ratio);
    const to = Math.min(input.length, Math.max(from + 1, Math.floor((i + 1) * ratio)));
    let sum = 0;
    for (let j = from; j < to; j += 1) sum += input[j] ?? 0;
    out[i] = sum / (to - from);
  }
  return out;
}

export function toPcm16Base64(samples: Float32Array): string {
  const pcm = new Int16Array(samples.length);
  for (let i = 0; i < samples.length; i += 1) {
    const v = Math.max(-1, Math.min(1, samples[i] ?? 0));
    pcm[i] = v < 0 ? v * 0x8000 : v * 0x7fff;
  }
  const bytes = new Uint8Array(pcm.buffer);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary);
}

function pcm16FromBase64(b64: string): Float32Array<ArrayBuffer> {
  const binary = atob(b64);
  const view = new DataView(new ArrayBuffer(binary.length));
  for (let i = 0; i < binary.length; i += 1) view.setUint8(i, binary.charCodeAt(i));
  const out = new Float32Array(Math.floor(binary.length / 2));
  for (let i = 0; i < out.length; i += 1) out[i] = view.getInt16(i * 2, true) / 0x8000;
  return out;
}

function parseArgs(raw: unknown): Record<string, unknown> {
  let value = raw;
  if (typeof value === 'string') {
    try {
      value = JSON.parse(value);
    } catch {
      return {};
    }
  }
  return value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
}

export class VaaniCall {
  private ws: WebSocket | null = null;
  private stream: MediaStream | null = null;
  private inputCtx: AudioContext | null = null;
  private outputCtx: AudioContext | null = null;
  private processor: ScriptProcessorNode | null = null;
  private playing = new Set<AudioBufferSourceNode>();
  private nextPlayTime = 0;
  /** Audio already on its way when the citizen interrupted; it must not be played. */
  private interruptedStream: string | null = null;
  private currentStream: string | null = null;
  private userTranscripts = new Set<string>();
  private phase: CallPhase = 'idle';
  private muted = false;
  private audio: CallAudioSession | null = null;
  private sounds: Partial<Record<CallSound, AudioBuffer>> = {};
  private ringTimer: ReturnType<typeof setInterval> | null = null;
  private connectTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(private readonly opts: VaaniCallOptions) {}

  setMuted(muted: boolean): void {
    this.muted = muted;
    this.stream?.getAudioTracks().forEach((t) => {
      t.enabled = !muted;
    });
  }

  async setRoute(route: AudioRoute): Promise<void> {
    await this.audio?.setRoute(route);
  }

  /** Returns false when the sound could not be played. */
  playSound(name: CallSound, onDone?: () => void): boolean {
    const ctx = this.outputCtx;
    const buffer = this.sounds[name];
    if (!ctx || !buffer) return false;
    const node = ctx.createBufferSource();
    node.buffer = buffer;
    node.connect(ctx.destination);
    if (onDone) node.onended = onDone;
    node.start();
    return true;
  }

  /** Call from a tap, so Android allows sound to play. */
  async start(): Promise<void> {
    if (this.phase !== 'idle') return;
    this.setPhase('connecting');
    try {
      this.inputCtx = new AudioContext();
      this.outputCtx = new AudioContext({ sampleRate: OUTPUT_RATE });
    } catch {
      this.fail('mic_unavailable');
      return;
    }

    // Ask for the microphone first, so a refusal never opens a paid session.
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
      if (!this.isOpen()) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      this.stream = stream;
      this.setMuted(this.muted);
    } catch (err) {
      const name = (err as { name?: string } | null)?.name;
      this.fail(name === 'NotAllowedError' || name === 'SecurityError' ? 'mic_denied' : 'mic_unavailable');
      return;
    }

    this.audio = startCallAudio((routes) => this.opts.onRoutes?.(routes));
    void loadCallSounds(this.outputCtx).then((sounds) => {
      this.sounds = sounds;
    });
    this.startRinging();
    this.connectTimer = setTimeout(() => this.fail('session_failed'), CONNECT_TIMEOUT_MS);
    let session: CallSession;
    try {
      session = await this.opts.createSession();
    } catch {
      this.fail('session_failed');
      return;
    }
    if (!this.isOpen()) return;

    const ws = new WebSocket(`${LIVE_CALL_URL}?auth_token=${encodeURIComponent(session.authToken)}`);
    ws.binaryType = 'arraybuffer';
    this.ws = ws;
    ws.onopen = () => {
      this.send({ event_type: 'interaction.connect', id: session.interactionId });
    };
    ws.onmessage = (ev: MessageEvent) => this.handleMessage(ev.data);
    ws.onerror = () => this.fail(this.phase === 'live' ? 'connection_lost' : 'session_failed');
    ws.onclose = () => this.fail(this.phase === 'live' ? 'connection_lost' : 'session_failed');
  }

  end(): void {
    if (this.phase === 'ended') return;
    this.setPhase('ended');
    this.release();
  }

  private isOpen(): boolean {
    return this.phase === 'connecting' || this.phase === 'live';
  }

  private fail(code: CallErrorCode): void {
    if (!this.isOpen()) return;
    this.end();
    this.opts.onError(code);
  }

  private setPhase(phase: CallPhase): void {
    this.phase = phase;
    this.opts.onPhase(phase);
  }

  private send(message: Record<string, unknown>): void {
    if (this.ws?.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify(message));
  }

  private release(): void {
    this.stopRinging();
    this.stopPlayback();
    if (this.connectTimer) clearTimeout(this.connectTimer);
    this.connectTimer = null;
    if (this.processor) {
      this.processor.onaudioprocess = null;
      this.processor.disconnect();
      this.processor = null;
    }
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = null;
    if (this.ws) {
      this.ws.onclose = null;
      this.ws.onerror = null;
      this.ws.onmessage = null;
      this.ws.close();
      this.ws = null;
    }
    void this.inputCtx?.close().catch(() => {});
    this.inputCtx = null;

    // The microphone and connection are already closed; only the hang-up sound is still playing.
    const { outputCtx, audio } = this;
    let closed = false;
    const close = () => {
      if (closed) return;
      closed = true;
      void outputCtx?.close().catch(() => {});
      audio?.stop();
    };
    if (this.playSound('ended', close)) setTimeout(close, END_SOUND_LIMIT_MS);
    else close();
    this.outputCtx = null;
    this.audio = null;
  }

  private handleMessage(raw: unknown): void {
    if (!this.isOpen()) return;
    let ev: LiveEvent;
    try {
      ev = JSON.parse(typeof raw === 'string' ? raw : new TextDecoder().decode(raw as ArrayBuffer)) as LiveEvent;
    } catch {
      return;
    }
    const type = ev?.event_type ?? ev?.type;
    switch (type) {
      case 'interaction.connected':
        if (this.phase !== 'connecting') return;
        if (this.connectTimer) clearTimeout(this.connectTimer);
        this.stopRinging();
        this.playSound('accepted');
        this.setPhase('live');
        this.send({ event_type: 'input', content: [{ type: 'text', text: this.opts.openingText }] });
        this.startMicrophone();
        return;
      case 'output.audio.start':
        this.currentStream = ev.stream_id ?? null;
        this.interruptedStream = null;
        return;
      case 'output.audio.append':
        if (ev.data && !(this.interruptedStream && ev.stream_id === this.interruptedStream)) this.play(ev.data);
        return;
      case 'output.interrupted':
        this.interruptedStream = this.currentStream;
        this.stopPlayback();
        return;
      case 'output.transcript.start':
        if (ev.source === 'user' && ev.transcript_id) this.userTranscripts.add(ev.transcript_id);
        return;
      case 'output.transcript.delta':
        if (ev.text) {
          const fromUser = ev.source === 'user' || this.userTranscripts.has(ev.transcript_id ?? '');
          this.opts.onTranscript(fromUser ? 'user' : 'vaani', ev.text);
        }
        return;
      case 'function_call':
        void this.runTool(ev);
        return;
      case 'error':
        this.fail('connection_lost');
        return;
      default:
    }
  }

  private async runTool(ev: LiveEvent): Promise<void> {
    const handler = ev.name ? this.opts.tools[ev.name] : undefined;
    let outcome: ToolResult;
    try {
      outcome = handler ? await handler(parseArgs(ev.arguments)) : { ok: false, error: 'This action is not available.' };
    } catch {
      outcome = { ok: false, error: 'This action failed.' };
    }
    this.send({
      event_type: 'function_result',
      call_id: ev.call_id,
      name: ev.name,
      is_error: !outcome.ok,
      result: outcome.ok ? outcome.result : { error: outcome.error },
    });
  }

  private startMicrophone(): void {
    const ctx = this.inputCtx;
    if (!ctx || !this.stream) return;
    void ctx.resume().catch(() => {});
    const source = ctx.createMediaStreamSource(this.stream);
    // Deprecated but supported by every WebView the app runs on, and it needs no separate worklet file.
    const processor = ctx.createScriptProcessor(4096, 1, 1);
    processor.onaudioprocess = (ev) => {
      if (this.phase !== 'live' || this.muted) return;
      const samples = downsample(ev.inputBuffer.getChannelData(0), ctx.sampleRate, INPUT_RATE);
      this.send({ event_type: 'input.audio.append', data: toPcm16Base64(samples) });
    };
    source.connect(processor);
    processor.connect(ctx.destination);
    this.processor = processor;
  }

  private play(b64: string): void {
    const ctx = this.outputCtx;
    if (!ctx) return;
    if (ctx.state === 'suspended') void ctx.resume().catch(() => {});
    const samples = pcm16FromBase64(b64);
    if (samples.length === 0) return;
    const buffer = ctx.createBuffer(1, samples.length, OUTPUT_RATE);
    buffer.copyToChannel(samples, 0);
    const node = ctx.createBufferSource();
    node.buffer = buffer;
    node.connect(ctx.destination);
    node.onended = () => this.playing.delete(node);
    this.playing.add(node);
    this.nextPlayTime = Math.max(this.nextPlayTime, ctx.currentTime + 0.04);
    node.start(this.nextPlayTime);
    this.nextPlayTime += buffer.duration;
  }

  private stopPlayback(): void {
    this.playing.forEach((node) => {
      try {
        node.stop();
      } catch {
        // Already finished.
      }
    });
    this.playing.clear();
    this.nextPlayTime = 0;
  }

  private startRinging(): void {
    const ring = () => {
      const ctx = this.outputCtx;
      if (!ctx) return;
      const at = ctx.currentTime + 0.05;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.exponentialRampToValueAtTime(0.08, at + 0.04);
      gain.gain.setValueAtTime(0.08, at + 0.8);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.85);
      gain.connect(ctx.destination);
      for (const hz of [400, 450]) {
        const osc = ctx.createOscillator();
        osc.frequency.value = hz;
        osc.connect(gain);
        osc.start(at);
        osc.stop(at + 0.9);
      }
    };
    ring();
    this.ringTimer = setInterval(ring, 2400);
  }

  private stopRinging(): void {
    if (this.ringTimer) clearInterval(this.ringTimer);
    this.ringTimer = null;
  }
}
