export type TimelineTone = 'neutral' | 'active' | 'success' | 'warning' | 'danger';

export interface TimelineItem {
  id: string;
  title: string;
  timestamp?: string;
  description?: string;
  tone?: TimelineTone;
}

export interface TimelineProps {
  items: TimelineItem[];
  ariaLabel?: string;
}

const DOT_COLORS: Record<TimelineTone, string> = {
  neutral: 'bg-[#94a3b8]',
  active: 'bg-[#2a578a]',
  success: 'bg-[#1f6b56]',
  warning: 'bg-[#c26d09]',
  danger: 'bg-[#b42318]',
};

export function Timeline({ items, ariaLabel = 'Activity timeline' }: TimelineProps) {
  return (
    <ol aria-label={ariaLabel} className="space-y-0">
      {items.map((item, idx) => {
        const isLast = idx === items.length - 1;
        const tone = item.tone ?? 'neutral';
        return (
          <li key={item.id} className="flex gap-3">
            <div className="flex flex-col items-center shrink-0 pt-1.5">
              <span className={`w-2.5 h-2.5 rounded-full ${DOT_COLORS[tone]}`} aria-hidden="true" />
              {!isLast && <span className="w-px flex-1 bg-[#dce5ee] my-1 min-h-[20px]" aria-hidden="true" />}
            </div>
            <div className={`min-w-0 flex-1 ${isLast ? 'pb-0' : 'pb-4'}`}>
              <div className="flex flex-wrap items-baseline justify-between gap-x-2">
                <p className="text-[14px] font-semibold text-[#0f1f30] leading-[1.45] wrap-anywhere">
                  {item.title}
                </p>
                {item.timestamp && (
                  <span className="tabular text-[12px] text-[#526579] shrink-0">
                    {item.timestamp}
                  </span>
                )}
              </div>
              {item.description && (
                <p className="text-[13.5px] text-[#526579] leading-[1.5] mt-0.5 wrap-anywhere">
                  {item.description}
                </p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
