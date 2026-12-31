import { Capacitor, registerPlugin, type PluginListenerHandle } from '@capacitor/core';
import acceptedUrl from './sounds/accepted.mp3';
import endedUrl from './sounds/ended.mp3';
import filedUrl from './sounds/filed.mp3';

/** Phone-call audio output. Must match `AxiomCallAudioPlugin.java`. */
export type AudioRoute = 'earpiece' | 'speaker' | 'wired' | 'bluetooth';

export interface AudioRoutes {
  routes: Array<{ route: AudioRoute; name?: string }>;
  current?: AudioRoute;
}

interface AxiomCallAudioPluginInterface {
  start(): Promise<AudioRoutes>;
  setRoute(options: { route: AudioRoute }): Promise<AudioRoutes>;
  stop(): Promise<void>;
  addListener(event: 'routesChanged', listener: (routes: AudioRoutes) => void): Promise<PluginListenerHandle>;
}

const AxiomCallAudioNative = registerPlugin<AxiomCallAudioPluginInterface>('AxiomCallAudio');

export interface CallAudioSession {
  setRoute: (route: AudioRoute) => Promise<void>;
  stop: () => void;
}

let latestSession = 0;

/** Routes the call like a phone call. In a browser there is nothing to choose, so `onRoutes` never fires. */
export function startCallAudio(onRoutes: (routes: AudioRoutes) => void): CallAudioSession {
  if (!Capacitor.isNativePlatform()) return { setRoute: async () => {}, stop: () => {} };
  latestSession += 1;
  const id = latestSession;
  let stopped = false;
  const report = (routes: AudioRoutes) => {
    if (!stopped) onRoutes(routes);
  };
  const listener = AxiomCallAudioNative.addListener('routesChanged', report);
  // Without routing the call still works on the phone's own choice of output.
  listener.catch(() => {});
  AxiomCallAudioNative.start().then(report, () => {});
  return {
    setRoute: async (route) => report(await AxiomCallAudioNative.setRoute({ route })),
    stop: () => {
      if (stopped) return;
      stopped = true;
      listener.then((l) => l.remove()).catch(() => {});
      // "Call again" may already have started the next call.
      if (id === latestSession) AxiomCallAudioNative.stop().catch(() => {});
    },
  };
}

export type CallSound = 'accepted' | 'filed' | 'ended';
const SOUND_URLS: Record<CallSound, string> = { accepted: acceptedUrl, filed: filedUrl, ended: endedUrl };

/** Decoded into the call's own audio context, so the sounds come out where Vaani's voice does. */
export async function loadCallSounds(ctx: AudioContext): Promise<Partial<Record<CallSound, AudioBuffer>>> {
  const loaded: Partial<Record<CallSound, AudioBuffer>> = {};
  await Promise.all(
    (Object.keys(SOUND_URLS) as CallSound[]).map(async (name) => {
      try {
        const response = await fetch(SOUND_URLS[name]);
        loaded[name] = await ctx.decodeAudioData(await response.arrayBuffer());
      } catch {
        // A missing sound must never affect the call.
      }
    })
  );
  return loaded;
}
