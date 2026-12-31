import { useState } from 'react';
import {
  Button,
  ClockIcon,
  ConfirmDialog,
  EmptyState,
  NotificationBanner,
} from '../components/ui';
import type { CitizenStrings, InterfaceLanguage } from '../i18n/citizen';
import type {
  PendingSubmissionRecord,
  PendingSubmissionStatus,
  SecureStorageBackendMode,
} from '../storage/secureStorage';
import { formatHumanDate } from '../utils/formatDate';
import { isRiskyPendingDiscard, type PendingAction } from './pendingQueue';

export interface PendingSubmissionsScreenProps {
  records: PendingSubmissionRecord[];
  e05Enabled: boolean;
  connected: boolean;
  storageMode: SecureStorageBackendMode;
  busyKey: string | null;
  feedbackBanner: {
    tone: 'success' | 'warning' | 'danger' | 'info';
    message: string;
  } | null;
  interfaceLang: InterfaceLanguage;
  strings: CitizenStrings;
  onRetry: (record: PendingSubmissionRecord, action: PendingAction) => void;
  onRecover: (record: PendingSubmissionRecord) => void;
  onDiscard: (record: PendingSubmissionRecord) => void;
  onViewTicket: (grievanceId: string) => void;
  onCheckMyTickets: () => void;
  onNewComplaint: () => void;
}

function statusPillMeta(
  status: PendingSubmissionStatus,
  s: CitizenStrings
): { label: string; className: string } {
  switch (status) {
    case 'WAITING_CONNECTIVITY':
      return {
        label: s.pendingStatusWaiting,
        className: 'bg-[#fef3dc] text-[#924f04] border-[#c26d09]/25',
      };
    case 'IN_FLIGHT':
    case 'PENDING_SEND':
      return {
        label: s.pendingStatusSending,
        className: 'bg-[#e8f0fe] text-[#174ea6] border-[#174ea6]/20',
      };
    case 'NEEDS_RECOVERY':
      return {
        label: s.pendingStatusRecovery,
        className: 'bg-[#e6f4ee] text-[#175242] border-[#1f6b56]/25',
      };
    case 'CONFLICT':
      return {
        label: s.pendingStatusConflict,
        className: 'bg-[#fde8e8] text-[#b42318] border-[#b42318]/25',
      };
    case 'UNCERTAIN':
    default:
      return {
        label: s.pendingStatusUncertain,
        className: 'bg-[#fef3dc] text-[#924f04] border-[#c26d09]/25',
      };
  }
}

function statusDescription(
  status: PendingSubmissionStatus,
  e05Enabled: boolean,
  s: CitizenStrings
): string {
  switch (status) {
    case 'WAITING_CONNECTIVITY':
      return s.pendingDescWaiting;
    case 'IN_FLIGHT':
    case 'PENDING_SEND':
      return s.pendingDescSending;
    case 'NEEDS_RECOVERY':
      return s.pendingDescRecovery;
    case 'CONFLICT':
      return s.pendingDescConflict;
    case 'UNCERTAIN':
    default:
      return e05Enabled ? s.pendingDescUncertain : s.pendingDescUncertainNoE05;
  }
}

function errorHintForKind(kind: string | undefined, s: CitizenStrings): string | null {
  if (!kind) return null;
  switch (kind) {
    case 'invalid_nonce':
      return s.pendingErrInvalidNonce;
    case 'e05_disabled':
      return s.pendingErrE05Disabled;
    case 'e05_unverified':
      return s.pendingErrUnverified;
    case 'e05_origin_unprotected':
      return s.pendingErrOriginUnprotected;
    case 'service_unavailable':
      return s.pendingErrUnavailable;
    case 'interrupted':
    case 'timeout':
    case 'network':
      return s.pendingErrInterrupted;
    case 'storage_failed':
      return s.pendingErrStorageFailed;
    case 'verify_failed':
    case 'verify_rejected':
      return s.pendingErrVerifyFailed;
    case 'offline':
      return s.pendingErrOffline;
    case 'rate_limit':
      return s.pendingErrRateLimit;
    case 'validation':
      return s.pendingErrValidation;
    default:
      return null;
  }
}

function formatSavedTime(iso: string, lang: InterfaceLanguage): string {
  const datePart = formatHumanDate(iso, lang);
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return datePart;
  const hh = String(parsed.getHours()).padStart(2, '0');
  const mm = String(parsed.getMinutes()).padStart(2, '0');
  return `${datePart}, ${hh}:${mm}`;
}

export function PendingSubmissionsScreen({
  records,
  e05Enabled,
  connected,
  storageMode,
  busyKey,
  feedbackBanner,
  interfaceLang,
  strings: s,
  onRetry,
  onRecover,
  onDiscard,
  onViewTicket,
  onCheckMyTickets,
  onNewComplaint,
}: PendingSubmissionsScreenProps) {
  const [discardTarget, setDiscardTarget] = useState<PendingSubmissionRecord | null>(null);

  const riskyDiscard = discardTarget ? isRiskyPendingDiscard(discardTarget.status) : false;

  return (
    <div className="space-y-4 pb-2">
      <p className="text-[13.5px] text-[#526579] leading-[1.45]">
        {storageMode === 'android-keystore' ? s.pendingInfoSecure : s.pendingInfoMemory}
      </p>

      {feedbackBanner && (
        <NotificationBanner tone={feedbackBanner.tone} message={feedbackBanner.message} />
      )}

      {records.length === 0 ? (
        <EmptyState
          icon={<ClockIcon className="w-6 h-6" />}
          title={s.pendingEmptyTitle}
          description={s.pendingEmptyDesc}
          actionLabel={s.pendingEmptyAction}
          onAction={onNewComplaint}
        />
      ) : (
        <div className="space-y-3">
          {records.map((rec) => {
            const isBusy = busyKey === rec.idempotencyKey;
            const anyBusy = busyKey !== null;
            const eligible = e05Enabled && (rec.status === 'WAITING_CONNECTIVITY' ||
              (rec.status === 'UNCERTAIN' && rec.originalAttemptProtected === true)) &&
              rec.lastErrorKind !== 'e05_origin_unprotected';
            const check = eligible && (rec.lastErrorKind === 'e05_disabled' ||
              rec.lastErrorKind === 'e05_unverified');
            const sending = isBusy && eligible && !check;
            const pill = statusPillMeta(sending ? 'IN_FLIGHT' : rec.status, s);
            const preview = (rec.payload.normalized_english || rec.payload.raw_text || '').trim();
            const loc = [rec.payload.broad_location_locality, rec.payload.broad_location_taluka]
              .filter(Boolean)
              .join(', ');
            const desc = check ? s.pendingRecheckDesc : statusDescription(
              sending ? 'IN_FLIGHT' : rec.status, eligible, s
            );
            const errHint =
              rec.status !== 'CONFIRMED' && rec.lastErrorKind !== 'conflict' && !isBusy && !check
                ? errorHintForKind(rec.lastErrorKind, s)
                : null;

            return (
              <article
                key={rec.idempotencyKey}
                className="ax-glass rounded-[16px] border border-[#dce5ee] p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <span
                    className={`inline-flex items-center px-2.5 py-1 rounded-full border text-[12px] font-semibold leading-tight ${pill.className}`}
                  >
                    {pill.label}
                  </span>
                  {rec.grievanceId && (
                    <span className="tabular font-mono text-[12.5px] font-bold text-[#0f1f30]">
                      {rec.grievanceId}
                    </span>
                  )}
                </div>

                <div className="space-y-1">
                  <p className="text-[14.5px] font-medium text-[#0f1f30] leading-[1.45] line-clamp-3 wrap-anywhere">
                    {preview}
                  </p>
                  {loc && (
                    <p className="text-[12.5px] text-[#526579] leading-[1.35]">{loc}</p>
                  )}
                  <p className="text-[12px] text-[#526579]">
                    {s.pendingSavedPrefix}: {formatSavedTime(rec.createdAt, interfaceLang)}
                  </p>
                </div>

                <p className="text-[13px] text-[#526579] leading-[1.45]">{desc}</p>

                {errHint && errHint !== desc && (
                  <NotificationBanner tone="warning" message={errHint} />
                )}

                <div className="flex flex-wrap gap-2 pt-1">
                  {rec.status === 'NEEDS_RECOVERY' && (
                    <Button
                      variant="primary"
                      loading={isBusy}
                      disabled={!connected || anyBusy}
                      onClick={() => onRecover(rec)}
                    >
                      {s.pendingRecoverBtn}
                    </Button>
                  )}

                  {eligible && (
                    <Button
                      variant="primary"
                      loading={isBusy}
                      disabled={!connected || anyBusy}
                      onClick={() => onRetry(rec, check ? 'check' : 'send')}
                    >
                      {check ? s.pendingRecheckBtn : rec.status === 'WAITING_CONNECTIVITY'
                        ? s.pendingSendBtn
                        : s.pendingRetryBtn}
                    </Button>
                  )}

                  {(rec.status === 'CONFLICT' ||
                    rec.lastErrorKind === 'e05_origin_unprotected' ||
                    (rec.status === 'UNCERTAIN' &&
                      (!eligible || check))) && (
                    <Button variant="outline" disabled={anyBusy} onClick={onCheckMyTickets}>
                      {s.pendingCheckTicketsBtn}
                    </Button>
                  )}

                  {rec.grievanceId && rec.status === 'CONFIRMED' && (
                    <Button
                      variant="primary"
                      disabled={anyBusy}
                      onClick={() => onViewTicket(rec.grievanceId!)}
                    >
                      {s.pendingViewTicketBtn}
                    </Button>
                  )}

                  <Button
                    variant="ghost"
                    disabled={anyBusy}
                    onClick={() => setDiscardTarget(rec)}
                  >
                    {s.pendingRemoveBtn}
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={discardTarget !== null}
        title={riskyDiscard ? s.pendingDiscardRiskyTitle : s.pendingDiscardSafeTitle}
        description={riskyDiscard ? s.pendingDiscardRiskyDesc : s.pendingDiscardSafeDesc}
        cancelLabel={s.closeLabel}
        confirmLabel={riskyDiscard ? s.pendingDiscardRiskyConfirm : s.pendingDiscardSafeConfirm}
        tone="danger"
        onCancel={() => setDiscardTarget(null)}
        onConfirm={() => {
          if (discardTarget) {
            onDiscard(discardTarget);
          }
          setDiscardTarget(null);
        }}
      />
    </div>
  );
}
