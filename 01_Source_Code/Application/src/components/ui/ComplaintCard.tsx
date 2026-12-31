import { MapPinIcon, ClockIcon } from './icons';
import { StatusBadge, type DerivedDisplayState, type LifecycleStatus } from './StatusBadge';

/**
 * Strictly citizen-safe contract.
 * Does NOT accept officer fields, internal queues, confidence scores, or audit notes.
 */
export interface CitizenComplaintCardProps {
  grievanceId: string;
  summary: string;
  status: LifecycleStatus;
  categoryLabel: string | null;
  departmentLabel: string | null;
  /** Localized lifecycle status label (display-only; preserves backend status prop). */
  statusLabel?: string;
  /** Localized derived badge label (e.g., Officer review in MR/HI). */
  derivedLabel?: string;
  manualReviewLabel?: string;
  expectedResolutionPrefix?: string;
  location?: string;
  expectedResolutionDate?: string;
  latestUpdate?: { label: string; text: string };
  derivedState?: 'triage-hold' | 'pending-sync';
  onPress?: () => void;
}

export function CitizenComplaintCard({
  grievanceId,
  summary,
  status,
  categoryLabel,
  departmentLabel,
  statusLabel,
  derivedLabel,
  manualReviewLabel = 'An officer will review your complaint',
  expectedResolutionPrefix = 'Expected resolution',
  location,
  expectedResolutionDate,
  latestUpdate,
  derivedState,
  onPress,
}: CitizenComplaintCardProps) {
  const Tag = onPress ? 'button' : 'article';
  // Avoid repeating department name if it duplicates the category label.
  const showDept =
    Boolean(departmentLabel) &&
    (!categoryLabel ||
      !departmentLabel!.toLowerCase().includes(categoryLabel.toLowerCase()));
  return (
    <Tag
      type={onPress ? 'button' : undefined}
      onClick={onPress}
      className={[
        'w-full text-left ax-glass rounded-[16px] border border-[#dce5ee] p-4 space-y-2.5 shadow-[var(--ax-shadow-card)]',
        onPress ? 'ax-focus ax-press cursor-pointer hover:border-[#1f6b56]/40' : '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="tabular font-mono text-[13px] font-bold text-[#0f1f30] bg-[#eef3f7] px-2.5 py-0.5 rounded-[8px]">
          {grievanceId}
        </span>
        <div className="flex flex-wrap items-center gap-1.5">
          {derivedState && (
            <StatusBadge
              kind="derived"
              state={derivedState}
              {...(derivedLabel ? { label: derivedLabel } : {})}
            />
          )}
          <StatusBadge
            kind="lifecycle"
            status={status}
            audience="citizen"
            {...(statusLabel ? { label: statusLabel } : {})}
          />
        </div>
      </div>

      <p className="text-[15px] font-medium text-[#0f1f30] leading-[1.5] wrap-anywhere">
        {summary}
      </p>

      <div className="text-[13px] text-[#526579] leading-[1.45] space-y-1">
        <p className="font-medium text-[#33465a]">
          {categoryLabel ?? manualReviewLabel}
          {showDept ? ` · ${departmentLabel}` : ''}
        </p>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          {location && (
            <span className="inline-flex items-center gap-1">
              <MapPinIcon className="w-3.5 h-3.5 shrink-0" />
              {location}
            </span>
          )}
          {expectedResolutionDate && (
            <span className="inline-flex items-center gap-1 tabular">
              <ClockIcon className="w-3.5 h-3.5 shrink-0" />
              {expectedResolutionPrefix} · {expectedResolutionDate}
            </span>
          )}
        </div>
      </div>
      {latestUpdate && (
        <p className="border-t border-[#dce5ee] pt-2 text-[13px] text-[#526579] wrap-anywhere line-clamp-2">
          <span className="font-semibold">{latestUpdate.label}</span> · {latestUpdate.text}
        </p>
      )}
    </Tag>
  );
}

export type OfficerPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

/**
 * Officer-only operational queue card contract.
 * Never pass this component or its data into citizen screens.
 */
export interface OfficerComplaintCardProps {
  grievanceId: string;
  summary: string;
  status: LifecycleStatus;
  priority: OfficerPriority;
  categoryLabel: string | null;
  departmentLabel: string | null;
  location?: string;
  ageLabel?: string;
  derivedStates?: DerivedDisplayState[];
  onPress?: () => void;
}

const PRIORITY_STYLE: Record<OfficerPriority, string> = {
  LOW: 'text-[#526579] bg-[#eef3f7]',
  MEDIUM: 'text-[#2a578a] bg-[#e8f0f9]',
  HIGH: 'text-[#924f04] bg-[#fef3dc]',
  CRITICAL: 'text-[#b42318] bg-[#fde8e8]',
};

export function OfficerComplaintCard({
  grievanceId,
  summary,
  status,
  priority,
  categoryLabel,
  departmentLabel,
  location,
  ageLabel,
  derivedStates = [],
  onPress,
}: OfficerComplaintCardProps) {
  const Tag = onPress ? 'button' : 'article';
  return (
    <Tag
      type={onPress ? 'button' : undefined}
      onClick={onPress}
      className={[
        'w-full text-left ax-glass rounded-[12px] border border-[#dce5ee] p-3.5 space-y-2 shadow-[var(--ax-shadow-card)]',
        onPress ? 'ax-focus ax-press cursor-pointer hover:border-[#0f1f30]/35' : '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="tabular font-mono text-[13px] font-bold text-[#0f1f30]">
            {grievanceId}
          </span>
          <span
            className={`px-2 py-0.5 rounded-[6px] text-[11px] font-bold uppercase tracking-wide ${PRIORITY_STYLE[priority]}`}
          >
            {priority}
          </span>
        </div>
        <StatusBadge kind="lifecycle" status={status} audience="officer" />
      </div>

      <p className="text-[14px] text-[#0f1f30] leading-[1.45] wrap-anywhere">{summary}</p>

      <div className="flex flex-wrap items-center gap-1.5">
        {derivedStates.map((st) => (
          <StatusBadge key={st} kind="derived" state={st} />
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[12.5px] text-[#526579] leading-[1.4]">
        <span>
          {categoryLabel ?? 'Needs triage'}
          {departmentLabel ? ` · ${departmentLabel}` : ''}
          {location ? ` · ${location}` : ''}
        </span>
        {ageLabel && <span className="tabular font-medium shrink-0">{ageLabel}</span>}
      </div>
    </Tag>
  );
}
