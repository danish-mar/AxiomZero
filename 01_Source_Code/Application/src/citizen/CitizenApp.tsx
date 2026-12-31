import { useCallback, useEffect, useRef, useState } from 'react';
import type { AxiomApiClient } from '../api/client';
import { ApiError } from '../api/errors';
import type {
  CitizenTicket,
  GrievanceReplayResponse,
  GrievanceSubmitRequest,
  GrievanceSubmitResponse,
  IntakeResponse,
} from '../api/types';
import {
  AppHeader,
  BottomNav,
  BottomSheet,
  Button,
  ChevronRightIcon,
  CitizenComplaintCard,
  ClockIcon,
  ConfirmDialog,
  EmptyState,
  GlobeIcon,
  HomeIcon,
  Input,
  KeyboardIcon,
  LoadingSkeleton,
  MenuIcon,
  MicIcon,
  NotificationBanner,
  PhoneIcon,
  PlusCircleIcon,
  ShieldIcon,
  TextArea,
  TicketIcon,
  type BottomNavItem,
  type LifecycleStatus,
} from '../components/ui';
import {
  INTERFACE_LANGUAGE_OPTIONS,
  getCitizenStrings,
  isInterfaceLanguage,
  localizeLifecycleStatus,
  type InterfaceLanguage,
} from '../i18n/citizen';
import { registerOverlay } from '../navigation/overlayStack';
import {
  getSavedInterfaceLanguage,
  listSensitiveDrafts,
  removePendingSubmission,
  removeSensitiveDraft,
  removeTicketToken,
  saveInterfaceLanguage,
  saveSensitiveDraft,
  saveTicketToken,
  type PendingSubmissionRecord,
  type SecureStorageBackendMode,
} from '../storage/secureStorage';
import { formatHumanDate } from '../utils/formatDate';
import {
  INITIAL_CITIZEN_DRAFT,
  MAX_COMPLAINT_CHARS,
  hasUnsentDraft,
  validateComplaintText,
  type CitizenDraftForm,
  type CitizenTab,
} from './types';
import { VoiceIntakePanel } from './VoiceIntakePanel';
import { MediaPicker } from './MediaPicker';
import { MediaUploadStatus, TicketMediaPanel } from './TicketMediaPanel';
import { DraftReviewScreen } from './DraftReviewScreen';
import { SubmissionResultScreen } from './SubmissionResultScreen';
import { MyTicketsScreen } from './MyTicketsScreen';
import { PendingSubmissionsScreen } from './PendingSubmissionsScreen';
import { TicketDetailScreen } from './TicketDetailScreen';
import {
  loadActionablePendingSubmissions,
  probeBackendE05Support,
  queueOfflinePendingSubmission,
  recoverPendingTicketAccess,
  retryPendingSubmission,
  type PendingAction,
  verifyExistingTicketAccess,
} from './pendingQueue';
import {
  buildDraftSubmitPayload,
  createDirectFallbackSnapshot,
  isSnapshotFresh,
  mergeInitialReviewLocation,
  snapshotFromIntake,
  type IntakeSnapshot,
  type ReviewEditState,
} from './draftReview';
import { getCitizenAllowedActions, sortTicketIdsNewestFirst } from './ticketHelpers';
import { VaaniCallScreen } from '../call/VaaniCallScreen';
import { cleanupOrphanRecordings } from '../audio/voiceService';
import { releaseAttachment, type MediaAttachment } from '../media/mediaService';
import { useMediaUploads } from '../media/useMediaUploads';

const ACTIVE_DRAFT_ID = 'citizen_active_draft';

const VALID_STATUSES: ReadonlySet<string> = new Set([
  'Pending Citizen Confirmation',
  'In Progress',
  'Resolved',
  'Closed',
]);

function toLifecycleStatus(raw: string): LifecycleStatus {
  if (VALID_STATUSES.has(raw)) {
    return raw as LifecycleStatus;
  }
  return 'In Progress';
}

export interface CitizenAppProps {
  client: AxiomApiClient;
  connected: boolean;
  storageMode: SecureStorageBackendMode;
  savedTicketIds: string[];
  /** Called after a confirmed submission so saved tickets reload immediately. */
  onTicketsChanged?: () => void;
  /** Optional dev-only callback slots (never passed in production builds). */
  onOpenDevTool?: () => void;
}

export function CitizenApp({
  client,
  connected,
  storageMode,
  savedTicketIds,
  onTicketsChanged,
  onOpenDevTool,
}: CitizenAppProps) {
  const [interfaceLang, setInterfaceLang] = useState<InterfaceLanguage>('en');
  const [activeTab, setActiveTab] = useState<CitizenTab>('home');
  const [composeStep, setComposeStep] = useState<'edit' | 'review' | 'result'>('edit');
  const [draft, setDraft] = useState<CitizenDraftForm>(INITIAL_CITIZEN_DRAFT);
  const [touchedText, setTouchedText] = useState(false);
  const [transcriptAppliedNotice, setTranscriptAppliedNotice] = useState(false);
  const [langSheetOpen, setLangSheetOpen] = useState(false);
  const [discardDialogOpen, setDiscardDialogOpen] = useState(false);
  const [keyboardOpen, setKeyboardOpen] = useState(false);

  // M3.3 Draft Review & Explicit Submission state
  const [preparingReview, setPreparingReview] = useState(false);
  const [intakeSnapshot, setIntakeSnapshot] = useState<IntakeSnapshot | null>(null);
  const [intakeWarning, setIntakeWarning] = useState<string | null>(null);
  const [reviewEdits, setReviewEdits] = useState<ReviewEditState>({
    normalizedText: '',
    taluka: '',
    locality: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<{
    message: string;
    isAmbiguous: boolean;
    canSafeRetry: boolean;
  } | null>(null);
  const [pendingAttempt, setPendingAttempt] = useState<{
    idempotencyKey: string;
    recoveryNonce: string;
    payload: GrievanceSubmitRequest;
    originalAttemptProtected: boolean;
  } | null>(null);
  const [submissionResult, setSubmissionResult] = useState<{
    outcome: 'CREATED' | 'REPLAYED';
    response: GrievanceSubmitResponse | GrievanceReplayResponse;
    storageSaved: boolean;
    needsRecovery?: boolean;
    /** Attachments could not be sent because this phone has no working access to the ticket yet. */
    mediaNotSent?: boolean;
  } | null>(null);

  // Photos & videos stay in memory only: they are too large for encrypted Keystore storage.
  const [stagedMedia, setStagedMedia] = useState<MediaAttachment[]>([]);
  const stagedMediaRef = useRef<MediaAttachment[]>(stagedMedia);
  stagedMediaRef.current = stagedMedia;
  const mediaUploads = useMediaUploads(client);

  // Live voice call. Shown only when this backend says it can start one.
  const [callAvailable, setCallAvailable] = useState(false);
  const [callOpen, setCallOpen] = useState(false);
  useEffect(() => {
    if (!connected) return;
    let active = true;
    void client.isLiveCallAvailable().then((ok) => {
      if (active) setCallAvailable(ok);
    });
    return () => {
      active = false;
    };
  }, [client, connected]);

  // M5.1 E05 Pending Submissions & C12 Access Recovery state
  const [moreView, setMoreView] = useState<'root' | 'pending'>('root');
  const [pendingRecords, setPendingRecords] = useState<PendingSubmissionRecord[]>([]);
  const [pendingBusyKey, setPendingBusyKey] = useState<string | null>(null);
  const [pendingBanner, setPendingBanner] = useState<{
    tone: 'success' | 'warning' | 'danger' | 'info';
    message: string;
  } | null>(null);

  const [tickets, setTickets] = useState<CitizenTicket[]>([]);
  const [ticketsLoading, setTicketsLoading] = useState(false);
  const [ticketFetchLimit, setTicketFetchLimit] = useState(25);
  // A code, not translated text: loading must not depend on the language, or switching it refetches every ticket.
  const [ticketsLoadIssue, setTicketsLoadIssue] = useState<'failed' | 'partial' | null>(null);
  const ticketsLoadSeq = useRef(0);
  const [selectedTicket, setSelectedTicket] = useState<CitizenTicket | null>(null);
  const [detailRefreshing, setDetailRefreshing] = useState(false);
  const [detailMutating, setDetailMutating] = useState(false);
  const [detailBanner, setDetailBanner] = useState<{
    tone: 'success' | 'warning' | 'danger' | 'info';
    message: string;
  } | null>(null);
  const [draftHydrated, setDraftHydrated] = useState(false);

  const s = getCitizenStrings(interfaceLang);
  const ticketsError = ticketsLoadIssue === 'failed' ? s.ticketLoadErrorMsg : null;
  const ticketsPartialWarning = ticketsLoadIssue === 'partial' ? s.partialTicketLoadMsg : null;
  const validation = validateComplaintText(draft.text);
  const isComposeValid = validation === 'ok';
  const origin = client.getBaseUrl();
  const extFlags = client.getExtensionFlags();
  const e01Enabled = Boolean(extFlags.E01);
  const e05Enabled = Boolean(extFlags.E05);

  const tabRef = useRef<CitizenTab>(activeTab);
  tabRef.current = activeTab;
  const moreViewRef = useRef<'root' | 'pending'>(moreView);
  moreViewRef.current = moreView;
  const composeStepRef = useRef(composeStep);
  composeStepRef.current = composeStep;
  const draftRef = useRef<CitizenDraftForm>(draft);
  draftRef.current = draft;
  const intakeSeqRef = useRef(0);
  const submitInFlightRef = useRef(false);
  const ticketMutationRef = useRef(false);
  const pendingActionRef = useRef(false);
  const selectedTicketRef = useRef<CitizenTicket | null>(selectedTicket);
  selectedTicketRef.current = selectedTicket;
  const mainRef = useRef<HTMLElement>(null);

  // Reset scroll position when switching tabs or compose steps so result/review headers never clip.
  useEffect(() => {
    if (mainRef.current) {
      mainRef.current.scrollTop = 0;
    }
  }, [activeTab, composeStep, moreView, selectedTicket?.grievance_id]);

  // Clean up any orphaned temporary audio files left from a prior crash/session.
  useEffect(() => {
    void cleanupOrphanRecordings();
  }, []);

  // Restore saved non-sensitive interface language preference on mount.
  useEffect(() => {
    let mounted = true;
    void getSavedInterfaceLanguage().then((stored) => {
      if (mounted && isInterfaceLanguage(stored)) {
        setInterfaceLang(stored);
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  // Restore encrypted unsent draft from secure storage (when available) on mount.
  useEffect(() => {
    let mounted = true;
    setDraftHydrated(false);
    void listSensitiveDrafts(origin)
      .then((drafts) => {
        if (!mounted) return;
        const saved = drafts.find((d) => d.draftId === ACTIVE_DRAFT_ID);
        if (saved && (saved.rawText.trim().length > 0 || (saved.locality ?? '').trim().length > 0)) {
          setDraft((prev) => ({
            ...prev,
            text: saved.rawText,
            areaLandmark: saved.locality ?? '',
          }));
        }
      })
      .catch(() => {
        // Ignore read failure; keep empty in-memory form honestly
      })
      .finally(() => {
        if (mounted) setDraftHydrated(true);
      });
    return () => {
      mounted = false;
    };
  }, [origin]);

  // Persist unsent draft to secure storage (debounced) when hydrated.
  useEffect(() => {
    if (!draftHydrated) return;
    const timer = setTimeout(() => {
      if (hasUnsentDraft(draft)) {
        void saveSensitiveDraft(origin, {
          draftId: ACTIVE_DRAFT_ID,
          updatedAt: new Date().toISOString(),
          rawText: draft.text,
          locality: draft.areaLandmark,
        }).catch(() => {
          // Do not crash UI if secure storage write fails
        });
      } else {
        void removeSensitiveDraft(origin, ACTIVE_DRAFT_ID).catch(() => {});
      }
    }, 200);
    return () => clearTimeout(timer);
  }, [draft, draftHydrated, origin]);

  // Load encrypted origin-isolated pending E05 submissions (normalizing interrupted IN_FLIGHT -> UNCERTAIN).
  const loadPendingRecords = useCallback(async () => {
    try {
      const items = await loadActionablePendingSubmissions(origin);
      setPendingRecords(items);
    } catch {
      // Keep prior in-memory list if secure storage temporarily fails.
    }
  }, [origin]);

  useEffect(() => {
    void loadPendingRecords();
  }, [loadPendingRecords]);

  // Load genuinely saved citizen tickets (zero synthetic records, never officer tokens).
  const loadSavedTickets = useCallback(async () => {
    const seq = ++ticketsLoadSeq.current;
    if (savedTicketIds.length === 0) {
      setTickets([]);
      setTicketsLoadIssue(null);
      setTicketsLoading(false);
      return;
    }
    if (!connected) {
      setTicketsLoadIssue('failed');
      setTicketsLoading(false);
      return;
    }
    setTicketsLoading(true);
    setTicketsLoadIssue(null);
    try {
      // Sort newest IDs first so fresh tickets never fall off the initial batch; older tokens stay untouched in storage.
      const orderedIds = sortTicketIdsNewestFirst(savedTicketIds);
      const ids = orderedIds.slice(0, ticketFetchLimit);
      const settled = await Promise.allSettled(
        ids.map((id) => client.getCitizenTicket(id))
      );
      if (seq !== ticketsLoadSeq.current) return; // A newer load owns the list.
      const loaded: CitizenTicket[] = [];
      let failedCount = 0;
      for (const r of settled) {
        if (r.status === 'fulfilled') {
          loaded.push(r.value.data);
        } else {
          failedCount += 1;
        }
      }
      if (loaded.length > 0) {
        // Keep the last known copy of any ticket that failed to refresh, so it does not vanish from the list.
        const loadedIds = new Set(loaded.map((t) => t.grievance_id));
        setTickets((prev) =>
          [...loaded, ...prev.filter((t) => ids.includes(t.grievance_id) && !loadedIds.has(t.grievance_id))].sort(
            (a, b) => ids.indexOf(a.grievance_id) - ids.indexOf(b.grievance_id)
          )
        );
        if (failedCount > 0) {
          setTicketsLoadIssue('partial');
        }
      } else if (failedCount > 0) {
        // Preserve any previously retrieved ticket snapshot if refresh temporarily fails.
        setTicketsLoadIssue('failed');
      }
    } catch {
      if (seq === ticketsLoadSeq.current) setTicketsLoadIssue('failed');
    } finally {
      if (seq === ticketsLoadSeq.current) setTicketsLoading(false);
    }
  }, [client, connected, savedTicketIds, ticketFetchLimit]);

  const upsertTicket = useCallback((updated: CitizenTicket) => {
    setTickets((prev) => {
      const idx = prev.findIndex((t) => t.grievance_id === updated.grievance_id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = updated;
        return next;
      }
      return [updated, ...prev];
    });
  }, []);

  const refreshSingleTicket = useCallback(
    async (grievanceId: string): Promise<CitizenTicket | null> => {
      if (!connected) return null;
      setDetailRefreshing(true);
      try {
        const res = await client.getCitizenTicket(grievanceId);
        upsertTicket(res.data);
        if (selectedTicketRef.current?.grievance_id === res.data.grievance_id) {
          setSelectedTicket(res.data);
        }
        return res.data;
      } catch {
        return null;
      } finally {
        setDetailRefreshing(false);
      }
    },
    [client, connected, upsertTicket]
  );

  const openTicketById = useCallback(
    async (grievanceId: string) => {
      setDetailBanner(null);
      const cached = tickets.find((t) => t.grievance_id === grievanceId.trim().toUpperCase());
      if (cached) {
        setSelectedTicket(cached);
        setActiveTab('tickets');
        void refreshSingleTicket(cached.grievance_id);
        return;
      }
      setActiveTab('tickets');
      const fresh = await refreshSingleTicket(grievanceId);
      if (fresh) setSelectedTicket(fresh);
    },
    [refreshSingleTicket, tickets]
  );

  const handleManualLookup = useCallback(
    async (
      grievanceId: string,
      accessToken: string
    ): Promise<{ ok: true; ticket: CitizenTicket } | { ok: false; message: string }> => {
      try {
        const res = await client.getCitizenTicket(grievanceId, accessToken);
        try {
          await saveTicketToken(origin, res.data.grievance_id, accessToken);
        } catch {
          // Even if local save fails, citizen can still inspect the verified ticket.
        }
        upsertTicket(res.data);
        setDetailBanner({ tone: 'success', message: s.lookupSuccessNote });
        onTicketsChanged?.();
        return { ok: true, ticket: res.data };
      } catch (err) {
        if (err instanceof ApiError) {
          if (err.status === 401 || err.status === 403) {
            return { ok: false, message: s.lookupUnauthorizedErr };
          }
          if (err.status === 404) {
            return { ok: false, message: s.lookupNotFoundErr };
          }
          if (err.kind === 'offline') {
            return { ok: false, message: s.offlineMessage };
          }
        }
        return { ok: false, message: s.ticketLoadErrorMsg };
      }
    },
    [
      client,
      origin,
      onTicketsChanged,
      s.lookupNotFoundErr,
      s.lookupSuccessNote,
      s.lookupUnauthorizedErr,
      s.offlineMessage,
      s.ticketLoadErrorMsg,
      upsertTicket,
    ]
  );

  const handleConfirmTicket = useCallback(async () => {
    const current = selectedTicketRef.current;
    if (!current || ticketMutationRef.current || detailMutating) return;
    ticketMutationRef.current = true;
    setDetailMutating(true);
    setDetailBanner(null);
    try {
      const res = await client.confirmCitizenTicket(current.grievance_id);
      setSelectedTicket(res.data);
      upsertTicket(res.data);
      setDetailBanner({ tone: 'success', message: s.detailActionSuccessConfirm });
      onTicketsChanged?.();
      void loadSavedTickets();
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        await refreshSingleTicket(current.grievance_id);
        setDetailBanner({ tone: 'warning', message: s.detailActionConflictErr });
      } else if (err instanceof ApiError && (err.kind === 'timeout' || err.kind === 'network')) {
        await refreshSingleTicket(current.grievance_id);
        setDetailBanner({ tone: 'warning', message: s.detailActionAmbiguousErr });
      } else {
        setDetailBanner({ tone: 'danger', message: s.detailActionFailedErr });
      }
    } finally {
      ticketMutationRef.current = false;
      setDetailMutating(false);
    }
  }, [
    client,
    detailMutating,
    loadSavedTickets,
    onTicketsChanged,
    refreshSingleTicket,
    s.detailActionAmbiguousErr,
    s.detailActionConflictErr,
    s.detailActionFailedErr,
    s.detailActionSuccessConfirm,
    upsertTicket,
  ]);

  const handleDisputeTicket = useCallback(
    async (reason: string): Promise<boolean> => {
      const current = selectedTicketRef.current;
      if (!current || ticketMutationRef.current || detailMutating) return false;
      ticketMutationRef.current = true;
      setDetailMutating(true);
      setDetailBanner(null);
      try {
        const res = await client.disputeCitizenTicket(current.grievance_id, reason);
        setSelectedTicket(res.data);
        upsertTicket(res.data);
        setDetailBanner({ tone: 'success', message: s.detailActionSuccessDispute });
        onTicketsChanged?.();
        void loadSavedTickets();
        return true;
      } catch (err) {
        if (err instanceof ApiError && err.status === 409) {
          await refreshSingleTicket(current.grievance_id);
          setDetailBanner({ tone: 'warning', message: s.detailActionConflictErr });
        } else if (err instanceof ApiError && (err.kind === 'timeout' || err.kind === 'network')) {
          await refreshSingleTicket(current.grievance_id);
          setDetailBanner({ tone: 'warning', message: s.detailActionAmbiguousErr });
        } else {
          setDetailBanner({ tone: 'danger', message: s.detailActionFailedErr });
        }
        return false;
      } finally {
        ticketMutationRef.current = false;
        setDetailMutating(false);
      }
    },
    [
      client,
      detailMutating,
      loadSavedTickets,
      onTicketsChanged,
      refreshSingleTicket,
      s.detailActionAmbiguousErr,
      s.detailActionConflictErr,
      s.detailActionFailedErr,
      s.detailActionSuccessDispute,
      upsertTicket,
    ]
  );

  const handleRemoveLocalTicket = useCallback(async () => {
    const current = selectedTicketRef.current;
    if (!current) return;
    await removeTicketToken(origin, current.grievance_id);
    setTickets((prev) => prev.filter((t) => t.grievance_id !== current.grievance_id));
    setSelectedTicket(null);
    setDetailBanner(null);
    onTicketsChanged?.();
  }, [onTicketsChanged, origin]);

  useEffect(() => {
    void loadSavedTickets();
  }, [loadSavedTickets]);

  // Hide fixed BottomNav while the Android soft keyboard is open so inputs stay unobstructed.
  useEffect(() => {
    const onFocusIn = (e: FocusEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') {
        setKeyboardOpen(true);
      }
    };
    const onFocusOut = () => {
      // Delay briefly so moving focus between inputs does not flash BottomNav.
      setTimeout(() => {
        const tag = document.activeElement?.tagName;
        if (tag !== 'INPUT' && tag !== 'TEXTAREA') {
          setKeyboardOpen(false);
        }
      }, 120);
    };
    const vv = window.visualViewport;
    const onResize = () => {
      if (!vv) return;
      const shrunk = window.innerHeight - vv.height > 140;
      if (!shrunk) {
        const tag = document.activeElement?.tagName;
        if (tag !== 'INPUT' && tag !== 'TEXTAREA') {
          setKeyboardOpen(false);
        }
      } else {
        setKeyboardOpen(true);
      }
    };
    document.addEventListener('focusin', onFocusIn);
    document.addEventListener('focusout', onFocusOut);
    vv?.addEventListener('resize', onResize);
    return () => {
      document.removeEventListener('focusin', onFocusIn);
      document.removeEventListener('focusout', onFocusOut);
      vv?.removeEventListener('resize', onResize);
    };
  }, []);

  const openPendingSubmissions = useCallback(() => {
    setPendingBanner(null);
    setMoreView('pending');
    setActiveTab('more');
    void loadPendingRecords();
  }, [loadPendingRecords]);

  const handleRetryPending = useCallback(
    async (record: PendingSubmissionRecord, action: PendingAction) => {
      if (pendingActionRef.current) return;
      pendingActionRef.current = true;
      setPendingBusyKey(record.idempotencyKey);
      setPendingBanner(null);
      try {
        const res = await retryPendingSubmission(client, record, action);
        await loadPendingRecords();
        if (res.outcome === 'CREATED') {
          onTicketsChanged?.();
          void loadSavedTickets();
          setPendingBanner({
            tone: res.storageSaved ? 'success' : 'warning',
            message: res.storageSaved ? s.pendingSuccessCreated : s.pendingErrStorageFailed,
          });
        } else if (res.outcome === 'REPLAYED_ACCESS_VALID') {
          upsertTicket(res.ticket);
          onTicketsChanged?.();
          setPendingBanner({ tone: 'success', message: s.pendingSuccessExisting });
        } else if (res.outcome === 'REPLAYED_NEEDS_RECOVERY') {
          setPendingBanner({ tone: 'info', message: s.pendingDescRecovery });
        } else if (res.outcome === 'CONFLICT') {
          setPendingBanner({ tone: 'danger', message: s.pendingDescConflict });
        } else if (res.outcome === 'READY') {
          setPendingBanner({ tone: 'success', message: s.pendingRecheckReady });
        } else if (res.outcome === 'FAILED' && res.errorKind === 'storage') {
          setPendingBanner({ tone: 'warning', message: s.pendingRecheckDesc });
        } else if (res.outcome === 'E05_DISABLED') {
          setPendingBanner({ tone: 'warning', message: s.pendingErrE05Disabled });
        } else if (res.outcome === 'E05_UNVERIFIED') {
          setPendingBanner({ tone: 'warning', message: s.pendingErrUnverified });
        } else if (res.outcome === 'E05_ORIGIN_UNPROTECTED') {
          setPendingBanner({ tone: 'warning', message: s.pendingErrOriginUnprotected });
        } else if (res.outcome === 'FAILED') {
          setPendingBanner({
            tone: 'warning',
            message:
              res.errorKind === 'offline'
                ? s.pendingErrOffline
                : res.errorKind === 'e05_disabled'
                  ? s.pendingErrE05Disabled
                  : res.errorKind === 'rate_limit'
                    ? s.pendingErrRateLimit
                    : res.errorKind === 'validation'
                      ? s.pendingErrValidation
                      : s.pendingDescUncertain,
          });
        }
      } finally {
        pendingActionRef.current = false;
        setPendingBusyKey(null);
      }
    },
    [
      client,
      loadPendingRecords,
      loadSavedTickets,
      onTicketsChanged,
      s.pendingRecheckReady,
      s.pendingRecheckDesc,
      s.pendingDescConflict,
      s.pendingDescRecovery,
      s.pendingDescUncertain,
      s.pendingErrE05Disabled,
      s.pendingErrUnverified,
      s.pendingErrOriginUnprotected,
      s.pendingErrOffline,
      s.pendingErrRateLimit,
      s.pendingErrStorageFailed,
      s.pendingErrValidation,
      s.pendingSuccessCreated,
      s.pendingSuccessExisting,
      upsertTicket,
    ]
  );

  const handleRecoverPending = useCallback(
    async (record: PendingSubmissionRecord) => {
      if (pendingActionRef.current) return;
      pendingActionRef.current = true;
      setPendingBusyKey(record.idempotencyKey);
      setPendingBanner(null);
      try {
        const res = await recoverPendingTicketAccess(client, record);
        await loadPendingRecords();
        if (res.outcome === 'EXISTING_TOKEN_VALID' || res.outcome === 'RECOVERED') {
          upsertTicket(res.ticket);
          onTicketsChanged?.();
          void loadSavedTickets();
          setDetailBanner({
            tone: 'success',
            message:
              res.outcome === 'RECOVERED'
                ? s.pendingSuccessRecovered
                : s.pendingSuccessExisting,
          });
          setSelectedTicket(res.ticket);
          setMoreView('root');
          setActiveTab('tickets');
        } else if (res.outcome === 'FAILED') {
          const msg =
            res.errorKind === 'invalid_nonce'
              ? s.pendingErrInvalidNonce
              : res.errorKind === 'e05_disabled'
                ? s.pendingErrE05Disabled
                : res.errorKind === 'service_unavailable'
                  ? s.pendingErrUnavailable
                  : res.errorKind === 'storage_failed'
                    ? s.pendingErrStorageFailed
                    : res.errorKind === 'offline'
                      ? s.pendingErrOffline
                      : res.errorKind === 'verify_failed' || res.errorKind === 'verify_rejected'
                        ? s.pendingErrVerifyFailed
                        : s.pendingErrInterrupted;
          setPendingBanner({ tone: 'warning', message: msg });
        }
      } finally {
        pendingActionRef.current = false;
        setPendingBusyKey(null);
      }
    },
    [
      client,
      loadPendingRecords,
      loadSavedTickets,
      onTicketsChanged,
      s.pendingErrE05Disabled,
      s.pendingErrInterrupted,
      s.pendingErrInvalidNonce,
      s.pendingErrOffline,
      s.pendingErrStorageFailed,
      s.pendingErrUnavailable,
      s.pendingErrVerifyFailed,
      s.pendingSuccessExisting,
      s.pendingSuccessRecovered,
      upsertTicket,
    ]
  );

  const handleDiscardPending = useCallback(
    async (record: PendingSubmissionRecord) => {
      if (pendingActionRef.current) return;
      await removePendingSubmission(origin, record.idempotencyKey).catch(() => {});
      await loadPendingRecords();
    },
    [loadPendingRecords, origin]
  );

  // Register Back button behavior for non-home tabs without silently discarding unsent drafts.
  useEffect(() => {
    if (activeTab === 'home' || discardDialogOpen) return;
    return registerOverlay(
      `citizen-tab-${activeTab}-${composeStep}-${moreView}-${selectedTicket ? 'detail' : 'list'}`,
      () => {
        if (tabRef.current === 'more' && moreViewRef.current === 'pending') {
          if (pendingActionRef.current) return;
          setMoreView('root');
          return;
        }
        if (tabRef.current === 'tickets' && selectedTicketRef.current) {
          if (ticketMutationRef.current) return;
          setSelectedTicket(null);
          setDetailBanner(null);
          return;
        }
        if (tabRef.current === 'compose') {
          if (composeStepRef.current === 'result') {
            setComposeStep('edit');
            setSubmissionResult(null);
            setActiveTab('home');
            return;
          }
          if (composeStepRef.current === 'review') {
            if (submitInFlightRef.current) return;
            setComposeStep('edit');
            return;
          }
          if (hasUnsentDraft(draftRef.current) || stagedMediaRef.current.length > 0) {
            setDiscardDialogOpen(true);
            return;
          }
        }
        setActiveTab('home');
      }
    );
  }, [activeTab, composeStep, discardDialogOpen, moreView, selectedTicket]);

  const handleSelectInterfaceLang = async (next: InterfaceLanguage) => {
    setInterfaceLang(next);
    setLangSheetOpen(false);
    await saveInterfaceLanguage(next);
  };

  const handleOpenCompose = (mode: 'voice' | 'text') => {
    if (composeStep === 'result') {
      setSubmissionResult(null);
      setComposeStep('edit');
    }
    setDraft((prev) => ({ ...prev, inputMode: mode }));
    setActiveTab('compose');
  };

  const handleComposeBack = () => {
    if (composeStep === 'result') {
      setSubmissionResult(null);
      setComposeStep('edit');
      setActiveTab('home');
      return;
    }
    if (composeStep === 'review') {
      if (submitting) return;
      setComposeStep('edit');
      return;
    }
    if (hasUnsentDraft(draft) || stagedMedia.length > 0) {
      setDiscardDialogOpen(true);
      return;
    }
    setActiveTab('home');
  };

  const clearDraftState = (keepMedia = false) => {
    intakeSeqRef.current += 1;
    if (!keepMedia) stagedMedia.forEach(releaseAttachment);
    setStagedMedia([]);
    setDraft((prev) => ({
      ...INITIAL_CITIZEN_DRAFT,
      inputMode: prev.inputMode,
    }));
    void removeSensitiveDraft(origin, ACTIVE_DRAFT_ID).catch(() => {});
    void cleanupOrphanRecordings();
    setTouchedText(false);
    setTranscriptAppliedNotice(false);
    setIntakeSnapshot(null);
    setIntakeWarning(null);
    setReviewEdits({ normalizedText: '', taluka: '', locality: '' });
    setSubmitError(null);
    setPendingAttempt(null);
  };

  const handleDiscardDraft = () => {
    clearDraftState();
    setComposeStep('edit');
    setDiscardDialogOpen(false);
    setActiveTab('home');
  };

  const openReviewWithSnapshot = (
    snap: IntakeSnapshot,
    warning: string | null,
    localityOverride?: string
  ) => {
    const mergedLoc = mergeInitialReviewLocation({
      userTaluka: '',
      userLocality: localityOverride ?? draft.areaLandmark,
      aiTaluka: snap.originalTaluka,
      aiLocality: snap.originalLocality,
    });
    setIntakeSnapshot(snap);
    setIntakeWarning(warning);
    setReviewEdits({
      normalizedText: snap.originalNormalizedEnglish,
      taluka: mergedLoc.taluka,
      locality: mergedLoc.locality,
    });
    setSubmitError(null);
    setComposeStep('review');
  };

  const handleProceedFromVoiceToReview = async (
    text: string,
    locality?: string,
    intake?: IntakeResponse | null
  ) => {
    const effectiveLocality = draft.areaLandmark.trim() ? draft.areaLandmark : (locality ?? '');
    setDraft((prev) => ({
      ...prev,
      text,
      areaLandmark: effectiveLocality,
    }));
    setTouchedText(false);
    setTranscriptAppliedNotice(false);

    if (intake) {
      const snap = snapshotFromIntake(text, intake);
      openReviewWithSnapshot(snap, null, effectiveLocality);
      return;
    }

    // Transcript was edited: invalidate stale snapshot and re-run intake (or honest fallback).
    setIntakeSnapshot(null);
    if (!connected) {
      const fallback = createDirectFallbackSnapshot(
        text,
        'unknown',
        effectiveLocality
      );
      openReviewWithSnapshot(fallback, s.intakeFallbackNote, effectiveLocality);
      return;
    }

    const seq = ++intakeSeqRef.current;
    setPreparingReview(true);
    setDraft((prev) => ({ ...prev, inputMode: 'text' }));
    try {
      const res = await client.parseIntakeText(text.trim(), { useIntake: true });
      if (seq !== intakeSeqRef.current) return;
      openReviewWithSnapshot(snapshotFromIntake(text, res.data), null, effectiveLocality);
    } catch {
      if (seq !== intakeSeqRef.current) return;
      const fallback = createDirectFallbackSnapshot(
        text,
        'unknown',
        effectiveLocality
      );
      openReviewWithSnapshot(fallback, s.intakeFallbackNote, effectiveLocality);
    } finally {
      if (seq === intakeSeqRef.current) {
        setPreparingReview(false);
      }
    }
  };

  const handleContinueDraft = async () => {
    setTouchedText(true);
    if (!isComposeValid || preparingReview) return;

    // Avoid redundant AI intake call when a fresh snapshot already matches current text.
    if (isSnapshotFresh(intakeSnapshot, draft.text) && intakeSnapshot) {
      openReviewWithSnapshot(intakeSnapshot, intakeSnapshot.isDirectFallback ? s.intakeFallbackNote : null);
      return;
    }

    if (!connected) {
      const fallback = createDirectFallbackSnapshot(
        draft.text,
        'unknown',
        draft.areaLandmark
      );
      openReviewWithSnapshot(fallback, s.intakeFallbackNote);
      return;
    }

    const seq = ++intakeSeqRef.current;
    setPreparingReview(true);
    try {
      const res = await client.parseIntakeText(draft.text.trim(), { useIntake: true });
      if (seq !== intakeSeqRef.current) return;
      const snap = snapshotFromIntake(draft.text, res.data);
      openReviewWithSnapshot(snap, null);
    } catch {
      if (seq !== intakeSeqRef.current) return;
      // Do not fabricate normalization or fake summary; proceed honestly with citizen's original text.
      const fallback = createDirectFallbackSnapshot(
        draft.text,
        'unknown',
        draft.areaLandmark
      );
      openReviewWithSnapshot(fallback, s.intakeFallbackNote);
    } finally {
      if (seq === intakeSeqRef.current) {
        setPreparingReview(false);
      }
    }
  };

  const mapSubmitError = (
    err: unknown,
    canRetrySafely: boolean
  ): { message: string; isAmbiguous: boolean; canSafeRetry: boolean } => {
    const e05Enabled = Boolean(client.getExtensionFlags().E05);
    if (err instanceof ApiError) {
      if (err.kind === 'offline') {
        return { message: s.reviewSubmitOfflineErr, isAmbiguous: false, canSafeRetry: false };
      }
      if (err.kind === 'timeout' || err.kind === 'network') {
        return {
          message: canRetrySafely ? s.reviewSubmitTimeoutErr : s.pendingErrOriginUnprotected,
          isAmbiguous: true,
          canSafeRetry: e05Enabled && canRetrySafely,
        };
      }
      if (err.status === 400) {
        return { message: s.reviewSubmitValidationErr, isAmbiguous: false, canSafeRetry: false };
      }
      if (err.status === 409) {
        return { message: s.reviewSubmitConflictErr, isAmbiguous: false, canSafeRetry: false };
      }
      if (err.status === 429) {
        return { message: s.reviewSubmitRateLimitErr, isAmbiguous: false, canSafeRetry: false };
      }
      return {
        message: s.reviewSubmitServerErr,
        isAmbiguous: (err.status ?? 0) >= 500,
        canSafeRetry: e05Enabled && canRetrySafely && (err.status ?? 0) >= 500,
      };
    }
    return {
      message: s.reviewSubmitServerErr,
      isAmbiguous: true,
      canSafeRetry: e05Enabled && canRetrySafely,
    };
  };

  const handleSubmitComplaint = async (retrySameKey = false) => {
    if (!intakeSnapshot || submitInFlightRef.current || submitting) return;
    if (submitError?.isAmbiguous && !retrySameKey) return;
    if (retrySameKey && (!connected || !pendingAttempt || !submitError?.canSafeRetry)) return;
    const isE05 = Boolean(client.getExtensionFlags().E05);
    const payload =
      retrySameKey && pendingAttempt
        ? pendingAttempt.payload
        : buildDraftSubmitPayload(intakeSnapshot, reviewEdits);
    const idempotencyKey =
      retrySameKey && pendingAttempt
        ? pendingAttempt.idempotencyKey
        : `idem-${typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`}`;
    const recoveryNonce =
      retrySameKey && pendingAttempt
        ? pendingAttempt.recoveryNonce
        : `nonce-${typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`}`;

    if (!connected) {
      if (isE05) {
        submitInFlightRef.current = true;
        setSubmitting(true);
        try {
          await queueOfflinePendingSubmission(origin, payload, {
            idempotencyKey,
            recoveryNonce,
          });
          clearDraftState();
          setComposeStep('edit');
          await loadPendingRecords();
          setPendingBanner({
            tone: 'info',
            message: `${s.pendingQueuedNoticeTitle}: ${s.pendingQueuedNoticeDesc}`,
          });
          setMoreView('pending');
          setActiveTab('more');
        } catch {
          setSubmitError({
            message: s.reviewSubmitOfflineErr,
            isAmbiguous: false,
            canSafeRetry: false,
          });
        } finally {
          submitInFlightRef.current = false;
          setSubmitting(false);
        }
        return;
      }
      setSubmitError({
        message: s.reviewSubmitOfflineErr,
        isAmbiguous: false,
        canSafeRetry: false,
      });
      return;
    }

    submitInFlightRef.current = true;
    setSubmitting(true);
    setSubmitError(null);
    let attemptProtected = retrySameKey && Boolean(pendingAttempt?.originalAttemptProtected);

    try {
      // Never blindly retry an ambiguous complaint if original attempt protection was not verified.
      if (retrySameKey && isE05 && !pendingAttempt?.originalAttemptProtected) {
        setSubmitError({
          message: s.pendingErrOriginUnprotected,
          isAmbiguous: true,
          canSafeRetry: false,
        });
        return;
      }

      // Probe live backend E05 capability BEFORE the first send and before any retry so
      // OFF->ON transitions never trick the client into duplicating an unprotected attempt.
      if (isE05) {
        const cap = await probeBackendE05Support(client);
        if (retrySameKey) {
          if (cap === 'disabled') {
            setSubmitError({
              message: s.pendingErrE05Disabled,
              isAmbiguous: true,
              canSafeRetry: false,
            });
            return;
          }
          if (cap === 'unknown') {
            setSubmitError({
              message: s.pendingErrUnverified,
              isAmbiguous: true,
              canSafeRetry: false,
            });
            return;
          }
        } else {
          if (cap === 'unknown') {
            // Nothing has been sent yet. Sending now would be unprotected, so a lost reply could never be retried.
            setSubmitError({
              message: s.reviewSubmitUnreachableErr,
              isAmbiguous: false,
              canSafeRetry: false,
            });
            return;
          }
          attemptProtected = cap === 'supported';
        }
        setPendingAttempt({
          idempotencyKey,
          recoveryNonce,
          payload,
          originalAttemptProtected: attemptProtected,
        });
      }

      const submitOpts: Parameters<AxiomApiClient['submitGrievanceSafe']>[1] = {
        e05Enabled: isE05,
        timeoutMs: 25000,
      };
      if (isE05) {
        submitOpts.idempotencyKey = idempotencyKey;
        submitOpts.recoveryNonce = recoveryNonce;
        submitOpts.originalAttemptProtected = attemptProtected;
        if (retrySameKey) submitOpts.retry = true;
      }
      const res = await client.submitGrievanceSafe(payload, submitOpts);

      let needsRecovery = false;
      if (res.outcome === 'REPLAYED') {
        const access = await verifyExistingTicketAccess(client, res.data.grievance_id);
        if (access.state === 'valid') {
          await removePendingSubmission(origin, res.idempotencyKey).catch(() => {});
          upsertTicket(access.ticket);
        } else {
          needsRecovery = true;
        }
      } else if (res.storageSaved && isE05) {
        await removePendingSubmission(origin, res.idempotencyKey).catch(() => {});
      } else if (!res.storageSaved && isE05) {
        needsRecovery = true;
      }

      // Send attachments only when this phone holds a working token for the ticket.
      const canSendMedia = !needsRecovery && (res.outcome === 'REPLAYED' || res.storageSaved);
      if (canSendMedia && stagedMedia.length > 0) {
        mediaUploads.enqueue(res.data.grievance_id, stagedMedia);
      }
      clearDraftState(canSendMedia);
      setSubmissionResult({
        outcome: res.outcome,
        response: res.data,
        storageSaved: res.storageSaved,
        needsRecovery,
        mediaNotSent: stagedMedia.length > 0 && !canSendMedia,
      });
      setComposeStep('result');
      onTicketsChanged?.();
      void loadSavedTickets();
      void loadPendingRecords();
    } catch (err) {
      setSubmitError(mapSubmitError(err, isE05 && attemptProtected));
      if (isE05) void loadPendingRecords();
    } finally {
      submitInFlightRef.current = false;
      setSubmitting(false);
    }
  };

  const mediaPicker = (
    <MediaPicker
      items={stagedMedia}
      strings={s}
      disabled={submitting || preparingReview || Boolean(submitError?.isAmbiguous)}
      onAdd={(item) => setStagedMedia((prev) => [...prev, item])}
      onRemove={(item) => setStagedMedia((prev) => prev.filter((x) => x.id !== item.id))}
    />
  );
  const uploadsFor = (grievanceId: string) =>
    mediaUploads.entries.filter((e) => e.grievanceId === grievanceId);

  const navItems: BottomNavItem[] = [
    { id: 'home', label: s.navHome, icon: <HomeIcon className="w-5 h-5" /> },
    {
      id: 'compose',
      label: s.navNewComplaint,
      icon: <PlusCircleIcon className="w-5 h-5" />,
      prominent: true,
    },
    {
      id: 'tickets',
      label: s.navMyTickets,
      icon: <TicketIcon className="w-5 h-5" />,
      ...(savedTicketIds.length > 0 ? { badgeCount: savedTicketIds.length } : {}),
    },
    { id: 'more', label: s.navMore, icon: <MenuIcon className="w-5 h-5" /> },
  ];

  const langChipLabel =
    interfaceLang === 'mr' ? 'मराठी' : interfaceLang === 'hi' ? 'हिन्दी' : 'EN';

  const textError =
    touchedText && validation === 'empty'
      ? s.descriptionEmptyError
      : validation === 'too_long'
        ? s.descriptionTooLongError
        : undefined;

  return (
    <div className="h-dvh overflow-hidden flex flex-col ax-backdrop text-[#0f1f30]">
      {activeTab === 'home' && (
        <AppHeader
          title={s.appName}
          showLogo
          rightSlot={
            <button
              type="button"
              onClick={() => setLangSheetOpen(true)}
              aria-label={s.langSheetTitle}
              className="ax-focus min-h-[40px] px-3 rounded-full bg-white/12 hover:bg-white/20 text-white text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <GlobeIcon className="w-4 h-4" />
              {langChipLabel}
            </button>
          }
        />
      )}

      {activeTab === 'compose' && (
        <AppHeader
          title={
            composeStep === 'review'
              ? s.reviewTitle
              : composeStep === 'result'
                ? submissionResult?.outcome === 'REPLAYED'
                  ? s.resultReplayedTitle
                  : s.resultTitle
                : s.composeTitle
          }
          backLabel={s.backLabel}
          onBack={handleComposeBack}
        />
      )}

      {activeTab === 'tickets' && (
        <AppHeader
          title={selectedTicket ? s.detailTitle : s.ticketsTitle}
          backLabel={s.backLabel}
          onBack={() => {
            if (selectedTicket) {
              if (!detailMutating) {
                setSelectedTicket(null);
                setDetailBanner(null);
              }
              return;
            }
            setActiveTab('home');
          }}
        />
      )}

      {activeTab === 'more' && (
        <AppHeader
          title={moreView === 'pending' ? s.pendingTitle : s.moreTitle}
          backLabel={s.backLabel}
          onBack={() => {
            if (moreView === 'pending') {
              if (!pendingBusyKey) setMoreView('root');
              return;
            }
            setActiveTab('home');
          }}
        />
      )}

      <main
        ref={mainRef}
        className={`flex-1 min-h-0 overflow-y-auto max-w-2xl w-full mx-auto px-4 pt-5 space-y-5 ${
          keyboardOpen ? 'pb-8' : 'pb-6'
        }`}
      >
        {!connected && (
          <NotificationBanner
            tone="warning"
            title={s.offlineTitle}
            message={
              storageMode === 'android-keystore'
                ? s.offlineMessage
                : s.offlineMessageMemory
            }
          />
        )}

        {/* HOME */}
        {activeTab === 'home' && (
          <>
            <section className="space-y-2">
              <h2 className="text-[28px] font-extrabold tracking-[-0.02em] leading-[1.2] text-[#0f1f30]">
                {s.heroTitleStart}{' '}
                <span className="text-[#1f6b56]">{s.heroTitleHighlight}</span>
              </h2>
              <p className="text-[15px] text-[#526579] leading-[1.5]">
                {s.heroSubtitle}
              </p>
            </section>

            <section className="space-y-3">
              <Button
                variant="primary"
                size="lg"
                fullWidth
                leftIcon={<MicIcon className="w-5 h-5" />}
                onClick={() => handleOpenCompose('voice')}
              >
                {s.speakCta}
              </Button>
              <Button
                variant="outline"
                size="lg"
                fullWidth
                leftIcon={<KeyboardIcon className="w-5 h-5" />}
                onClick={() => handleOpenCompose('text')}
              >
                {s.typeCta}
              </Button>
              {callAvailable && (
                <button
                  type="button"
                  onClick={() => setCallOpen(true)}
                  className="ax-focus ax-press ax-glass w-full rounded-[14px] border border-[#dce5ee] px-4 py-3 flex items-center gap-3 text-left cursor-pointer"
                >
                  <span className="w-10 h-10 rounded-full bg-[#1f6b56] text-white flex items-center justify-center shrink-0">
                    <PhoneIcon className="w-5 h-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[15px] font-semibold leading-[1.35]">{s.callCta}</span>
                    <span className="block text-[13px] text-[#526579] leading-[1.4]">{s.callCtaDesc}</span>
                  </span>
                  <ChevronRightIcon className="w-5 h-5 text-[#526579] shrink-0" />
                </button>
              )}
            </section>

            {pendingRecords.length > 0 && (
              <NotificationBanner
                tone="warning"
                title={`${s.pendingBannerTitle} (${pendingRecords.length})`}
                message={s.pendingBannerDesc}
                action={
                  <Button variant="outline" onClick={openPendingSubmissions}>
                    {s.pendingBannerOpenBtn}
                  </Button>
                }
              />
            )}

            <button
              type="button"
              onClick={() => setActiveTab('tickets')}
              className="ax-focus ax-press w-full ax-glass rounded-[14px] border border-[#dce5ee] px-4 py-3.5 flex items-center justify-between gap-3 cursor-pointer"
            >
              <span className="inline-flex items-center gap-3 min-w-0">
                <span className="w-10 h-10 rounded-full bg-[#e6f4ee] text-[#1f6b56] flex items-center justify-center shrink-0">
                  <TicketIcon className="w-5 h-5" />
                </span>
                <span className="text-left min-w-0">
                  <span className="block text-[15px] font-semibold text-[#0f1f30] leading-[1.35]">
                    {s.trackTitle}
                  </span>
                  <span className="block text-[13px] text-[#526579] leading-[1.4]">
                    {s.trackSubtitle}
                  </span>
                </span>
              </span>
              <ChevronRightIcon className="w-5 h-5 text-[#526579] shrink-0" />
            </button>

            <section className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-[15px] font-bold text-[#0f1f30]">{s.recentActivity}</h3>
                {savedTicketIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('tickets')}
                    className="ax-focus text-[13.5px] font-semibold text-[#1f6b56] min-h-[36px] px-1 cursor-pointer"
                  >
                    {s.viewAll}
                  </button>
                )}
              </div>

              {ticketsLoading && tickets.length === 0 ? (
                <LoadingSkeleton variant="card" count={1} label={s.loadingTickets} />
              ) : (
                <div className="space-y-2.5">
                  {(ticketsError || ticketsPartialWarning) && (
                    <NotificationBanner
                      tone="warning"
                      message={ticketsPartialWarning ?? ticketsError ?? s.ticketLoadErrorMsg}
                      action={
                        <Button
                          variant="outline"
                          onClick={() => void loadSavedTickets()}
                        >
                          {s.retryBtn}
                        </Button>
                      }
                    />
                  )}
                  {tickets.length === 0 ? (
                    !ticketsError && (
                      <EmptyState
                        icon={<TicketIcon className="w-6 h-6" />}
                        title={s.emptyTicketsTitle}
                        description={s.emptyTicketsDesc}
                        actionLabel={s.emptyTicketsAction}
                        onAction={() => handleOpenCompose('text')}
                      />
                    )
                  ) : (
                    tickets.slice(0, 2).map((t) => {
                      const actions = getCitizenAllowedActions(t);
                      return (
                        <CitizenComplaintCard
                          key={t.grievance_id}
                          grievanceId={t.grievance_id}
                          summary={t.masked_text || t.raw_text || t.grievance_id}
                          status={toLifecycleStatus(t.status)}
                          statusLabel={localizeLifecycleStatus(t.status, s)}
                          categoryLabel={actions.isManualReview ? null : t.category}
                          departmentLabel={actions.isManualReview ? null : t.department_name}
                          manualReviewLabel={s.manualReviewLabel}
                          expectedResolutionPrefix={s.expectedResolutionPrefix}
                          {...(t.due_date
                            ? { expectedResolutionDate: formatHumanDate(t.due_date, interfaceLang) }
                            : {})}
                          {...(actions.isManualReview
                            ? { derivedState: 'triage-hold' as const, derivedLabel: s.badgeManualReview }
                            : {})}
                          onPress={() => {
                            setSelectedTicket(t);
                            setDetailBanner(null);
                            setActiveTab('tickets');
                          }}
                        />
                      );
                    })
                  )}
                </div>
              )}
            </section>

            <p className="text-[12.5px] text-[#526579] leading-[1.45] flex items-start gap-2 pt-1">
              <ShieldIcon className="w-4 h-4 text-[#1f6b56] shrink-0 mt-0.5" />
              <span>{s.privacyLine}</span>
            </p>
          </>
        )}

        {/* COMPOSE (edit -> review -> result) */}
        {activeTab === 'compose' && composeStep === 'result' && submissionResult && (
          <SubmissionResultScreen
            outcome={submissionResult.outcome}
            response={submissionResult.response}
            storageSaved={submissionResult.storageSaved}
            needsRecovery={Boolean(submissionResult.needsRecovery)}
            interfaceLang={interfaceLang}
            strings={s}
            mediaSlot={
              submissionResult.mediaNotSent ? (
                <NotificationBanner tone="warning" message={s.mediaAddLaterNote} />
              ) : (
                <MediaUploadStatus
                  entries={uploadsFor(submissionResult.response.grievance_id)}
                  strings={s}
                  connected={connected}
                  onRetry={mediaUploads.retry}
                />
              )
            }
            onViewTicket={() => {
              const gid = submissionResult.response.grievance_id;
              setSubmissionResult(null);
              setComposeStep('edit');
              onTicketsChanged?.();
              void loadSavedTickets();
              void openTicketById(gid);
            }}
            onRecoverAccess={() => {
              setSubmissionResult(null);
              setComposeStep('edit');
              onTicketsChanged?.();
              void loadSavedTickets();
              openPendingSubmissions();
            }}
            onReturnHome={() => {
              setSubmissionResult(null);
              setComposeStep('edit');
              onTicketsChanged?.();
              void loadSavedTickets();
              setActiveTab('home');
            }}
          />
        )}

        {activeTab === 'compose' && composeStep === 'review' && intakeSnapshot && (
          <DraftReviewScreen
            snapshot={intakeSnapshot}
            edits={reviewEdits}
            strings={s}
            connected={connected}
            e05Enabled={e05Enabled}
            submitting={submitting}
            submitError={submitError}
            intakeWarning={intakeWarning}
            mediaSlot={
              <>
                {mediaPicker}
                {!connected && stagedMedia.length > 0 && (
                  <NotificationBanner tone="warning" message={s.mediaOfflineNote} />
                )}
              </>
            }
            onChangeEdits={(next) => {
              setReviewEdits(next);
              if (submitError && !submitError.isAmbiguous) setSubmitError(null);
            }}
            onBackToEdit={() => {
              if (!submitting) setComposeStep('edit');
            }}
            onSubmit={(retrySameKey) => void handleSubmitComplaint(Boolean(retrySameKey))}
          />
        )}

        {activeTab === 'compose' && composeStep === 'edit' && (
          <div className="space-y-5">
            <p className="text-[13.5px] text-[#526579] leading-[1.5]">{s.anyLanguageHint}</p>

            <div
              role="tablist"
              aria-label={s.composeTitle}
              className="grid grid-cols-2 p-1 rounded-[12px] bg-[#dde6ef]"
            >
              <button
                type="button"
                role="tab"
                aria-selected={draft.inputMode === 'voice'}
                onClick={() =>
                  setDraft((prev) => ({ ...prev, inputMode: 'voice' }))
                }
                className={[
                  'ax-focus min-h-[44px] rounded-[9px] text-[14.5px] font-semibold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors',
                  draft.inputMode === 'voice'
                    ? 'bg-white/90 text-[#0f1f30] shadow-xs'
                    : 'text-[#526579]',
                ].join(' ')}
              >
                <MicIcon className="w-4 h-4" />
                {s.tabVoice}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={draft.inputMode === 'text'}
                onClick={() =>
                  setDraft((prev) => ({ ...prev, inputMode: 'text' }))
                }
                className={[
                  'ax-focus min-h-[44px] rounded-[9px] text-[14.5px] font-semibold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors',
                  draft.inputMode === 'text'
                    ? 'bg-white/90 text-[#0f1f30] shadow-xs'
                    : 'text-[#526579]',
                ].join(' ')}
              >
                <KeyboardIcon className="w-4 h-4" />
                {s.tabText}
              </button>
            </div>

            {draft.inputMode === 'voice' ? (
              <>
              <VoiceIntakePanel
                client={client}
                connected={connected}
                strings={s}
                existingTypedText={draft.text}
                onSwitchToText={() =>
                  setDraft((prev) => ({ ...prev, inputMode: 'text' }))
                }
                onApplyTranscript={(text, locality, intake: IntakeResponse | null | undefined) => {
                  setDraft((prev) => ({
                    ...prev,
                    text,
                    areaLandmark: prev.areaLandmark.trim() ? prev.areaLandmark : (locality ?? ''),
                    inputMode: 'text',
                  }));
                  // Preserve unedited voice intake snapshot to avoid redundant AI call; invalidate if edited.
                  setIntakeSnapshot(intake ? snapshotFromIntake(text, intake) : null);
                  setTouchedText(false);
                  setTranscriptAppliedNotice(true);
                }}
                onProceedToReview={(text, locality, intake) => {
                  void handleProceedFromVoiceToReview(text, locality, intake);
                }}
              />
              {mediaPicker}
              </>
            ) : (
              <section className="space-y-4">
                {transcriptAppliedNotice && (
                  <NotificationBanner
                    tone="success"
                    message={s.voiceDraftAppliedNote}
                    onDismiss={() => setTranscriptAppliedNotice(false)}
                  />
                )}
                <TextArea
                  label={s.descriptionLabel}
                  value={draft.text}
                  onChange={(e) => {
                    const nextText = e.target.value;
                    setDraft((prev) => ({ ...prev, text: nextText }));
                    // Invalidate stale snapshot if citizen edits source text.
                    if (intakeSnapshot && !isSnapshotFresh(intakeSnapshot, nextText)) {
                      setIntakeSnapshot(null);
                    }
                  }}
                  onBlur={() => setTouchedText(true)}
                  rows={6}
                  maxLength={MAX_COMPLAINT_CHARS}
                  showCount
                  placeholder={s.descriptionPlaceholder}
                  {...(textError ? { error: textError } : {})}
                />

                <Input
                  label={s.areaLabel}
                  value={draft.areaLandmark}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, areaLandmark: e.target.value }))
                  }
                  placeholder={s.areaPlaceholder}
                  maxLength={80}
                />

                {mediaPicker}

                {hasUnsentDraft(draft) && (
                  <p className="text-[12.5px] text-[#526579] leading-[1.45]">
                    {storageMode === 'android-keystore'
                      ? s.draftSavedSecurely
                      : s.draftMemoryOnlyNote}
                  </p>
                )}

                <div className="space-y-2 pt-1 pb-2">
                  <Button
                    variant="primary"
                    size="lg"
                    fullWidth
                    loading={preparingReview}
                    disabled={!isComposeValid || preparingReview}
                    onClick={() => void handleContinueDraft()}
                  >
                    {preparingReview ? s.preparingReviewLabel : s.continueBtn}
                  </Button>
                  {hasUnsentDraft(draft) && (
                    <Button
                      variant="ghost"
                      fullWidth
                      disabled={preparingReview}
                      onClick={() => setDiscardDialogOpen(true)}
                    >
                      {s.clearDraftBtn}
                    </Button>
                  )}
                </div>
              </section>
            )}
          </div>
        )}

        {/* MY TICKETS & TICKET DETAIL (genuine saved tickets + authenticated manual lookup) */}
        {activeTab === 'tickets' && selectedTicket && (
          <TicketDetailScreen
            ticket={selectedTicket}
            client={client}
            e01Enabled={e01Enabled}
            interfaceLang={interfaceLang}
            strings={s}
            connected={connected}
            refreshing={detailRefreshing}
            mutating={detailMutating}
            feedbackBanner={detailBanner}
            mediaSlot={
              <TicketMediaPanel
                key={selectedTicket.grievance_id}
                client={client}
                grievanceId={selectedTicket.grievance_id}
                uploads={uploadsFor(selectedTicket.grievance_id)}
                connected={connected}
                strings={s}
                onSend={(items) => mediaUploads.enqueue(selectedTicket.grievance_id, items)}
                onRetry={mediaUploads.retry}
              />
            }
            onRefresh={() => void refreshSingleTicket(selectedTicket.grievance_id)}
            onSupplementSaved={() => {
              void refreshSingleTicket(selectedTicket.grievance_id);
            }}
            onConfirmResolution={handleConfirmTicket}
            onDisputeResolution={handleDisputeTicket}
            onRemoveLocal={() => void handleRemoveLocalTicket()}
          />
        )}

        {activeTab === 'tickets' && !selectedTicket && (
          <MyTicketsScreen
            tickets={tickets}
            loading={ticketsLoading}
            error={ticketsError}
            partialWarning={ticketsPartialWarning}
            connected={connected}
            interfaceLang={interfaceLang}
            strings={s}
            hiddenOlderCount={Math.max(0, savedTicketIds.length - ticketFetchLimit)}
            {...(pendingRecords.length > 0
              ? { pendingBanner: { count: pendingRecords.length, onOpen: openPendingSubmissions } }
              : {})}
            onLoadOlder={() => setTicketFetchLimit((prev) => prev + 25)}
            onRefresh={() => void loadSavedTickets()}
            onSelectTicket={(t) => {
              setDetailBanner(null);
              setSelectedTicket(t);
              void refreshSingleTicket(t.grievance_id);
            }}
            onNewComplaint={() => handleOpenCompose('text')}
            onManualLookup={handleManualLookup}
          />
        )}

        {/* MORE */}
        {activeTab === 'more' && moreView === 'pending' && (
          <PendingSubmissionsScreen
            records={pendingRecords}
            e05Enabled={e05Enabled}
            connected={connected}
            storageMode={storageMode}
            busyKey={pendingBusyKey}
            feedbackBanner={pendingBanner}
            interfaceLang={interfaceLang}
            strings={s}
            onRetry={handleRetryPending}
            onRecover={(rec) => void handleRecoverPending(rec)}
            onDiscard={(rec) => void handleDiscardPending(rec)}
            onViewTicket={(gid) => {
              setMoreView('root');
              void openTicketById(gid);
            }}
            onCheckMyTickets={() => {
              setMoreView('root');
              setSelectedTicket(null);
              setActiveTab('tickets');
            }}
            onNewComplaint={() => {
              setMoreView('root');
              handleOpenCompose('text');
            }}
          />
        )}

        {activeTab === 'more' && moreView === 'root' && (
          <div className="space-y-4">
            {(e05Enabled || pendingRecords.length > 0) && (
              <button
                type="button"
                onClick={openPendingSubmissions}
                className="ax-focus ax-press w-full ax-glass rounded-[16px] border border-[#dce5ee] p-4 flex items-center justify-between gap-3 cursor-pointer"
              >
                <span className="inline-flex items-center gap-3 min-w-0">
                  <span className="w-10 h-10 rounded-full bg-[#fef3dc] text-[#924f04] flex items-center justify-center shrink-0">
                    <ClockIcon className="w-5 h-5" />
                  </span>
                  <span className="text-left min-w-0">
                    <span className="flex items-center gap-2 text-[15px] font-bold text-[#0f1f30] leading-[1.35]">
                      {s.pendingTitle}
                      {pendingRecords.length > 0 && (
                        <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-[#924f04] text-white text-[11px] font-bold tabular">
                          {pendingRecords.length}
                        </span>
                      )}
                    </span>
                    <span className="block text-[13px] text-[#526579] leading-[1.4]">
                      {s.pendingMenuDesc}
                    </span>
                  </span>
                </span>
                <ChevronRightIcon className="w-5 h-5 text-[#526579] shrink-0" />
              </button>
            )}

            <section className="ax-glass rounded-[16px] border border-[#dce5ee] p-4 space-y-3">
              <h2 className="text-[15px] font-bold text-[#0f1f30] inline-flex items-center gap-2">
                <GlobeIcon className="w-4 h-4 text-[#526579]" />
                {s.appLangLabel}
              </h2>
              <div
                role="radiogroup"
                aria-label={s.appLangLabel}
                className="grid grid-cols-3 gap-2"
              >
                {INTERFACE_LANGUAGE_OPTIONS.map((opt) => {
                  const selected = opt.code === interfaceLang;
                  return (
                    <button
                      key={opt.code}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => void handleSelectInterfaceLang(opt.code)}
                      className={[
                        'ax-focus ax-press min-h-[48px] px-2 py-2 rounded-[12px] border text-[14px] cursor-pointer',
                        selected
                          ? 'bg-[#e6f4ee] border-[#1f6b56] text-[#175242] font-bold'
                          : 'bg-white/65 border-[#c1cedc] text-[#0f1f30] font-medium',
                      ].join(' ')}
                    >
                      {opt.nativeLabel}
                    </button>
                  );
                })}
              </div>
              <p className="text-[13px] text-[#526579] leading-[1.45]">{s.appLangHelper}</p>
            </section>

            {storageMode === 'android-keystore' ? (
              <NotificationBanner tone="success" message={s.storageSecureLabel} />
            ) : (
              <NotificationBanner
                tone="warning"
                title={s.storageMemoryTitle}
                message={s.storageMemoryDesc}
              />
            )}

            <section className="ax-glass rounded-[16px] border border-[#dce5ee] p-4 space-y-1.5">
              <h2 className="text-[15px] font-bold text-[#0f1f30]">{s.privacyCardTitle}</h2>
              <p className="text-[14px] text-[#526579] leading-[1.5]">{s.privacyCardDesc}</p>
            </section>

            {import.meta.env.MODE !== 'production' && onOpenDevTool && (
              <section className="rounded-[16px] bg-white/65 border border-dashed border-[#c1cedc] p-4 space-y-2.5">
                <h2 className="text-[14px] font-bold text-[#526579]">
                  Developer Tools (Debug Build Only)
                </h2>
                <div className="grid grid-cols-1 gap-2">
                  <Button variant="outline" onClick={() => onOpenDevTool()}>
                    Dev Server Settings
                  </Button>
                </div>
              </section>
            )}
          </div>
        )}
      </main>

      {!keyboardOpen && (
        <BottomNav
          fixed={false}
          ariaLabel={s.appName}
          items={navItems}
          activeId={activeTab}
          onSelect={(id) => {
            if (id === 'more') setMoreView('root');
            setActiveTab(id as CitizenTab);
          }}
        />
      )}

      <BottomSheet
        open={langSheetOpen}
        title={s.langSheetTitle}
        onClose={() => setLangSheetOpen(false)}
      >
        <div className="space-y-2">
          {INTERFACE_LANGUAGE_OPTIONS.map((opt) => {
            const selected = opt.code === interfaceLang;
            return (
              <button
                key={opt.code}
                type="button"
                onClick={() => void handleSelectInterfaceLang(opt.code)}
                className={[
                  'ax-focus ax-press w-full min-h-[52px] px-4 rounded-[12px] border text-left text-[16px] flex items-center justify-between cursor-pointer',
                  selected
                    ? 'bg-[#e6f4ee] border-[#1f6b56] text-[#175242] font-bold'
                    : 'bg-white/65 border-[#dce5ee] text-[#0f1f30] font-medium',
                ].join(' ')}
              >
                <span>{opt.nativeLabel}</span>
                {selected && <span aria-hidden="true">✓</span>}
              </button>
            );
          })}
          <p className="text-[13px] text-[#526579] pt-1 leading-[1.45]">{s.appLangHelper}</p>
        </div>
      </BottomSheet>

      <ConfirmDialog
        open={discardDialogOpen}
        title={s.discardTitle}
        description={s.discardDesc}
        cancelLabel={s.continueEditing}
        secondaryAction={{
          label: s.saveAndLeave,
          onClick: () => {
            setDiscardDialogOpen(false);
            setActiveTab('home');
          },
        }}
        confirmLabel={s.discardConfirm}
        tone="danger"
        onConfirm={handleDiscardDraft}
        onCancel={() => {
          setDiscardDialogOpen(false);
        }}
      />

      {callOpen && (
        <VaaniCallScreen
          client={client}
          connected={connected}
          interfaceLang={interfaceLang}
          strings={s}
          savedTicketIds={savedTicketIds}
          onClose={() => setCallOpen(false)}
          onFilingChanged={() => {
            onTicketsChanged?.();
            void loadSavedTickets();
            void loadPendingRecords();
          }}
          onOpenTicket={(gid) => {
            setCallOpen(false);
            void openTicketById(gid);
          }}
          onOpenPending={() => {
            setCallOpen(false);
            openPendingSubmissions();
          }}
        />
      )}
    </div>
  );
}
