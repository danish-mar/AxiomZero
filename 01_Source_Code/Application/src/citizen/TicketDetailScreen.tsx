import { useRef, useState, type ReactNode } from 'react';
import type { AxiomApiClient } from '../api/client';
import type { CitizenTicket, SupplementResponse } from '../api/types';
import {
  BottomSheet,
  Button,
  ConfirmDialog,
  NotificationBanner,
  StatusBadge,
  TextArea,
  Timeline,
  TrashIcon,
  type LifecycleStatus,
} from '../components/ui';
import {
  localizeLifecycleStatus,
  localizePriority,
  type CitizenStrings,
  type InterfaceLanguage,
} from '../i18n/citizen';
import { formatHumanDate } from '../utils/formatDate';
import { buildCitizenTimeline, displayUpdate, getCitizenAllowedActions } from './ticketHelpers';
import { TicketSupplementSheet } from './TicketSupplementSheet';

const VALID_STATUSES: ReadonlySet<string> = new Set([
  'Pending Citizen Confirmation',
  'In Progress',
  'Resolved',
  'Closed',
]);

function toLifecycleStatus(raw: string): LifecycleStatus {
  if (VALID_STATUSES.has(raw)) return raw as LifecycleStatus;
  return 'In Progress';
}

export interface TicketDetailScreenProps {
  ticket: CitizenTicket;
  client?: AxiomApiClient;
  e01Enabled?: boolean;
  interfaceLang: InterfaceLanguage;
  strings: CitizenStrings;
  connected: boolean;
  refreshing: boolean;
  mutating: boolean;
  feedbackBanner: { tone: 'success' | 'warning' | 'danger' | 'info'; message: string } | null;
  /** Photos & videos already on this ticket, and adding more. */
  mediaSlot?: ReactNode;
  onRefresh: () => void;
  onSupplementSaved?: (res: SupplementResponse) => void;
  onConfirmResolution: () => Promise<void>;
  onDisputeResolution: (reason: string) => Promise<boolean>;
  onRemoveLocal: () => void;
}

export function TicketDetailScreen({
  ticket,
  client,
  e01Enabled = false,
  interfaceLang,
  strings: s,
  connected,
  refreshing,
  mutating,
  feedbackBanner,
  mediaSlot,
  onRefresh,
  onSupplementSaved,
  onConfirmResolution,
  onDisputeResolution,
  onRemoveLocal,
}: TicketDetailScreenProps) {
  const [copied, setCopied] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [disputeOpen, setDisputeOpen] = useState(false);
  const [supplementOpen, setSupplementOpen] = useState(false);
  const [disputeReason, setDisputeReason] = useState('');
  const [disputeError, setDisputeError] = useState<string | null>(null);
  const [removeOpen, setRemoveOpen] = useState(false);
  const localLockRef = useRef(false);

  const actions = getCitizenAllowedActions(ticket);
  const canOpenSupplement =
    e01Enabled &&
    Boolean(client) &&
    !actions.isManualReview &&
    Boolean((ticket.category_id ?? '').trim());
  const timeline = buildCitizenTimeline(ticket, interfaceLang, s);
  const locationParts = [ticket.broad_location_locality, ticket.broad_location_taluka]
    .map((x) => (x ?? '').trim())
    .filter(Boolean);
  const submitted = ticket.submitted_at || ticket.submission_date;
  const isClosed = ticket.status === 'Closed';
  const busy = mutating || refreshing;

  const handleCopyId = async () => {
    try {
      await navigator.clipboard?.writeText(ticket.grievance_id);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard may be restricted; ignore silently without leaking anything.
    }
  };

  const handleConfirm = async () => {
    if (localLockRef.current || mutating) return;
    localLockRef.current = true;
    setConfirmOpen(false);
    try {
      await onConfirmResolution();
    } finally {
      localLockRef.current = false;
    }
  };

  const handleDisputeSubmit = async () => {
    const clean = disputeReason.trim();
    if (!clean) {
      setDisputeError(s.detailDisputeEmptyErr);
      return;
    }
    if (localLockRef.current || mutating) return;
    localLockRef.current = true;
    try {
      const ok = await onDisputeResolution(clean);
      if (ok) {
        setDisputeReason('');
        setDisputeError(null);
        setDisputeOpen(false);
      }
    } finally {
      localLockRef.current = false;
    }
  };

  return (
    <div className="space-y-4 pb-2">
      {feedbackBanner && (
        <NotificationBanner
          tone={feedbackBanner.tone}
          message={feedbackBanner.message}
        />
      )}

      {/* Header card: Ticket ID + Copy + Status */}
      <section className="ax-glass rounded-[16px] border border-[#dce5ee] p-4 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <span className="block text-[11.5px] font-semibold uppercase tracking-[0.04em] text-[#526579]">
              {s.resultTicketIdLabel}
            </span>
            <p className="tabular font-mono text-[19px] font-extrabold text-[#0f1f30]">
              {ticket.grievance_id}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Button variant="outline" onClick={() => void handleCopyId()}>
              {copied ? s.detailCopiedMsg : s.detailCopyIdLabel}
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge
            kind="lifecycle"
            status={toLifecycleStatus(ticket.status)}
            audience="citizen"
            label={localizeLifecycleStatus(ticket.status, s)}
          />
          {actions.isManualReview && (
            <StatusBadge
              kind="derived"
              state="triage-hold"
              label={s.badgeManualReview}
            />
          )}
        </div>
      </section>

      {actions.isManualReview && (
        <NotificationBanner
          tone="info"
          message={s.resultManualReviewNote}
        />
      )}

      {/* UX-04: Direct resolution question placed prominently above metadata when both actions are permitted */}
      {actions.hasValidTransitions && actions.canConfirm && actions.canDispute && (
        <section
          aria-labelledby="resolution-question-heading"
          className="ax-glass rounded-[16px] border border-[#1f6b56]/30 p-4 space-y-3"
        >
          <h2
            id="resolution-question-heading"
            className="text-[16px] font-bold text-[#0f1f30] leading-[1.35]"
          >
            {s.detailResolutionQuestion}
          </h2>
          <div className="grid grid-cols-1 min-[420px]:grid-cols-2 gap-2.5">
            <Button
              variant="outline"
              size="lg"
              fullWidth
              loading={mutating}
              disabled={busy || !connected}
              onClick={() => setConfirmOpen(true)}
            >
              {s.detailResolutionYesBtn}
            </Button>
            <Button
              variant="outline"
              size="lg"
              fullWidth
              disabled={busy || !connected}
              onClick={() => {
                setDisputeError(null);
                setDisputeOpen(true);
              }}
            >
              {s.detailResolutionNoBtn}
            </Button>
          </div>
        </section>
      )}

      {/* Complaint description & verified metadata */}
      <section className="ax-glass rounded-[16px] border border-[#dce5ee] p-4 space-y-3">
        <div className="space-y-1">
          <h2 className="text-[13px] font-semibold text-[#526579]">
            {s.detailDescriptionLabel}
          </h2>
          <p className="text-[14.5px] text-[#0f1f30] leading-[1.55] whitespace-pre-wrap wrap-anywhere">
            {ticket.masked_text || ticket.raw_text || ticket.ai_summary || ticket.grievance_id}
          </p>
        </div>

        <dl className="pt-2 border-t border-[#eef3f7] space-y-2 text-[14px]">
          {ticket.category && (
            <div className="flex items-start justify-between gap-3">
              <dt className="text-[#526579] shrink-0">{s.resultCategoryLabel}</dt>
              <dd className="font-semibold text-[#0f1f30] text-right">{ticket.category}</dd>
            </div>
          )}
          {ticket.department_name && (
            <div className="flex items-start justify-between gap-3">
              <dt className="text-[#526579] shrink-0">{s.resultDepartmentLabel}</dt>
              <dd className="font-semibold text-[#0f1f30] text-right">{ticket.department_name}</dd>
            </div>
          )}
          {locationParts.length > 0 && (
            <div className="flex items-start justify-between gap-3">
              <dt className="text-[#526579] shrink-0">{s.detailLocationLabel}</dt>
              <dd className="font-semibold text-[#0f1f30] text-right">
                {locationParts.join(', ')}
              </dd>
            </div>
          )}
          {ticket.priority && (
            <div className="flex items-start justify-between gap-3">
              <dt className="text-[#526579] shrink-0">{s.detailPriorityLabel}</dt>
              <dd className="font-semibold text-[#0f1f30] text-right">
                {localizePriority(ticket.priority, s)}
              </dd>
            </div>
          )}
          {submitted && (
            <div className="flex items-start justify-between gap-3">
              <dt className="text-[#526579] shrink-0">{s.detailSubmittedLabel}</dt>
              <dd className="font-semibold text-[#0f1f30] text-right">
                {formatHumanDate(submitted, interfaceLang)}
              </dd>
            </div>
          )}
          {ticket.due_date && (
            <div className="flex items-start justify-between gap-3">
              <dt className="text-[#526579] shrink-0">{s.resultExpectedLabel}</dt>
              <dd className="font-semibold text-[#0f1f30] text-right">
                {formatHumanDate(ticket.due_date, interfaceLang)}
              </dd>
            </div>
          )}
        </dl>

        {ticket.resolution_text && (
          <div className="pt-2 border-t border-[#eef3f7] space-y-1">
            <p className="text-[12.5px] font-semibold text-[#526579]">
              {s.resultResponseLabel}
            </p>
            <p className="text-[14px] text-[#0f1f30] leading-[1.5] wrap-anywhere">
              {displayUpdate(ticket.resolution_text, s)}
            </p>
          </div>
        )}
      </section>

      {/* Authoritative citizen actions driven strictly by backend allowed_citizen_transitions */}
      <section className="space-y-2.5">
        {canOpenSupplement && (
          <Button
            variant="outline"
            fullWidth
            disabled={busy}
            onClick={() => setSupplementOpen(true)}
          >
            {s.e01AddDetailsBtn}
          </Button>
        )}

        {!actions.hasValidTransitions ? (
          <NotificationBanner
            tone="warning"
            message={s.detailActionsUnavailableNote}
            action={
              <Button variant="outline" disabled={busy} onClick={onRefresh}>
                {s.ticketsRefreshBtn}
              </Button>
            }
          />
        ) : actions.canConfirm && actions.canDispute ? null : actions.canConfirm || actions.canDispute ? (
          <div className="space-y-2.5">
            {actions.canConfirm && (
              <Button
                variant="primary"
                size="lg"
                fullWidth
                loading={mutating}
                disabled={busy || !connected}
                onClick={() => setConfirmOpen(true)}
              >
                {s.detailConfirmBtn}
              </Button>
            )}
            {actions.canDispute && (
              <Button
                variant={actions.canConfirm ? 'outline' : 'primary'}
                size="lg"
                fullWidth
                disabled={busy || !connected}
                onClick={() => {
                  setDisputeError(null);
                  setDisputeOpen(true);
                }}
              >
                {isClosed ? s.detailReopenBtn : s.detailDisputeBtn}
              </Button>
            )}
          </div>
        ) : (
          <NotificationBanner tone="info" message={s.detailNoActionsNote} />
        )}
      </section>

      {mediaSlot}

      {/* Backend-only vertical Timeline */}
      {timeline.length > 0 && (
        <section className="ax-glass rounded-[16px] border border-[#dce5ee] p-4 space-y-3">
          <h2 className="text-[15px] font-bold text-[#0f1f30]">
            {s.detailActivityTitle}
          </h2>
          <Timeline items={timeline} ariaLabel={s.detailActivityTitle} />
        </section>
      )}

      <div className="pt-1 space-y-2">
        <Button variant="outline" fullWidth disabled={busy} onClick={onRefresh}>
          {s.ticketsRefreshBtn}
        </Button>
        <Button
          variant="ghost"
          fullWidth
          disabled={busy}
          leftIcon={<TrashIcon className="w-4 h-4 text-[#b42318]" />}
          onClick={() => setRemoveOpen(true)}
          className="text-[#b42318]"
        >
          {s.detailRemoveLocalBtn}
        </Button>
      </div>

      {/* Confirm Resolution Dialog */}
      <ConfirmDialog
        open={confirmOpen}
        title={s.detailConfirmDialogTitle}
        description={s.detailConfirmDialogDesc}
        cancelLabel={s.voiceCancelBtn}
        confirmLabel={s.detailConfirmActionBtn}
        tone="primary"
        loading={mutating}
        onConfirm={() => void handleConfirm()}
        onCancel={() => setConfirmOpen(false)}
      />

      {/* Dispute / Reopen BottomSheet */}
      <BottomSheet
        open={disputeOpen}
        title={isClosed ? s.detailReopenSheetTitle : s.detailDisputeSheetTitle}
        onClose={() => {
          if (!mutating) setDisputeOpen(false);
        }}
      >
        <div className="space-y-3">
          <TextArea
            label={s.detailDisputeReasonLabel}
            value={disputeReason}
            onChange={(e) => {
              setDisputeReason(e.target.value);
              setDisputeError(null);
            }}
            rows={4}
            maxLength={500}
            showCount
            disabled={mutating}
            placeholder={s.detailDisputeReasonPlaceholder}
            {...(disputeError ? { error: disputeError } : {})}
          />
          <Button
            variant="primary"
            size="lg"
            fullWidth
            loading={mutating}
            disabled={mutating || !disputeReason.trim()}
            onClick={() => void handleDisputeSubmit()}
          >
            {s.detailDisputeSubmitBtn}
          </Button>
        </div>
      </BottomSheet>

      {/* Remove Saved Ticket Locally Dialog */}
      <ConfirmDialog
        open={removeOpen}
        title={s.detailRemoveLocalTitle}
        description={s.detailRemoveLocalDesc}
        cancelLabel={s.voiceCancelBtn}
        confirmLabel={s.detailRemoveLocalConfirm}
        tone="danger"
        onConfirm={() => {
          setRemoveOpen(false);
          onRemoveLocal();
        }}
        onCancel={() => setRemoveOpen(false)}
      />

      {/* E01 Optional Additional Details Sheet */}
      {canOpenSupplement && client && (
        <TicketSupplementSheet
          open={supplementOpen}
          ticket={ticket}
          client={client}
          connected={connected}
          strings={s}
          onClose={() => setSupplementOpen(false)}
          onSaved={(res) => {
            onSupplementSaved?.(res);
          }}
        />
      )}
    </div>
  );
}
