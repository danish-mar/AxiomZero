export type LifecycleStatus =
  | 'Pending Citizen Confirmation'
  | 'In Progress'
  | 'Resolved'
  | 'Closed';

export type DerivedDisplayState =
  | 'overdue'
  | 'blocked'
  | 'triage-hold'
  | 'safety-flagged'
  | 'duplicate'
  | 'pending-sync';

export type StatusBadgeProps =
  | {
      kind: 'lifecycle';
      status: LifecycleStatus;
      audience?: 'citizen' | 'officer';
      /** Localized citizen-facing display override (never alters underlying backend status value). */
      label?: string;
      className?: string;
    }
  | {
      kind: 'derived';
      state: DerivedDisplayState;
      label?: string;
      className?: string;
    };

const LIFECYCLE_STYLES: Record<LifecycleStatus, { bg: string; text: string; citizenLabel: string }> = {
  'Pending Citizen Confirmation': {
    bg: 'bg-[#e6f4ee] border-[#1f6b56]/25',
    text: 'text-[#175242]',
    citizenLabel: 'Awaiting your confirmation',
  },
  'In Progress': {
    bg: 'bg-[#e8f0f9] border-[#2a578a]/25',
    text: 'text-[#2a578a]',
    citizenLabel: 'In progress',
  },
  Resolved: {
    bg: 'bg-[#e6f4ee] border-[#1f6b56]/25',
    text: 'text-[#175242]',
    citizenLabel: 'Resolved',
  },
  Closed: {
    bg: 'bg-[#eef3f7] border-[#c1cedc]',
    text: 'text-[#33465a]',
    citizenLabel: 'Closed',
  },
};

const DERIVED_STYLES: Record<DerivedDisplayState, { bg: string; text: string; defaultLabel: string }> = {
  overdue: {
    bg: 'bg-[#fde8e8] border-[#b42318]/25',
    text: 'text-[#b42318]',
    defaultLabel: 'Overdue',
  },
  blocked: {
    bg: 'bg-[#fde8e8] border-[#b42318]/25',
    text: 'text-[#b42318]',
    defaultLabel: 'Blocked',
  },
  'triage-hold': {
    bg: 'bg-[#fef3dc] border-[#924f04]/25',
    text: 'text-[#924f04]',
    defaultLabel: 'Officer review',
  },
  'safety-flagged': {
    bg: 'bg-[#fde8e8] border-[#b42318]/25',
    text: 'text-[#b42318]',
    defaultLabel: 'Safety check',
  },
  duplicate: {
    bg: 'bg-[#fef3dc] border-[#924f04]/25',
    text: 'text-[#924f04]',
    defaultLabel: 'Grouped',
  },
  'pending-sync': {
    bg: 'bg-[#fef3dc] border-[#924f04]/25',
    text: 'text-[#924f04]',
    defaultLabel: 'Pending sync',
  },
};

/**
 * Distinguishes real backend lifecycle statuses (`kind="lifecycle"`) from derived
 * presentation indicators (`kind="derived"`). Never invents backend status values.
 */
export function StatusBadge(props: StatusBadgeProps) {
  if (props.kind === 'lifecycle') {
    const cfg = LIFECYCLE_STYLES[props.status];
    const label =
      props.label ?? (props.audience === 'citizen' ? cfg.citizenLabel : props.status);
    return (
      <span
        data-badge-kind="lifecycle"
        className={[
          'inline-flex items-center px-2.5 py-1 rounded-full border text-[12px] font-semibold leading-[1.35] whitespace-normal',
          cfg.bg,
          cfg.text,
          props.className ?? '',
        ]
          .filter(Boolean)
          .join(' ')}
      >
        {label}
      </span>
    );
  }

  const cfg = DERIVED_STYLES[props.state];
  return (
    <span
      data-badge-kind="derived"
      className={[
        'inline-flex items-center px-2 py-0.5 rounded-[8px] border border-dashed text-[12px] font-semibold leading-[1.35] whitespace-normal',
        cfg.bg,
        cfg.text,
        props.className ?? '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {props.label ?? cfg.defaultLabel}
    </span>
  );
}
