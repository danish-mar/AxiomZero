import { useEffect, useMemo, useRef, useState } from 'react';
import type { AxiomApiClient } from '../api/client';
import { openAppSettingsForMic } from '../audio/voiceService';
import {
  AppHeader,
  BluetoothIcon,
  BottomSheet,
  Button,
  CaptionsIcon,
  CloseIcon,
  EarpieceIcon,
  HangUpIcon,
  HeadphonesIcon,
  MicOffIcon,
  NotificationBanner,
  PhoneIcon,
  SpeakerIcon,
} from '../components/ui';
import type { CitizenStrings, InterfaceLanguage } from '../i18n/citizen';
import { registerOverlay } from '../navigation/overlayStack';
import type { AudioRoute, AudioRoutes } from './callAudio';
import { CallButton } from './CallButton';
import { createFileGrievanceTool, createTicketStatusTool, type CallFilingNotice } from './callTools';
import { VaaniCall, type CallErrorCode, type CallPhase, type CallSpeaker } from './vaaniCall';

const GREETING_LANGUAGE: Record<InterfaceLanguage, string> = { en: 'English', mr: 'Marathi', hi: 'Hindi' };

function buildOpeningText(lang: InterfaceLanguage): string {
  return [
    `The call just connected. Greet the caller first, in ${GREETING_LANGUAGE[lang]}, using your usual opening line, then adapt to the language they speak.`,
    'Never call file_grievance on your own. First read the complaint and place back, ask "Shall I file this?", and wait. Call it only after the caller has answered yes to that exact question.',
    'The caller is using the AXIOM ZERO phone app. After file_grievance succeeds, say the complaint is saved on this phone under My Tickets. There is no token on screen, so do not mention one.',
    "To check a complaint saved on this phone, call check_ticket_status with its number and the token 'saved'. This works without asking the caller for a token, so never ask for one.",
  ].join(' ');
}

const ROUTE_ICONS: Record<AudioRoute, typeof SpeakerIcon> = {
  earpiece: EarpieceIcon,
  speaker: SpeakerIcon,
  wired: HeadphonesIcon,
  bluetooth: BluetoothIcon,
};

interface TranscriptTurn {
  speaker: CallSpeaker;
  text: string;
}

export interface VaaniCallScreenProps {
  client: AxiomApiClient;
  connected: boolean;
  interfaceLang: InterfaceLanguage;
  strings: CitizenStrings;
  savedTicketIds: string[];
  onClose: () => void;
  /** A complaint was created or may have been created: refresh tickets and pending records. */
  onFilingChanged: () => void;
  onOpenTicket: (grievanceId: string) => void;
  onOpenPending: () => void;
}

export function VaaniCallScreen({
  client,
  connected,
  interfaceLang,
  strings: s,
  savedTicketIds,
  onClose,
  onFilingChanged,
  onOpenTicket,
  onOpenPending,
}: VaaniCallScreenProps) {
  const [phase, setPhase] = useState<CallPhase>('idle');
  const [error, setError] = useState<CallErrorCode | null>(null);
  const [muted, setMuted] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [turns, setTurns] = useState<TranscriptTurn[]>([]);
  const [notices, setNotices] = useState<CallFilingNotice[]>([]);
  const [audio, setAudio] = useState<AudioRoutes | null>(null);
  const [audioSheetOpen, setAudioSheetOpen] = useState(false);
  const [routeFailed, setRouteFailed] = useState(false);
  const [captionsOn, setCaptionsOn] = useState(true);
  const callRef = useRef<VaaniCall | null>(null);
  const transcriptRef = useRef<HTMLDivElement>(null);

  const savedIdsRef = useRef(savedTicketIds);
  savedIdsRef.current = savedTicketIds;
  const onFilingChangedRef = useRef(onFilingChanged);
  onFilingChangedRef.current = onFilingChanged;
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  // One filing tool for the whole screen, so "call again" cannot file the same complaint twice.
  const tools = useMemo(
    () => ({
      file_grievance: createFileGrievanceTool(client, (notice) => {
        setNotices((prev) => [...prev, notice]);
        if (notice.kind !== 'uncertain') callRef.current?.playSound('filed');
        onFilingChangedRef.current();
      }),
      check_ticket_status: createTicketStatusTool(client, (id) => savedIdsRef.current.includes(id)),
    }),
    [client]
  );

  const active = phase === 'connecting' || phase === 'live';

  useEffect(() => registerOverlay('vaani-call', () => onCloseRef.current()), []);
  useEffect(() => () => callRef.current?.end(), []);

  // Android stops the microphone in the background, so a hidden call would only be silence.
  useEffect(() => {
    if (!active) return;
    const onHidden = () => {
      if (document.hidden) callRef.current?.end();
    };
    document.addEventListener('visibilitychange', onHidden);
    let lock: { release: () => Promise<void> } | null = null;
    let released = false;
    navigator.wakeLock
      ?.request('screen')
      .then((l) => {
        if (released) void l.release().catch(() => {});
        else lock = l;
      })
      .catch(() => {});
    return () => {
      released = true;
      void lock?.release().catch(() => {});
      document.removeEventListener('visibilitychange', onHidden);
    };
  }, [active]);

  useEffect(() => {
    if (phase !== 'live') return;
    const startedAt = Date.now();
    const timer = setInterval(() => setSeconds(Math.floor((Date.now() - startedAt) / 1000)), 500);
    return () => clearInterval(timer);
  }, [phase]);

  useEffect(() => {
    const box = transcriptRef.current;
    if (box) box.scrollTop = box.scrollHeight;
  }, [turns, captionsOn]);

  useEffect(() => {
    if (!active) setAudioSheetOpen(false);
  }, [active]);

  const startCall = () => {
    callRef.current?.end();
    setError(null);
    setMuted(false);
    setSeconds(0);
    setTurns([]);
    setAudio(null);
    setRouteFailed(false);
    const call = new VaaniCall({
      createSession: () => client.createCallSession(),
      openingText: buildOpeningText(interfaceLang),
      tools,
      onPhase: setPhase,
      onError: setError,
      onRoutes: setAudio,
      onTranscript: (speaker, text) =>
        setTurns((prev) => {
          const last = prev[prev.length - 1];
          return last?.speaker === speaker
            ? [...prev.slice(0, -1), { speaker, text: last.text + text }]
            : [...prev, { speaker, text: text.trimStart() }];
        }),
    });
    callRef.current = call;
    void call.start();
  };

  const toggleMute = () => {
    callRef.current?.setMuted(!muted);
    setMuted(!muted);
  };

  const chooseRoute = async (route: AudioRoute) => {
    setRouteFailed(false);
    try {
      await callRef.current?.setRoute(route);
      return true;
    } catch {
      setRouteFailed(true);
      return false;
    }
  };
  const routeLabel: Record<AudioRoute, string> = {
    earpiece: s.callRouteEarpiece,
    speaker: s.callSpeaker,
    wired: s.callRouteWired,
    bluetooth: s.callRouteBluetooth,
  };
  const routes = audio?.routes ?? [];
  const onSpeaker = audio?.current === 'speaker';
  const quietRoute = (['bluetooth', 'wired', 'earpiece'] as const).find((r) => routes.some((x) => x.route === r));
  const RouteIcon = ROUTE_ICONS[audio?.current ?? 'earpiece'];

  const errorText: Record<CallErrorCode, string> = {
    mic_denied: s.callErrMic,
    mic_unavailable: s.callErrMicUnavailable,
    session_failed: s.callErrSession,
    connection_lost: s.callErrLost,
  };
  const status =
    phase === 'connecting'
      ? s.callConnecting
      : phase === 'live'
        ? muted
          ? s.callMuted
          : s.callLive
        : phase === 'ended'
          ? s.callEnded
          : s.callIntro;
  const clock = `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={s.callTitle}
      className="fixed inset-0 z-40 ax-backdrop flex flex-col text-[#0f1f30]"
    >
      <AppHeader
        title={s.callTitle}
        subtitle={s.callRole}
        showLogo
        {...(active ? {} : { backLabel: s.backLabel, onBack: onClose })}
      />

      <div className="flex-1 min-h-0 overflow-y-auto w-full max-w-2xl mx-auto px-4 pt-6 pb-4 flex flex-col gap-4">
        <section className="flex flex-col items-center text-center shrink-0">
          <div className="relative w-28 h-28" aria-hidden="true">
            {(phase === 'connecting' || (phase === 'live' && !muted)) && (
              <>
                <span className="ax-ripple" />
                <span className="ax-ripple ax-ripple-late" />
              </>
            )}
            <div className="ax-orb relative w-full h-full rounded-full flex items-center justify-center text-white text-[46px] font-bold">
              V
            </div>
          </div>
          <h2 className="mt-4 text-[28px] font-bold leading-[1.25]">Vaani</h2>
          {(phase === 'live' || (phase === 'ended' && seconds > 0)) && (
            <p className="tabular text-[17px] font-semibold text-[#1f6b56]">{clock}</p>
          )}
          <p role="status" className="mt-0.5 text-[15px] leading-[1.45] text-[#33465a]">
            {status}
          </p>
        </section>

        {error && (
          <NotificationBanner
            tone="danger"
            message={errorText[error]}
            {...(error === 'mic_denied'
              ? {
                  action: (
                    <Button variant="outline" onClick={() => void openAppSettingsForMic()}>
                      {s.voiceOpenSettingsBtn}
                    </Button>
                  ),
                }
              : {})}
          />
        )}

        {notices.map((notice, i) =>
          notice.kind === 'filed' ? (
            <NotificationBanner
              key={i}
              tone="success"
              title={`${s.callFiled}: ${notice.grievanceId}`}
              message={s.callFiledDesc}
              {...(active
                ? {}
                : {
                    action: (
                      <Button variant="outline" onClick={() => onOpenTicket(notice.grievanceId)}>
                        {s.callOpenTicket}
                      </Button>
                    ),
                  })}
            />
          ) : (
            <NotificationBanner
              key={i}
              tone="warning"
              title={notice.kind === 'uncertain' ? s.callUncertain : `${s.callRecover}: ${notice.grievanceId}`}
              message={notice.kind === 'uncertain' ? s.callUncertainDesc : s.callRecoverDesc}
              {...(active
                ? {}
                : {
                    action: (
                      <Button variant="outline" onClick={onOpenPending}>
                        {s.callOpenPending}
                      </Button>
                    ),
                  })}
            />
          )
        )}

        {captionsOn && (phase === 'live' || turns.length > 0) && (
          <section
            aria-label={s.callTranscript}
            className="ax-glass rounded-[20px] border border-[#dce5ee] p-4 flex-1 min-h-[96px] flex flex-col"
          >
            <div ref={transcriptRef} className="flex-1 min-h-0 overflow-y-auto space-y-2 text-[15px] leading-[1.5]">
              {turns.length === 0 && <p className="text-[#526579]">{s.callCaptionsEmpty}</p>}
              {turns.map((turn, i) => (
                <p key={i} className="wrap-anywhere">
                  <span className={`font-semibold ${turn.speaker === 'user' ? 'text-[#0f1f30]' : 'text-[#1f6b56]'}`}>
                    {turn.speaker === 'user' ? s.callYou : 'Vaani'}:
                  </span>{' '}
                  {turn.text}
                </p>
              ))}
            </div>
          </section>
        )}

        {!active && turns.length === 0 && (
          <section className="ax-glass rounded-[20px] border border-[#dce5ee] p-4 space-y-2 text-[14px] leading-[1.5] text-[#33465a]">
            <p>{s.callFilesNote}</p>
            <p>{s.callPrivacy}</p>
          </section>
        )}
        {!connected && !active && <NotificationBanner tone="warning" message={s.callOffline} />}
      </div>

      <div className="ax-glass rounded-t-[28px] border-t border-[#dce5ee] safe-bottom">
        <div className="w-full max-w-md mx-auto px-3 pt-5 pb-5">
          {active ? (
            <>
              <div className="flex justify-around gap-1">
                <CallButton
                  label={muted ? s.callUnmute : s.callMute}
                  icon={<MicOffIcon className="w-6 h-6" />}
                  pressed={muted}
                  disabled={phase !== 'live'}
                  onClick={toggleMute}
                />
                {audio && (
                  <>
                    <CallButton
                      label={s.callSpeaker}
                      icon={<SpeakerIcon className="w-6 h-6" />}
                      pressed={onSpeaker}
                      disabled={!routes.some((x) => x.route === 'speaker') || !quietRoute}
                      onClick={() => void chooseRoute(onSpeaker && quietRoute ? quietRoute : 'speaker')}
                    />
                    <CallButton
                      label={s.callAudio}
                      icon={<RouteIcon className="w-6 h-6" />}
                      hasPopup
                      onClick={() => {
                        setRouteFailed(false);
                        setAudioSheetOpen(true);
                      }}
                    />
                  </>
                )}
                <CallButton
                  label={s.callCaptions}
                  icon={<CaptionsIcon className="w-6 h-6" />}
                  pressed={captionsOn}
                  onClick={() => setCaptionsOn(!captionsOn)}
                />
              </div>
              {routeFailed && !audioSheetOpen && (
                <p role="alert" className="mt-3 text-center text-[14px] text-[#b42318]">
                  {s.callRouteFailed}
                </p>
              )}
              <div className="mt-5 flex justify-center">
                <CallButton
                  label={s.callEnd}
                  icon={<HangUpIcon className="w-8 h-8" />}
                  tone="end"
                  onClick={() => callRef.current?.end()}
                />
              </div>
            </>
          ) : (
            <div className="flex justify-evenly">
              {phase === 'ended' && (
                <CallButton label={s.callClose} icon={<CloseIcon className="w-7 h-7" />} tone="large" onClick={onClose} />
              )}
              <CallButton
                label={phase === 'ended' ? s.callAgain : s.callStart}
                icon={<PhoneIcon className="w-7 h-7" />}
                tone="start"
                disabled={!connected}
                onClick={startCall}
              />
            </div>
          )}
        </div>
      </div>

      <BottomSheet open={audioSheetOpen} title={s.callAudio} onClose={() => setAudioSheetOpen(false)}>
        <div role="radiogroup" aria-label={s.callAudio} className="space-y-3">
          {routes.map(({ route, name }) => {
            const Icon = ROUTE_ICONS[route];
            const selected = route === audio?.current;
            return (
              <button
                key={route}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => void chooseRoute(route).then((ok) => ok && setAudioSheetOpen(false))}
                className={[
                  'ax-focus ax-press w-full min-h-[56px] px-4 rounded-[14px] border flex items-center gap-3 text-left font-semibold cursor-pointer',
                  selected ? 'bg-[#e6f4ee] border-[#1f6b56] text-[#175242]' : 'bg-white/65 border-[#dce5ee]',
                ].join(' ')}
              >
                <Icon className="w-6 h-6 shrink-0" />
                <span className="min-w-0 flex-1 truncate">{name || routeLabel[route]}</span>
                {selected && <span aria-hidden="true">✓</span>}
              </button>
            );
          })}
          {!routes.some((x) => x.route === 'bluetooth') && (
            <p className="text-[14px] leading-[1.5] text-[#526579]">{s.callRouteHint}</p>
          )}
          {routeFailed && (
            <p role="alert" className="text-[14px] text-[#b42318]">
              {s.callRouteFailed}
            </p>
          )}
        </div>
      </BottomSheet>
    </div>
  );
}
