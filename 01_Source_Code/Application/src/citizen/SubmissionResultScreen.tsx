import type { ReactNode } from 'react';
import type {
  GrievanceReplayResponse,
  GrievanceSubmitResponse,
} from '../api/types';
import { isReplayResponse } from '../api/types';
import {
  Button,
  CheckCircleIcon,
  NotificationBanner,
  StatusBadge,
  type LifecycleStatus,
} from '../components/ui';
import {
  localizeLifecycleStatus,
  type CitizenStrings,
  type InterfaceLanguage,
} from '../i18n/citizen';
import { displayUpdate } from './ticketHelpers';
import { formatHumanDate } from '../utils/formatDate';

const VALID_STATUSES: ReadonlySet<string> = new Set([
  'Pending Citizen Confirmation',
  'In Progress',
  'Resolved',
  'Closed',
]);

function toLifecycleStatus(raw: string | null | undefined): LifecycleStatus {
  if (raw && VALID_STATUSES.has(raw)) return raw as LifecycleStatus;
  return 'In Progress';
}

export interface SubmissionResultScreenProps {
  outcome: 'CREATED' | 'REPLAYED';
  response: GrievanceSubmitResponse | GrievanceReplayResponse;
  storageSaved: boolean;
  needsRecovery?: boolean;
  interfaceLang: InterfaceLanguage;
  strings: CitizenStrings;
  /** Upload progress for photos & videos sent with this complaint. */
  mediaSlot?: ReactNode;
  onViewTicket: () => void;
  onRecoverAccess?: () => void;
  onReturnHome: () => void;
}

/**
 * Displays ONLY citizen-safe fields returned by `POST /api/grievances`.
 * Never displays `access_token`, officer internals, or fabricated assignments/dates.
 */
export function SubmissionResultScreen({
  outcome,
  response,
  storageSaved,
  needsRecovery = false,
  interfaceLang,
  strings: s,
  mediaSlot,
  onViewTicket,
  onRecoverAccess,
  onReturnHome,
}: SubmissionResultScreenProps) {
  const replayed = outcome === 'REPLAYED' || isReplayResponse(response);
  const full = isReplayResponse(response) ? null : response;
  const dueDate = response.due_date ?? full?.sla?.due_date ?? null;
  const triagePending = full ? full.triage_pending : false;
  const categoryName = full?.category?.category ?? null;
  const departmentName = full?.department?.department_name ?? null;
  const resolutionText = displayUpdate(full?.resolution_text ?? '', s);
  const summaryText = displayUpdate(full?.ai_summary ?? '', s) || full?.masked_text || null;

  return (
    <div className="space-y-4 pb-2">
      <section className="ax-glass rounded-[16px] border border-[#dce5ee] p-5 text-center space-y-3">
        <div className="w-14 h-14 mx-auto rounded-full bg-[#e6f4ee] text-[#1f6b56] flex items-center justify-center">
          <CheckCircleIcon className="w-8 h-8" />
        </div>
        <div className="space-y-1">
          <h2 className="text-[20px] font-bold text-[#0f1f30] leading-[1.3]">
            {replayed ? s.resultReplayedTitle : s.resultTitle}
          </h2>
          <p className="text-[14px] text-[#526579] leading-[1.45]">
            {replayed ? s.resultReplayedSubtitle : s.resultSubtitle}
          </p>
        </div>
        <div className="inline-flex flex-col items-center rounded-[12px] bg-[#f4f7fa] border border-[#dce5ee] px-5 py-2.5">
          <span className="text-[11.5px] font-semibold uppercase tracking-[0.04em] text-[#526579]">
            {s.resultTicketIdLabel}
          </span>
          <span className="tabular font-mono text-[19px] font-extrabold text-[#0f1f30]">
            {response.grievance_id}
          </span>
        </div>
      </section>

      {!storageSaved && (
        <NotificationBanner
          tone="warning"
          title={s.resultStorageWarningTitle}
          message={s.resultStorageWarningDesc}
        />
      )}

      {needsRecovery && (
        <NotificationBanner
          tone="info"
          message={s.resultNeedsRecoveryNote}
        />
      )}

      {mediaSlot}

      {triagePending && (
        <NotificationBanner
          tone="info"
          message={s.resultManualReviewNote}
        />
      )}

      <section className="ax-glass rounded-[16px] border border-[#dce5ee] p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[13px] font-semibold text-[#526579]">
            {s.resultStatusLabel}
          </span>
          {triagePending ? (
            <StatusBadge
              kind="derived"
              state="triage-hold"
              label={s.badgeManualReview}
            />
          ) : (
            <StatusBadge
              kind="lifecycle"
              status={toLifecycleStatus(response.status)}
              audience="citizen"
              label={localizeLifecycleStatus(response.status ?? 'In Progress', s)}
            />
          )}
        </div>

        {categoryName && (
          <div className="flex items-center justify-between gap-3 text-[14px]">
            <span className="text-[#526579]">{s.resultCategoryLabel}</span>
            <span className="font-semibold text-[#0f1f30] text-right">
              {categoryName}
            </span>
          </div>
        )}

        {departmentName && (
          <div className="flex items-center justify-between gap-3 text-[14px]">
            <span className="text-[#526579]">{s.resultDepartmentLabel}</span>
            <span className="font-semibold text-[#0f1f30] text-right">
              {departmentName}
            </span>
          </div>
        )}

        {dueDate && (
          <div className="flex items-center justify-between gap-3 text-[14px]">
            <span className="text-[#526579]">{s.resultExpectedLabel}</span>
            <span className="font-semibold text-[#0f1f30] text-right">
              {formatHumanDate(dueDate, interfaceLang)}
            </span>
          </div>
        )}

        {(resolutionText || summaryText) && (
          <div className="pt-2 border-t border-[#eef3f7] space-y-1">
            <p className="text-[12px] font-semibold text-[#526579]">
              {resolutionText ? s.resultResponseLabel : s.reviewSummaryLabel}
            </p>
            <p className="text-[14px] text-[#0f1f30] leading-[1.5] wrap-anywhere">
              {resolutionText || summaryText}
            </p>
          </div>
        )}
      </section>

      <div className="space-y-2.5 pt-1 pb-2">
        {needsRecovery && onRecoverAccess ? (
          <Button variant="primary" size="lg" fullWidth onClick={onRecoverAccess}>
            {s.resultRecoverAccessBtn}
          </Button>
        ) : (
          <Button variant="primary" size="lg" fullWidth onClick={onViewTicket}>
            {s.resultViewTicketBtn}
          </Button>
        )}
        <Button variant="outline" fullWidth onClick={onReturnHome}>
          {s.resultReturnHomeBtn}
        </Button>
      </div>
    </div>
  );
}
